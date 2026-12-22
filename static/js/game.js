// =====================================================================
// SPIEL-OBERFLÄCHE
// =====================================================================
// Kachel-Grundgröße in Pixeln (wird ans Display angepasst und dabei scharf neu gezeichnet)
const TW = 56, TH = 72;        // Breite, Höhe einer Kachel
const GAP = 3;                 // Luft zwischen zwei Kacheln
const OFF = 9;                 // Versatz pro Ebene (nach links oben) - sorgt für Tiefe
const PAD = 6;                 // Rand ums Brett
const TURTLE_DIMS = { a: 28, b: 14, z: 4 };   // Größe der Schildkröte (größtes x, y, z)
let L = { s: 1, upright: false, w: 0, h: 0 };   // Layout des eigenen Bretts

// Berechnet Maßstab und Ausrichtung für eine Brett-Ansicht. Probiert quer und
// hochkant (x und y getauscht) und nimmt die Variante mit den größeren Steinen.
// Das Brett passt danach immer ganz auf den Bildschirm und wird zentriert.
function computeLayout(view, maxH, dims) {
  const D = dims || TURTLE_DIMS;
  const ua = (TW + GAP) / 2, ub = (TH + GAP) / 2;
  const availW = Math.max(160, view.wrap.clientWidth || (window.innerWidth - 32));
  const top = view.wrap.getBoundingClientRect().top + window.scrollY;
  const availH = maxH || Math.max(200, window.innerHeight - top - 10);
  let best = null;
  // Immer quer anzeigen: Gedreht (hochkant) würden die Regeln "links/rechts frei"
  // auf dem Bildschirm zu "oben/unten" - dann sähen freie Steine blockiert aus.
  for (const upright of [false]) {
    const w = PAD * 2 + D.z * OFF + D.a * ua + TW + 4;
    const h = PAD * 2 + D.z * OFF + D.b * ub + TH + 4;
    const sc = Math.min(availW / w, availH / h, 1.5);
    if (!best || sc > best.s * 1.05) best = { s: sc, upright: upright, w: w * sc, h: h * sc, availW: availW, dz: D.z };
  }
  view.L = best;
  view.el.style.width = best.w + "px";
  view.el.style.height = best.h + "px";
  view.el.style.left = Math.max(0, (availW - best.w) / 2) + "px";
  view.wrap.style.height = best.h + "px";
  return best;
}

const $ = id => document.getElementById(id);
const el = $("board"), wrap = $("wrap");
const CLIENT_VERSION = 11;  // muss zur VERSION in server.py passen
// Impressum/Datenschutz-Links auf der Startseite anzeigen? (erst einschalten,
// wenn static/impressum.html und static/datenschutz.html ausgefüllt sind)
const SHOW_LEGAL = false;
const EMOTES = ["👍", "😂", "😮", "🔥", "😅", "🎉", "GG"];
let crossAt = 0;            // Zeitpunkt des letzten Speicher-Paars zwischen zwei Spielern
function matchKey(f) { return f[0] === "F" ? "F" : (f[0] === "J" ? "J" : f); }
const views = {
  me: { wrap: wrap, el: el, L: L, last: new Map() },
  opp: { wrap: $("wrap2"), el: $("board2"), L: L, last: new Map() }
};
function resetViews() { views.me.last = new Map(); views.opp.last = new Map(); }


// Geheime Kennung dieses Browser-Tabs (fuer das Wiederverbinden)
function makeToken() {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr, b => b.toString(16).padStart(2, "0")).join("");
}
let token = null;
try { token = sessionStorage.getItem("mj_token"); } catch (e) {}
if (!token) {
  token = makeToken();
  try { sessionStorage.setItem("mj_token", token); } catch (e) {}
}

// Dauerhafte Geräte-Kennung (für die Bestenliste, ohne Login)
let pid = null;
try { pid = localStorage.getItem("mj_pid"); } catch (e) {}
if (!pid) {
  pid = makeToken();
  try { localStorage.setItem("mj_pid", pid); } catch (e) {}
}

const socket = io();
let current = null;          // letzter Raumzustand vom Server (mit recv = Empfangszeit)
let hintKeys = new Set();    // Brett-Kacheln, die gerade als Hinweis leuchten
let hintStack = -1;          // Index des Speichersteins, der als Hinweis leuchtet (-1 = keiner)
let hintTimer = null;
let pendingAt = 0;           // Zeitpunkt des letzten eigenen Zugs (für Fehler-Ton)
let lastTickSec = null;      // für das Ticken in den letzten 10 Sekunden
let timeUpSent = 0;          // wann zuletzt "Zeit ist um" an den Server gemeldet wurde
let lastStackLen = 0;        // für die Einblend-Animation im Speicher

function setMsg(t) { $("msg").textContent = t; }

function showScreen(name) {
  for (const s of ["home", "lobby", "game"]) $(s).hidden = (s !== name);
  $("chatbtn").hidden = (name === "home");
  MUSIC.update(name === "game" ? "game" : "lobby");
  $("leavebtn").hidden = (name === "home");
}

function myName() {
  const n = $("name").value.trim();
  try { localStorage.setItem("mj_name", n); } catch (e) {}
  return n;
}

function canAct() {
  if (!current || current.state !== "playing" || current.paused) return false;
  const rest = timeLeftMs();
  if (rest !== null && rest <= 0) { setMsg(t("msg.time_over")); return false; }
  if (!socket.connected) { setMsg(t("game.noconn")); return false; }
  return true;
}

function send(event, data) {
  pendingAt = Date.now();
  socket.emit(event, data);
}

function tilePos(t, lay) {
  const LL = lay || L;
  const sc = LL.s;
  const ua = (TW + GAP) / 2 * sc, ub = (TH + GAP) / 2 * sc, off = OFF * sc;
  const a = LL.upright ? t.y : t.x, b = LL.upright ? t.x : t.y;
  const dz = LL.dz === undefined ? TURTLE_DIMS.z : LL.dz;
  const left = PAD * sc + dz * off + a * ua - t.z * off;
  const top = PAD * sc + dz * off + b * ub - t.z * off;
  const w = TW * sc, h = TH * sc;
  return { left: left, top: top, w: w, h: h, cx: left + w / 2, cy: top + h / 2 };
}

// Klick auf eine Brett-Kachel: wandert in den Speicher oder bildet ein Paar
function klick(t) {
  if (!canAct()) return;
  if (!t.free) { setMsg(window.t("msg.blocked")); SFX.error(); return; }
  send("pick", { p: [t.x, t.y, t.z] });
}

function makeTileDiv(face, pos, z) {
  const d = document.createElement("div");
  d.className = "tile k-" + face[0];
  d.innerHTML = tileSVG(face);
  d.style.left = pos.left.toFixed(1) + "px";
  d.style.top = pos.top.toFixed(1) + "px";
  d.style.width = pos.w.toFixed(1) + "px";
  d.style.height = pos.h.toFixed(1) + "px";
  d.style.zIndex = z;
  return d;
}

// Zeichnet ein Brett in eine Ansicht. Gibt die entfernten Kacheln zurück.
function drawBoardView(view, b, interactive, maxH) {
  const lay = computeLayout(view, maxH, b && b.dims);
  view.el.innerHTML = "";
  const neu = new Map();
  const tiles = b ? b.tiles : [];
  const deal = view.last.size === 0 && tiles.length > 0;   // Brett erscheint neu
  tiles.forEach((t, i) => {
    const key = t.x + "," + t.y + "," + t.z;
    neu.set(key, t);
    const d = makeTileDiv(t.face, tilePos(t, lay), t.z * 1000 + (lay.upright ? t.x * 30 + t.y : t.y * 30 + t.x));
    d.style.setProperty("--lift", (t.z * lay.s).toFixed(2));
    d.style.setProperty("--lb", (1 + t.z * 0.015).toFixed(3));
    if (!t.free) d.classList.add("blocked");
    if (interactive && hintKeys.has(key)) d.classList.add("hint");
    if (deal) {
      d.classList.add("deal");
      d.style.animationDelay = (t.z * 60 + (i % 36) * 6) + "ms";
    } else {
      const alt = view.last.get(key);
      if (!alt) d.classList.add("deal");                         // zurückgelegt
      else if (alt.face !== t.face) d.classList.add("flip");     // neu gemischt
    }
    if (interactive) d.onclick = () => klick(t);
    view.el.appendChild(d);
  });

  // Entfernte Kacheln kurz ausblenden lassen (nicht bei Pause)
  const removed = [];
  if (tiles.length > 0) {
    for (const [key, t] of view.last) {
      if (!neu.has(key)) removed.push(t);
    }
  }
  if (removed.length > 0 && removed.length <= 4) {
    for (const t of removed) {
      const g = makeTileDiv(t.face, tilePos(t, lay), 9000);
      g.classList.add("ghost");
      view.el.appendChild(g);
      setTimeout(() => g.remove(), 400);
    }
  }
  view.last = neu;
  return removed.length <= 4 ? removed : [];
}

// Zeichnet das Mitspieler-Brett (nur VS-Modus) und danach das eigene Brett
function drawBoards(s) {
  const others = (s && s.settings && s.settings.mode === "versus" && s.others) ? s.others : [];
  $("opp").hidden = others.length === 0;
  $("playarea").classList.toggle("vs", others.length > 0);
  $("mytitle").hidden = others.length === 0;
  if (others.length && s.board) $("mytitle").textContent = t("game.myboard", { n: s.board.left });
  if (others.length) {
    const o = others[0];
    $("opptitle").textContent = t("game.oppboard", { name: o.name, n: o.board.left });
    const hoch = window.innerHeight > window.innerWidth * 1.15;
    drawBoardView(views.opp, o.board, false, hoch ? Math.round(window.innerHeight * 0.26) : null);
  } else {
    views.opp.last = new Map();
  }
  return drawBoard(s ? s.board : null);
}

function drawBoard(b) {
  const removed = drawBoardView(views.me, b, true);
  L = views.me.L;
  // Hinweis "Handy quer halten" nur, wenn die Steine im Hochformat wirklich klein sind
  document.body.classList.toggle("smalltiles", !!b && L.s < 0.5 && window.innerHeight > window.innerWidth);
  return removed;
}

function popup(text, pos, big) {
  const p = document.createElement("div");
  p.className = "pop" + (big ? " combo2" : "");
  p.textContent = text;
  p.style.left = (pos ? pos.cx : L.w / 2) + "px";
  p.style.top = (pos ? pos.top - 10 : L.h / 2) + "px";
  el.appendChild(p);
  setTimeout(() => p.remove(), 1050);
}

function drawStack(s) {
  const box = $("stack");
  box.innerHTML = "";
  const stack = s.stack || [];
  const neuDazu = stack.length > lastStackLen;
  lastStackLen = stack.length;
  // neuester (oberster) Stein zuerst: im Querformat oben, im Hochformat links
  const reihe = stack.slice().reverse();
  const partner = s.partnerTops || [];
  const partnerKeys = new Set(partner.map(p => matchKey(p.face)));
  for (let i = 0; i < s.stackMax; i++) {
    const d = document.createElement("div");
    if (i < reihe.length) {
      d.className = "slot filled k-" + reihe[i][0] + (i === 0 ? " top" : " under");
      d.innerHTML = tileSVG(reihe[i]);
      if (hintStack === stack.length - 1 - i) d.classList.add("hint");
      if (i === 0 && neuDazu) d.classList.add("new");
      if (i > 0 && partnerKeys.has(matchKey(reihe[i]))) {
        // dieser Stein passt zum obersten Stein des Partners, muss aber erst nach oben
        const a = document.createElement("div");
        a.className = "arrow";
        a.textContent = "⬆";
        a.title = t("game.arrow");
        d.appendChild(a);
      }
    } else {
      d.className = "slot empty";
    }
    box.appendChild(d);
  }
  // oberster Stein der Mitspieler (Geteilt/Koop)
  $("partnerbox").hidden = partner.length === 0;
  const pt = $("partnertop");
  pt.innerHTML = "";
  for (const p of partner) {
    const d = document.createElement("div");
    d.className = "slot filled k-" + p.face[0];
    d.title = p.name;
    d.innerHTML = tileSVG(p.face);
    pt.appendChild(d);
  }
}

// ---- Lobby

function renderLobby(s) {
  resetViews();
  lastStackLen = 0;
  $("lobbycode").textContent = s.code;
  $("lobbylink").textContent = location.origin + "/?room=" + s.code;
  const box = $("lobbyplayers");
  box.innerHTML = "";
  for (const p of s.players) {
    const d = document.createElement("div");
    d.className = "player";
    d.textContent = playerLabel(p) + (p.host ? t("player.host") : "");
    box.appendChild(d);
  }
  const bots = s.players.filter(p => p.bot).length;
  $("botRow").hidden = !s.isHost;
  $("addbotbtn").disabled = s.players.length >= (s.maxPlayers || 2);
  $("removebotsbtn").hidden = bots === 0;
  $("modeSel").value = s.settings.mode;
  $("limitSel").value = String(s.settings.limit);
  $("rankSel").value = s.settings.ranking;
  fillLevels(s.levels, s.settings.level);
  for (const id of ["modeSel", "limitSel", "rankSel", "levelSel"]) $(id).disabled = !s.isHost;
  $("rankRow").hidden = s.settings.mode === "coop";
  $("modeHelp").textContent = t("help." + s.settings.mode);
  $("timeHelp").textContent = t("help.time", { bonus: s.timeBonus || 1 });
  $("startbtn").hidden = !s.isHost;
  $("waittext").hidden = s.isHost;
  setMsg(t("lobby.msg"));
}

// Level-Auswahl füllen (eingebaute Levels übersetzt, eigene mit ihrem Namen)
function levelName(l) {
  const key = "level." + l.id;
  const tr = t(key);
  return (l.builtin || l.id === "turtle") && tr !== key ? tr : l.name;
}
function fillLevels(levels, selected) {
  const sel = $("levelSel");
  if (levels && levels.length) {
    const sig = LANG + "|" + levels.map(l => l.id).join(",");
    if (sel.dataset.sig !== sig) {
      sel.innerHTML = "";
      for (const l of levels) {
        const o = document.createElement("option");
        o.value = l.id;
        o.textContent = levelName(l) + " (" + t("lobby.tiles", { n: l.n }) + ")";
        sel.appendChild(o);
      }
      sel.dataset.sig = sig;
    }
  }
  if (selected) sel.value = selected;
}

function sendSettings() {
  if (!current || !current.isHost) return;
  socket.emit("set_settings", {
    mode: $("modeSel").value,
    limit: Number($("limitSel").value),
    ranking: $("rankSel").value,
    level: $("levelSel").value
  });
}

// ---- Spiel

function fmtTime(ms) {
  const sec = Math.ceil(ms / 1000);
  const m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

function timeLeftMs() {
  if (!current || current.timeLeft === null) return null;
  let ms = current.timeLeft * 1000;
  if (current.state === "playing" && !current.paused) ms -= Date.now() - current.recv;
  return Math.max(0, ms);
}

function updateTimer() {
  const t = $("timer");
  const ms = timeLeftMs();
  t.hidden = (ms === null);
  if (ms === null) return;
  t.textContent = (current.settings && current.settings.limit === (current.speedLimit || 60) ? "⚡ " : window.t("game.time")) + fmtTime(ms);
  if (ms <= 0 && current.state === "playing" && !current.paused) {
    setMsg(window.t("game.timeup"));
    $("wrap").style.opacity = "0.6";
    // dem Server Bescheid geben (alle 1,5 s, bis das Ergebnis da ist)
    if (Date.now() - timeUpSent > 1500 && socket.connected) {
      timeUpSent = Date.now();
      socket.emit("time_up");
    }
  } else {
    $("wrap").style.opacity = "";
  }
  const playing = current.state === "playing" && !current.paused;
  t.classList.toggle("low", ms < 30000 && current.state === "playing");
  if (playing && ms > 0 && ms <= 10000) {
    const sec = Math.ceil(ms / 1000);
    if (sec !== lastTickSec) { lastTickSec = sec; SFX.tick(); }
  }
}

function addText(parent, text, bold, cls) {
  const e = document.createElement(bold ? "b" : "span");
  e.textContent = text;
  if (cls) e.className = cls;
  parent.appendChild(e);
}

function renderScore() {
  if (!current || current.state === "lobby") return;
  const s = current, box = $("score");
  const mode = s.settings.mode;
  const key = (mode !== "coop" && s.settings.ranking === "tiles") ? "tiles" : "points";
  const ps = [...s.players].sort((a, b) => b[key] - a[key]);
  box.innerHTML = "";
  ps.forEach((p, i) => {
    const d = document.createElement("div");
    d.className = "sc" + (p.you ? " you" : "") + (p.connected ? "" : " off");
    addText(d, (ps.length > 1 && mode !== "coop" ? (i + 1) + ". " : "") + playerLabel(p, true) + ": ");
    addText(d, p.points + t("game.pts"), key === "points");
    addText(d, " | ");
    addText(d, p.tiles + t("game.tiles"), key === "tiles");
    if (p.stored > 0) addText(d, t("game.stored", { n: p.stored, max: s.stackMax }));
    const restMs = p.comboSecs * 1000 - (Date.now() - s.recv);
    if (p.combo >= 2 && restMs > 0 && s.state === "playing" && !s.paused) {
      addText(d, "  " + t("game.combo", { n: Math.min(p.combo, 5) }) + " (" + Math.ceil(restMs / 1000) + "s)",
              false, "combo");
    }
    if (mode === "versus" && p.left !== null) addText(d, t("game.remaining", { n: p.left }));
    if (p.done) addText(d, t("player.done"));
    box.appendChild(d);
  });
  const team = $("team");
  team.hidden = !s.team;
  if (s.team) team.textContent = t("game.team", { p: s.team.points, t: s.team.tiles });
}

function setHintButton(n, enabled) {
  $("hintbtn").textContent = t("game.hint", { n: n });
  $("hintbtn").disabled = !enabled || n <= 0;
}

// Reagiert mit Ton und Einblendung auf das, was sich geändert hat
function feedback(prev, s, removed) {
  if (!prev || prev.state === "lobby") return;
  const meVorher = prev.players.find(p => p.you);
  const meJetzt = s.players.find(p => p.you);
  if (prev.state === "playing" && s.state === "finished") { SFX.end(); return; }
  if (!meVorher || !meJetzt || s.state !== "playing") return;

  const plus = meJetzt.points - meVorher.points;
  if (plus > 0) {                                   // eigenes Paar
    pendingAt = 0;
    const combo = meJetzt.combo || 1;
    SFX.match(combo);
    const pos = removed.length ? tilePos(removed[0]) : null;
    if (pos) pairEffect(pos, el);
    popup("+" + plus + (combo >= 2 ? "  " + t("game.combo", { n: Math.min(combo, 5) }) : ""), pos, combo >= 2);
  } else if (meJetzt.stored > meVorher.stored) {    // Stein in den Speicher
    pendingAt = 0;
    SFX.store();
  } else if (meJetzt.stored < meVorher.stored) {    // zurückgelegt oder Speicher-Paar
    pendingAt = 0;
    if (Date.now() - crossAt > 1500) SFX.back();
  } else if (removed.length > 0) {                  // Mitspieler hat etwas genommen
    SFX.other();
  }
}

function renderGame(s, prev) {
  const playing = s.state === "playing";
  const stuckForMe = !!s.stuck;
  const removed = drawBoards(s);
  drawStack(s);
  renderScore();
  updateTimer();
  setHintButton(s.hintsLeft, playing && !s.paused);
  $("shufflebtn").hidden = !(playing && !s.paused && stuckForMe);
  $("putbackbtn").hidden = !(playing && !s.paused && s.stack && s.stack.length > 0);
  $("putbackbtn").textContent = t("game.putback", { n: s.penalty || 5 });
  $("pausebtn").hidden = !playing;
  $("pausebtn").textContent = s.paused ? t("game.resume") : t("game.pause");
  $("pausebox").hidden = !(playing && s.paused);
  if (s.state === "finished") {
    $("resulttext").textContent = resultText(s.result);
    $("result").hidden = false;
    $("rematchbtn").hidden = !s.isHost;
    $("lobbybtn").hidden = !s.isHost;
    $("rematchwait").hidden = s.isHost;
    setMsg(t("game.over"));
  } else {
    $("result").hidden = true;
    if (s.paused) setMsg(t("game.pausedmsg"));
    else if (stuckForMe) setMsg(t("game.stuck"));
    else if (s.board) setMsg(t("game.left", { n: s.board.left }));
  }
  feedback(prev, s, removed);
}

function redrawHints() {
  if (!current || current.state === "lobby") return;
  drawBoard(current.board);
  drawStack(current);
}

// ---- Verbindung und Server-Nachrichten

socket.on("connect", () => {
  socket.emit("hello", { token: token });   // Platz im Raum zurueckholen
  if (current) setMsg(t("game.reconnected"));
});
socket.on("disconnect", () => {
  setMsg(t("game.disconnected"));
});
socket.on("room_state", s => {
  s.recv = Date.now();
  $("verwarn").hidden = (s.version === CLIENT_VERSION);
  const prev = current;
  current = s;
  if (s.state === "lobby") { showScreen("lobby"); renderLobby(s); }
  else { showScreen("game"); renderGame(s, prev); }
});
socket.on("no_room", () => {
  const warInRaum = !!current;
  current = null;
  resetViews();
  lastStackLen = 0;
  showScreen("home");
  setMsg(warInRaum ? t("game.left_room") : t("game.start_msg"));
  showChat(false);
});
socket.on("hint", d => {
  hintKeys = new Set([d.p1.join(",")]);
  if (d.p2) hintKeys.add(d.p2.join(","));
  hintStack = d.stack ? (d.stackIndex !== undefined ? d.stackIndex : (current && current.stack ? current.stack.length - 1 : -1)) : -1;
  setHintButton(d.hintsLeft, true);
  redrawHints();
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    hintKeys.clear();
    hintStack = -1;
    redrawHints();
  }, 3000);
});
socket.on("cross", d => {
  crossAt = Date.now();
  const ich = current && current.players.find(p => p.you);
  if (!ich || ich.name !== d.names[0]) SFX.match(1);   // der Auslöser hört den Ton schon über die Punkte
  setMsg(t("game.cross", { names: d.names.join(" & ") }));
});
socket.on("info", d => {
  // Antwortet der Server kurz nach einem eigenen Zug mit einer Meldung, war der Zug ungültig
  if (pendingAt && Date.now() - pendingAt < 2000) {
    pendingAt = 0;
    if (d.key === "snatched") SFX.snatch(); else SFX.error();
    wrap.classList.remove("shake");
    void wrap.offsetWidth;   // Animation neu starten
    wrap.classList.add("shake");
  }
  setMsg(msgText(d));
});
socket.on("error_msg", d => { setMsg(msgText(d)); SFX.error(); });

// ---- Buttons

$("createbtn").onclick = () => socket.emit("create_room", { name: myName(), pid: pid, pin: myPin() });
$("joinbtn").onclick = () => socket.emit("join_game", { code: $("code").value, name: myName(), pid: pid, pin: myPin() });
$("addbotbtn").onclick = () => socket.emit("add_bot", { level: $("botSel").value });
$("removebotsbtn").onclick = () => socket.emit("remove_bots");
$("startbtn").onclick = () => socket.emit("start_game");
$("rematchbtn").onclick = () => socket.emit("start_game");
$("lobbybtn").onclick = () => socket.emit("to_lobby");
$("hintbtn").onclick = () => socket.emit("hint");
$("shufflebtn").onclick = () => socket.emit("reshuffle");
$("putbackbtn").onclick = () => { if (canAct()) send("put_back"); };
$("pausebtn").onclick = () => socket.emit("toggle_pause");
$("modeSel").onchange = () => { $("rankRow").hidden = $("modeSel").value === "coop"; sendSettings(); };
$("limitSel").onchange = sendSettings;
$("rankSel").onchange = sendSettings;
$("levelSel").onchange = sendSettings;
$("soundbtn").onclick = () => {
  muted = !muted;
  try { localStorage.setItem("mj_muted", muted ? "1" : "0"); } catch (e) {}
  updateSoundButton();
  if (!muted) SFX.select();
};
$("leavebtn").onclick = () => {
  socket.emit("leave_room");
  current = null;
  resetViews();
  showScreen("home");
  history.replaceState(null, "", "/");
  setMsg(t("game.left_room"));
  showChat(false);
};
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (current && current.state !== "lobby" && current.board) drawBoards(current);
  }, 120);
});
wrap.addEventListener("animationend", e => { if (e.animationName === "shake") wrap.classList.remove("shake"); });
// Browser erlauben Ton erst nach der ersten Berührung
document.addEventListener("pointerdown", () => { getAudio(); MUSIC.update(); }, { once: true });
// Musik-Menü
function syncMusicMenu() {
  document.querySelectorAll('input[name="mus"]').forEach(r => { r.checked = (r.value === MUSIC.mode); });
  $("musvol").value = MUSIC.volume;
  $("musicbtn").style.opacity = MUSIC.mode === "off" ? "0.55" : "1";
}
$("musicbtn").onclick = e => { e.stopPropagation(); getAudio(); syncMusicMenu(); $("musicmenu").hidden = !$("musicmenu").hidden; };
document.querySelectorAll('input[name="mus"]').forEach(r => r.onchange = () => { MUSIC.setMode(r.value); syncMusicMenu(); });
$("musvol").oninput = () => MUSIC.setVolume(Number($("musvol").value));
$("musicmenu").addEventListener("pointerdown", e => e.stopPropagation());
$("musicbtn").addEventListener("pointerdown", e => e.stopPropagation());
document.addEventListener("pointerdown", () => { $("musicmenu").hidden = true; });
// Im Hintergrund (anderer Tab, Handy gesperrt) pausieren - spart Akku
document.addEventListener("visibilitychange", () => {
  if (!audioCtx) return;
  if (document.hidden) audioCtx.suspend(); else audioCtx.resume();
});
syncMusicMenu();

// Zeit und Combos laufen live mit
setInterval(() => {
  if (current && current.state !== "lobby") { updateTimer(); renderScore(); }
}, 250);

// ---- Themes anwenden und auswählen
function applyTheme(id) {
  themeId = id;
  try { localStorage.setItem("mj_theme", id); } catch (e) {}
  document.body.className = "theme-" + id;
  $("bg").innerHTML = bgDecor(id);
  loadFonts(id);
  $("themehome").textContent = t("home.theme", { name: THEMES[id].name });
  MUSIC.update();
  if (current && current.state !== "lobby") { drawBoards(current); drawStack(current); }
}

let themePick = themeId;
function renderThemeList() {
  const box = $("themelist");
  box.innerHTML = "";
  for (const id of Object.keys(THEMES)) {
    const t = THEMES[id], ic = t.icon;
    const b = document.createElement("button");
    b.className = "ts-card" + (id === themePick ? " on" : "");
    b.innerHTML = '<div class="ts-icon" style="background:' + ic.bg + '"><div class="ts-mini" style="background:' + ic.face
      + ';border-radius:' + ic.radius + 'px;box-shadow:3px 3px 0 ' + ic.edge + (id === "retro" ? ';border:1.5px solid ' + ic.edge : '') + '">'
      + tileSVG(t.sample, id) + '</div></div><div class="ts-text"><div class="ts-name"></div><div class="ts-desc"></div></div>'
      + '<div class="ts-check">' + (id === themePick ? "✓" : "") + '</div>';
    b.querySelector(".ts-name").textContent = t.name;
    b.querySelector(".ts-desc").textContent = t.desc;
    b.onclick = () => { themePick = id; renderThemeList(); };
    box.appendChild(b);
  }
  $("themego").textContent = t("theme.go", { name: THEMES[themePick].name });
}
function openThemes() {
  themePick = themeId;
  renderThemeList();
  $("themes").hidden = false;
  $("themes").scrollTop = 0;
}
$("themebtn").onclick = openThemes;
$("themehome").onclick = openThemes;
$("themeback").onclick = () => { $("themes").hidden = true; };
$("themego").onclick = () => { applyTheme(themePick); $("themes").hidden = true; };

// ---- Bestenliste
function openScores() {
  $("sbbest").innerHTML = '<div class="sb-empty">' + t("sb.loading") + '</div>';
  $("sbtotal").innerHTML = "";
  $("scores").hidden = false;
  socket.emit("get_scores");
}
function scoreRows(box, list, sub, error) {
  box.innerHTML = "";
  if (!list.length) { box.innerHTML = '<div class="sb-empty">' + t(error ? "sb.error" : "sb.empty") + '</div>'; return; }
  const medal = ["🥇", "🥈", "🥉"];
  list.forEach((e, i) => {
    const r = document.createElement("div");
    r.className = "sb-row" + (e.pid === pid ? " me" : "");
    r.innerHTML = '<div class="sb-rank"></div><div class="sb-name"><span class="n"></span><div class="sb-sub"></div></div><div class="sb-pts"></div>';
    r.querySelector(".sb-rank").textContent = medal[i] || (i + 1);
    r.querySelector(".n").textContent = e.name + (e.pid === pid ? t("player.you") : "");
    r.querySelector(".sb-sub").textContent = sub(e);
    r.querySelector(".sb-pts").textContent = e.points;
    box.appendChild(r);
  });
}
socket.on("scores", d => {
  const [y, m, dd] = d.date.split("-");
  $("scoredate").textContent = LANG === "de" ? dd + "." + m + "." + y : y + "-" + m + "-" + dd;
  scoreRows($("sbbest"), d.best, e => t("sb.mode", { m: t("modeshort." + e.mode) }), d.error);
  scoreRows($("sbtotal"), d.total, e => e.games === 1 ? t("sb.games1") : t("sb.games", { n: e.games }), d.error);
});
$("scorehome").onclick = openScores;
$("scoreresult").onclick = openScores;
$("scoreclose").onclick = () => { $("scores").hidden = true; };

// ---- Hilfen für Texte
function playerLabel(p, short) {
  let s = p.name;
  if (p.protected) s += t("player.protected");
  if (p.bot) s += t("player.bot", { level: t("bot." + p.bot) });
  if (p.you) s += t("player.you");
  if (!p.connected) s += t("player.off");
  return s;
}
function msgText(d) {
  if (d.key) return t("msg." + d.key, d.p || {});
  return d.msg || "";
}
function resultText(r) {
  if (!r) return t("game.over");
  if (typeof r === "string") return r;
  const head = { cleared: "res.cleared", time: "res.time", stuck: "res.stuck" }[r.reason] || "res.over";
  let s = t(head) + " ";
  if (r.team) s += t("res.team", { p: r.team.points, t: r.team.tiles });
  else if (r.solo) s += t("res.solo", { p: r.solo.points, t: r.solo.tiles });
  else if (r.tie) s += t("res.tie");
  else if (r.winner) s += t("res.winner", { name: r.winner });
  if (r.bonus && r.bonus.length) s += " " + t("res.bonus", { list: r.bonus.map(b => b[0] + " +" + b[1]).join(", ") });
  if (r.leftover && r.leftover.length) s += " " + t("res.leftover", { list: r.leftover.map(b => b[0] + " -" + b[1]).join(", ") });
  return s;
}
function myPin() { return $("pin").value.trim(); }

// ---- Sprache
function setLang(l) {
  LANG = l;
  try { localStorage.setItem("mj_lang", l); } catch (e) {}
  applyStaticTexts();
  document.querySelectorAll("#langrow button").forEach(b => b.classList.toggle("on", b.dataset.lang === l));
  updateSoundButton();
  $("themehome").textContent = t("home.theme", { name: THEMES[themeId].name });
  if (current) {
    if (current.state === "lobby") renderLobby(current);
    else { resetViews(); renderGame(current, null); }
  } else {
    setMsg(t("game.start_msg"));
  }
  renderChat();
}
document.querySelectorAll("#langrow button").forEach(b => b.onclick = () => setLang(b.dataset.lang));

// ---- Chat
let chatLog = [], chatUnread = 0;
function showChat(show) {
  $("chatpanel").hidden = !show;
  if (show) { chatUnread = 0; updateChatBadge(); setTimeout(() => $("chatinput").focus(), 50); renderChat(); }
}
function updateChatBadge() {
  $("chatbadge").hidden = chatUnread === 0;
  $("chatbadge").textContent = chatUnread > 9 ? "9+" : String(chatUnread);
}
function renderChat() {
  const box = $("chatlog");
  box.innerHTML = "";
  if (!chatLog.length) { box.innerHTML = '<div class="chat-empty">' + t("chat.empty") + '</div>'; return; }
  const ich = current && current.players.find(p => p.you);
  for (const m of chatLog) {
    const d = document.createElement("div");
    d.className = "cmsg" + (ich && m.name === ich.name ? " mine" : "") + (EMOTES.includes(m.text) && m.text !== "GG" ? " emote" : "");
    const b = document.createElement("b"); b.textContent = m.name + ": ";
    const tx = document.createElement("span"); tx.textContent = m.text;
    const tm = document.createElement("span"); tm.className = "ct";
    tm.textContent = new Date(m.t * 1000).toLocaleTimeString(LANG === "de" ? "de-DE" : "en-GB", { hour: "2-digit", minute: "2-digit" });
    d.append(b, tx, tm);
    box.appendChild(d);
  }
  box.scrollTop = box.scrollHeight;
}
socket.on("chat_history", list => { chatLog = Array.isArray(list) ? list : []; renderChat(); });
socket.on("chat", m => {
  chatLog.push(m);
  if (chatLog.length > 60) chatLog.shift();
  renderChat();
  const ich = current && current.players.find(p => p.you);
  if ($("chatpanel").hidden && !(ich && m.name === ich.name)) {
    chatUnread++; updateChatBadge(); SFX.select();
  }
});
$("chatbtn").onclick = () => showChat($("chatpanel").hidden);
$("chatclose").onclick = () => showChat(false);
$("chatform").onsubmit = e => {
  e.preventDefault();
  const text = $("chatinput").value.trim();
  if (!text) return;
  socket.emit("chat", { text: text });
  $("chatinput").value = "";
};
EMOTES.forEach(em => {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = em;
  b.onclick = () => socket.emit("chat", { text: em });
  $("chatemotes").appendChild(b);
});

// ---- Spielanleitung
const TUT_PICS = [
  () => tt("P3") + tt("B5", "dim") + tt("DR") + '<span class="sym">✓</span>',
  () => tt("WO", "sel") + '<span class="sym">→</span>' + tt("Z7") + tt("WO") + '<span class="sym">✨</span>',
  () => tt("F1") + '<span class="sym">=</span>' + tt("F3") + '<span class="sym">·</span>' + tt("J2") + '<span class="sym">=</span>' + tt("J4"),
  () => tt("DG") + '<span class="sym">⇄</span>' + tt("DG"),
  () => '<span class="sym">10 → 15 → 20</span>'
];
function tt(face, cls) { return '<div class="tt ' + (cls || "") + '">' + tileSVG(face, "classic") + '</div>'; }
let tutStep = 0;
function renderTut() {
  const n = TUT_PICS.length;
  $("tutdots").innerHTML = Array.from({ length: n }, (_, i) => '<span class="' + (i === tutStep ? "on" : "") + '"></span>').join("");
  $("tutpic").innerHTML = TUT_PICS[tutStep]();
  $("tuttitle").textContent = t("tut." + (tutStep + 1) + "t");
  $("tuttext").textContent = t("tut." + (tutStep + 1));
  $("tutback").style.visibility = tutStep === 0 ? "hidden" : "visible";
  $("tutnext").textContent = tutStep === n - 1 ? t("tut.done") : t("tut.next");
}
function openTut() { tutStep = 0; renderTut(); $("tutorial").hidden = false; }
function closeTut() { $("tutorial").hidden = true; try { localStorage.setItem("mj_tut", "1"); } catch (e) {} }
$("tutnext").onclick = () => { if (tutStep < TUT_PICS.length - 1) { tutStep++; renderTut(); } else closeTut(); };
$("tutback").onclick = () => { if (tutStep > 0) { tutStep--; renderTut(); } };
$("tutskip").onclick = closeTut;
$("helphome").onclick = openTut;

// ---- App (PWA): Service Worker und Installieren-Knopf
let installEvent = null;
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  installEvent = e;
  $("installbtn").hidden = false;
});
window.addEventListener("appinstalled", () => { $("installbtn").hidden = true; setMsg(t("pwa.installed")); });
$("installbtn").onclick = async () => {
  if (installEvent) {
    installEvent.prompt();
    try { await installEvent.userChoice; } catch (e) {}
    installEvent = null;
    $("installbtn").hidden = true;
  }
};
// iPhone/iPad kennen den Installieren-Dialog nicht -> Hinweis anzeigen
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
if (isIOS && !isStandalone) {
  $("installbtn").hidden = false;
  $("installbtn").onclick = () => setMsg(t("pwa.ios"));
}

// ---- Rechtliches (vorerst ausgeblendet)
$("legal").hidden = !SHOW_LEGAL;

// Name merken, Code aus dem Link uebernehmen
try { $("name").value = localStorage.getItem("mj_name") || ""; } catch (e) {}
const roomParam = new URLSearchParams(location.search).get("room");
if (roomParam) $("code").value = roomParam.toUpperCase();
updateSoundButton();
applyTheme(themeId);
showScreen("home");
setLang(LANG);
try { if (!localStorage.getItem("mj_tut")) openTut(); } catch (e) {}
