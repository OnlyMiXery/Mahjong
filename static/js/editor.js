// =====================================================================
// LEVEL-EDITOR
// Ein Level = Liste von Positionen [x, y, z] in halben Steinen.
// Jeder Stein belegt 2x2 Felder, z = Ebene (0 = unten).
// Gespeichert wird eine JSON-Datei: { "name": "...", "tiles": [[x,y,z], ...] }
// Diese Datei kommt in den Ordner "levels" des Spiels.
// =====================================================================

// ---- Texte (Deutsch / Englisch)
Object.assign(I18N.de, {
  "ed.title": "🛠 Level-Editor",
  "ed.back": "← zum Spiel",
  "ed.layer": "Ebene:",
  "ed.hideabove": "obere Ebenen ausblenden",
  "ed.tooladd": "➕ Setzen",
  "ed.tooldel": "➖ Entfernen",
  "ed.half": "fein (immer halbe Schritte)",
  "ed.mirx": "spiegeln ↔",
  "ed.miry": "spiegeln ↕",
  "ed.undo": "↶ Rückgängig",
  "ed.new": "Neu",
  "ed.template": "Vorlage laden …",
  "ed.open": "📂 Datei öffnen",
  "ed.save": "💾 Speichern",
  "ed.test": "▶ Probespielen",
  "ed.testmode": "▶ Probespiel",
  "ed.redeal": "Neu austeilen",
  "ed.hint": "Tipp",
  "ed.backedit": "✎ Zurück zum Bearbeiten",
  "ed.name": "Mein Level",
  "ed.count": "{n} / 144 Steine",
  "ed.even": "gerade Anzahl ✓",
  "ed.odd": "ungerade Anzahl – 1 Stein mehr oder weniger",
  "ed.toofew": "mindestens 2 Steine",
  "ed.solv.wait": "prüfe Lösbarkeit …",
  "ed.solv.ok": "lösbar ✓",
  "ed.solv.bad": "nicht lösbar – zu viele Steine liegen übereinander/eingeklemmt",
  "ed.size": "Größe: {a} × {b} Steine, {z} Ebenen",
  "ed.m.overlap": "Dort liegt schon ein Stein.",
  "ed.m.float": "Ein Stein muss mindestens zur Hälfte auf Steinen darunter liegen.",
  "ed.m.full": "Maximal 144 Steine.",
  "ed.m.carry": "Auf diesem Stein liegt noch etwas – erst das obere entfernen.",
  "ed.m.saved": "Gespeichert als {file}. Lege die Datei in den Ordner „levels“ des Spiels.",
  "ed.m.notsave": "Speichern geht erst, wenn das Level eine gerade Anzahl hat und lösbar ist.",
  "ed.m.loaded": "„{name}“ geladen.",
  "ed.m.badfile": "Diese Datei ist kein gültiges Level.",
  "ed.m.newq": "Alles löschen und neu anfangen?",
  "ed.m.notest": "Probespielen geht erst, wenn das Level eine gerade Anzahl hat und lösbar ist.",
  "ed.m.nomoves": "Keine passenden freien Paare mehr – neu austeilen oder zurück zum Bearbeiten.",
  "ed.m.won": "🎉 Geschafft! Das Level funktioniert.",
  "ed.m.nomatch": "Passt nicht – wähle einen gleichen Stein.",
  "ed.m.blocked": "Dieser Stein ist blockiert.",
  "ed.test.left": "noch {n} Steine",
  "ed.help": `<h3>So baust du ein Level</h3>
<ol>
<li><b>Ebene 0</b> wählen und Steine auf das Raster klicken. Rechtsklick (oder „Entfernen“) nimmt einen Stein weg.
<b>Gedrückt halten und ziehen</b> setzt bzw. entfernt viele Steine auf einmal.</li>
<li>Dann <b>Ebene 1, 2 …</b> wählen und darauf weiterbauen. Ein Stein muss mindestens zur Hälfte auf Steinen darunter liegen –
er darf also auch <b>zwischen zwei Steinen</b> oder halb über die Kante liegen.</li>
<li><b>Zwischen zwei Plätze legen:</b> genau auf die Mitte zwischen zwei Plätzen zeigen – der Rahmen springt dorthin (halber Versatz).
Mit <b>fein</b> rastet der Stein immer in halben Schritten ein.</li>
<li><b>spiegeln</b> setzt automatisch den Gegenstein auf der anderen Seite – perfekt für symmetrische Formen.</li>
<li>Oben siehst du, ob die Anzahl <b>gerade</b> ist und das Level <b>lösbar</b> ist. Mit <b>▶ Probespielen</b> kannst du es sofort ausprobieren.</li>
<li><b>💾 Speichern</b> lädt eine Datei wie <code>mein-level.json</code> herunter.</li>
</ol>
<h3>So kommt das Level ins Spiel</h3>
<ol>
<li>Datei auf dem PC in den Ordner <code>mahjong\\levels</code> legen.</li>
<li>Zu GitHub hochladen: <code>github.com/DEIN-NAME/DEIN-REPO/upload/main/levels</code> öffnen, Datei hineinziehen, „Commit changes“.</li>
<li>Render startet neu – danach steht dein Level in der Lobby unter „Level“.</li>
</ol>
Tipp: Der Name der Datei ist die Kennung des Levels. Gleicher Dateiname = das alte Level wird ersetzt.`
});
Object.assign(I18N.en, {
  "ed.title": "🛠 Level editor",
  "ed.back": "← back to the game",
  "ed.layer": "Layer:",
  "ed.hideabove": "hide upper layers",
  "ed.tooladd": "➕ Place",
  "ed.tooldel": "➖ Remove",
  "ed.half": "fine (always half steps)",
  "ed.mirx": "mirror ↔",
  "ed.miry": "mirror ↕",
  "ed.undo": "↶ Undo",
  "ed.new": "New",
  "ed.template": "Load template …",
  "ed.open": "📂 Open file",
  "ed.save": "💾 Save",
  "ed.test": "▶ Test play",
  "ed.testmode": "▶ Test play",
  "ed.redeal": "Deal again",
  "ed.hint": "Hint",
  "ed.backedit": "✎ Back to editing",
  "ed.name": "My level",
  "ed.count": "{n} / 144 tiles",
  "ed.even": "even number ✓",
  "ed.odd": "odd number – add or remove 1 tile",
  "ed.toofew": "at least 2 tiles",
  "ed.solv.wait": "checking if solvable …",
  "ed.solv.ok": "solvable ✓",
  "ed.solv.bad": "not solvable – too many tiles stacked/trapped",
  "ed.size": "Size: {a} × {b} tiles, {z} layers",
  "ed.m.overlap": "There is already a tile there.",
  "ed.m.float": "A tile must rest at least half on tiles below.",
  "ed.m.full": "144 tiles at most.",
  "ed.m.carry": "Something is lying on this tile – remove the upper one first.",
  "ed.m.saved": "Saved as {file}. Put the file into the game's “levels” folder.",
  "ed.m.notsave": "You can save once the level has an even number of tiles and is solvable.",
  "ed.m.loaded": "“{name}” loaded.",
  "ed.m.badfile": "This file is not a valid level.",
  "ed.m.newq": "Delete everything and start over?",
  "ed.m.notest": "Test play needs an even number of tiles and a solvable level.",
  "ed.m.nomoves": "No matching free pairs left – deal again or go back to editing.",
  "ed.m.won": "🎉 Cleared! The level works.",
  "ed.m.nomatch": "No match – pick an identical tile.",
  "ed.m.blocked": "This tile is blocked.",
  "ed.test.left": "{n} tiles left",
  "ed.help": `<h3>How to build a level</h3>
<ol>
<li>Pick <b>layer 0</b> and click tiles onto the grid. Right-click (or “Remove”) takes a tile away.
<b>Press and drag</b> to place or remove many tiles at once.</li>
<li>Then pick <b>layer 1, 2 …</b> and build on top. A tile must rest at least half on tiles below –
so it can also sit <b>between two tiles</b> or hang half over the edge.</li>
<li><b>Place between two spots:</b> point at the middle between two spots – the frame jumps there (half offset).
With <b>fine</b> tiles always snap in half steps.</li>
<li><b>mirror</b> places the matching tile on the other side automatically – great for symmetric shapes.</li>
<li>At the top you see whether the number is <b>even</b> and the level is <b>solvable</b>. Use <b>▶ Test play</b> to try it right away.</li>
<li><b>💾 Save</b> downloads a file like <code>my-level.json</code>.</li>
</ol>
<h3>How to get the level into the game</h3>
<ol>
<li>Put the file into the folder <code>mahjong\\levels</code> on your PC.</li>
<li>Upload to GitHub: open <code>github.com/YOUR-NAME/YOUR-REPO/upload/main/levels</code>, drag the file in, “Commit changes”.</li>
<li>Render restarts – then your level shows up in the lobby under “Level”.</li>
</ol>
Tip: the file name is the level's id. Same file name = the old level gets replaced.`
});

// ---- Maße (wie im Spiel)
const TW = 56, TH = 72, GAP = 3, OFF = 9, PAD = 6;
const GW = 40, GH = 24, GZ = 6;      // Raster: 40 x 24 halbe Steine (= 20 x 12 Steine), 6 Ebenen
const MAX_TILES = 144;
const $ = id => document.getElementById(id);

// ---- Zustand
let tiles = new Map();     // "x,y,z" -> [x, y, z]
let layer = 0, tool = "add";
let undoStack = [];
let S = 1;                 // Zeichen-Maßstab
let solvable = null;       // null = wird geprüft
let testing = null;        // Probespiel-Zustand
const key = (x, y, z) => x + "," + y + "," + z;

// =====================================================================
// REGELN
// =====================================================================
function cellMap(list) {
  const m = new Map();
  for (const [x, y, z] of list)
    for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) m.set(key(x + dx, y + dy, z), key(x, y, z));
  return m;
}
function placeProblem(x, y, z, cells) {
  if (x < 0 || y < 0 || x > GW - 2 || y > GH - 2) return "range";
  let halt = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) {
    if (cells.has(key(x + dx, y + dy, z))) return "overlap";
    if (z > 0 && cells.has(key(x + dx, y + dy, z - 1))) halt++;
  }
  // mindestens zur Hälfte Halt (2 von 4 Vierteln) - wie in game.py
  if (z > 0 && halt < 2) return "float";
  if (tiles.size >= MAX_TILES) return "full";
  return null;
}
function removeProblem(x, y, z, cells) {
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++)
    if (cells.has(key(x + dx, y + dy, z + 1))) return "carry";
  return null;
}

// Frei = nichts liegt darauf (auch teilweise/weiter oben) UND links oder rechts frei (genau wie game.py)
function isFree(p, present) {
  const [x, y, z] = p;
  let links = false, rechts = false;
  for (const q of present) {
    const [ox, oy, oz] = q;
    if (q === p || Math.abs(oy - y) >= 2) continue;
    if (oz > z && Math.abs(ox - x) < 2) return false;
    if (oz === z) {
      if (ox === x - 2) links = true;
      else if (ox === x + 2) rechts = true;
    }
  }
  return !(links && rechts);
}

// Rückwärts austeilen (wie game.py): immer 2 freie Plätze nehmen.
// Gibt eine Liste von Paaren zurück oder null bei einer Sackgasse.
function dealBackward(list) {
  const rest = list.slice();
  const pairs = [];
  while (rest.length) {
    const frei = rest.filter(p => isFree(p, rest));
    if (frei.length < 2) return null;
    const i = Math.floor(Math.random() * frei.length);
    let j = Math.floor(Math.random() * (frei.length - 1));
    if (j >= i) j++;
    const a = frei[i], b = frei[j];
    rest.splice(rest.indexOf(a), 1);
    rest.splice(rest.indexOf(b), 1);
    pairs.push([a, b]);
  }
  return pairs;
}
function checkSolvable(list, tries) {
  if (list.length < 2 || list.length % 2) return false;
  for (let i = 0; i < tries; i++) if (dealBackward(list)) return true;
  return false;
}

// =====================================================================
// BEARBEITEN
// =====================================================================
function snapshot() {
  undoStack.push(JSON.stringify([...tiles.values()]));
  if (undoStack.length > 150) undoStack.shift();
}
function undo() {
  if (!undoStack.length) return;
  setTiles(JSON.parse(undoStack.pop()));
  changed();
}
function setTiles(list) {
  tiles = new Map();
  for (const [x, y, z] of list) tiles.set(key(x, y, z), [x, y, z]);
}

function mirrored(x, y) {
  const out = [[x, y]];
  const mx = $("edmirx").checked, my = $("edmiry").checked;
  if (mx) out.push([GW - 2 - x, y]);
  if (my) out.push([x, GH - 2 - y]);
  if (mx && my) out.push([GW - 2 - x, GH - 2 - y]);
  const seen = new Set();
  return out.filter(([a, b]) => { const k = a + "," + b; if (seen.has(k)) return false; seen.add(k); return true; });
}

// quiet = beim Ziehen: keine Fehlermeldung und kein eigener Rückgängig-Schritt
function addAt(x, y, quiet) {
  const cells = cellMap(tiles.values());
  const first = placeProblem(x, y, layer, cells);
  if (first) {
    if (!quiet || first === "float" || first === "full") showMsg(t("ed.m." + (first === "range" ? "overlap" : first)));
    return false;
  }
  if (!quiet) snapshot();
  for (const [a, b] of mirrored(x, y)) {
    const c = cellMap(tiles.values());
    if (!placeProblem(a, b, layer, c)) tiles.set(key(a, b, layer), [a, b, layer]);
  }
  changed();
  return true;
}

function tileAtPointer(px, py) {
  // oberster Stein der aktuellen Ebene unter dem Zeiger
  for (const p of tiles.values()) {
    if (p[2] !== layer) continue;
    const r = tilePos(p);
    if (px >= r.left && px <= r.left + r.w && py >= r.top && py <= r.top + r.h) return p;
  }
  return null;
}

function removeTile(p, quiet) {
  const cells = cellMap(tiles.values());
  const prob = removeProblem(p[0], p[1], p[2], cells);
  if (prob) { showMsg(t("ed.m." + prob)); return false; }
  if (!quiet) snapshot();
  for (const [a, b] of mirrored(p[0], p[1])) {
    const k = key(a, b, p[2]);
    if (!tiles.has(k)) continue;
    if (!removeProblem(a, b, p[2], cellMap(tiles.values()))) tiles.delete(k);
  }
  changed();
  return true;
}

let solvTimer = null;
function changed() {
  save();
  solvable = null;
  renderStatus();
  draw();
  clearTimeout(solvTimer);
  solvTimer = setTimeout(() => {
    solvable = checkSolvable([...tiles.values()], 60);
    renderStatus();
  }, 350);
}

// =====================================================================
// ZEICHNEN
// =====================================================================
function tilePos(p) {
  const ua = (TW + GAP) / 2 * S, ub = (TH + GAP) / 2 * S, off = OFF * S;
  const left = PAD * S + (GZ - 1) * off + p[0] * ua - p[2] * off;
  const top = PAD * S + (GZ - 1) * off + p[1] * ub - p[2] * off;
  return { left: left, top: top, w: TW * S, h: TH * S };
}

function computeScale() {
  const ua = (TW + GAP) / 2, ub = (TH + GAP) / 2;
  const w = PAD * 2 + (GZ - 1) * OFF + (GW - 2) * ua + TW + 4;
  const h = PAD * 2 + (GZ - 1) * OFF + (GH - 2) * ub + TH + 4;
  const availW = Math.max(300, $("edwrap").clientWidth - 2);
  const top = $("edwrap").getBoundingClientRect().top + window.scrollY;
  const availH = Math.max(320, window.innerHeight - top - 16);
  S = Math.max(0.42, Math.min(availW / w, availH / h, 1.2));
  $("edboard").style.width = Math.round(w * S) + "px";
  $("edboard").style.height = Math.round(h * S) + "px";
  return { w: w * S, h: h * S };
}

// Vorschau-Bilder: jede Position bekommt immer dasselbe Motiv
const PREVIEW = ["P1", "P5", "B3", "B7", "Z2", "Z9", "WO", "WN", "DR", "DG", "DW", "P8", "B1", "Z5", "F2", "J3"];
function previewFace(p) {
  const h = Math.abs((p[0] * 73856093) ^ (p[1] * 19349663) ^ (p[2] * 83492791));
  return PREVIEW[h % PREVIEW.length];
}

function drawGrid(size) {
  // Raster der aktuellen Ebene (ganze Steine kräftig, halbe zart)
  const ua = (TW + GAP) / 2 * S, ub = (TH + GAP) / 2 * S, off = OFF * S;
  const ox = PAD * S + (GZ - 1) * off - layer * off, oy = PAD * S + (GZ - 1) * off - layer * off;
  let svg = "";
  const half = $("edhalf").checked;
  for (let x = 0; x <= GW; x += half ? 1 : 2) {
    const X = (ox + x * ua - GAP / 2 * S).toFixed(1);
    svg += '<line x1="' + X + '" y1="' + (oy - 2) + '" x2="' + X + '" y2="' + (oy + GH * ub) + '" stroke="rgba(255,255,255,' + (x % 2 ? 0.07 : 0.16) + ')"/>';
  }
  for (let y = 0; y <= GH; y += half ? 1 : 2) {
    const Y = (oy + y * ub - GAP / 2 * S).toFixed(1);
    svg += '<line x1="' + (ox - 2) + '" y1="' + Y + '" x2="' + (ox + GW * ua) + '" y2="' + Y + '" stroke="rgba(255,255,255,' + (y % 2 ? 0.07 : 0.16) + ')"/>';
  }
  // Mittellinien fürs Spiegeln
  if ($("edmirx").checked) { const X = (ox + (GW / 2) * ua - GAP / 2 * S).toFixed(1); svg += '<line x1="' + X + '" y1="0" x2="' + X + '" y2="' + size.h + '" stroke="rgba(255,213,79,0.6)" stroke-dasharray="6 5"/>'; }
  if ($("edmiry").checked) { const Y = (oy + (GH / 2) * ub - GAP / 2 * S).toFixed(1); svg += '<line x1="0" y1="' + Y + '" x2="' + size.w + '" y2="' + Y + '" stroke="rgba(255,213,79,0.6)" stroke-dasharray="6 5"/>'; }
  const g = $("edgrid");
  g.setAttribute("width", size.w); g.setAttribute("height", size.h);
  g.innerHTML = svg;
}

function makeTile(p, face) {
  const r = tilePos(p);
  const d = document.createElement("div");
  d.className = "tile k-" + face[0];
  d.innerHTML = tileSVG(face);
  d.style.left = r.left.toFixed(1) + "px";
  d.style.top = r.top.toFixed(1) + "px";
  d.style.width = r.w.toFixed(1) + "px";
  d.style.height = r.h.toFixed(1) + "px";
  d.style.zIndex = p[2] * 1000 + p[1] * 30 + p[0] + 10;
  d.style.setProperty("--lift", (p[2] * S).toFixed(2));
  d.style.setProperty("--lb", (1 + p[2] * 0.015).toFixed(3));
  return d;
}

function draw() {
  const board = $("edboard");
  board.querySelectorAll(".tile").forEach(e => e.remove());
  const size = computeScale();
  if (testing) {
    $("edgrid").innerHTML = "";
    const present = [...testing.faces.keys()];
    for (const p of present) {
      const d = makeTile(p, testing.faces.get(p));
      const free = isFree(p, present);
      if (!free) d.classList.add("blocked"); else d.classList.add("free");
      if (testing.sel === p) d.classList.add("sel");
      if (testing.hint && testing.hint.includes(p)) d.classList.add("hint");
      d.onclick = () => testClick(p, free);
      board.appendChild(d);
    }
    return;
  }
  drawGrid(size);
  const hide = $("edhide").checked;
  for (const p of tiles.values()) {
    if (p[2] > layer && hide) continue;
    const d = makeTile(p, previewFace(p));
    if (p[2] < layer) d.classList.add("below");
    if (p[2] > layer) d.classList.add("above");
    d.style.pointerEvents = "none";
    board.appendChild(d);
  }
}

// ---- Zeiger: Vorschau-Rahmen und Klicks
function pointerCell(e) {
  const r = $("edboard").getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  const ua = (TW + GAP) / 2 * S, ub = (TH + GAP) / 2 * S, off = OFF * S;
  const base = PAD * S + (GZ - 1) * off - layer * off;
  // Einrasten: normal auf ganze Plätze. Zeigt man ungefähr auf die Mitte ZWISCHEN
  // zwei Plätzen, rastet der Stein dort ein (halber Versatz). "fein" = immer halbe Schritte.
  const snap = v => {
    if ($("edhalf").checked) return Math.round(v);
    const g = 2 * Math.round(v / 2), d = v - g;
    return Math.abs(d) > 0.6 ? g + Math.sign(d) : g;
  };
  let x = snap(((px - base) - TW * S / 2) / ua);
  let y = snap(((py - base) - TH * S / 2) / ub);
  x = Math.max(0, Math.min(GW - 2, x));
  y = Math.max(0, Math.min(GH - 2, y));
  return { x: x, y: y, px: px, py: py };
}

function updateGhost(e) {
  const g = $("ghost");
  if (testing) { g.hidden = true; return; }
  const c = pointerCell(e);
  const wantDel = tool === "del" || e.buttons === 2;
  if (wantDel) {
    const p = tileAtPointer(c.px, c.py);
    if (!p) { g.hidden = true; return; }
    const r = tilePos(p);
    Object.assign(g.style, { left: r.left + "px", top: r.top + "px", width: r.w + "px", height: r.h + "px" });
    g.className = removeProblem(p[0], p[1], p[2], cellMap(tiles.values())) ? "bad" : "del";
    g.hidden = false;
    return;
  }
  const r = tilePos([c.x, c.y, layer]);
  Object.assign(g.style, { left: r.left + "px", top: r.top + "px", width: r.w + "px", height: r.h + "px" });
  g.className = placeProblem(c.x, c.y, layer, cellMap(tiles.values())) ? "bad" : "";
  g.hidden = false;
}

// Gedrückt halten und ziehen = viele Steine auf einmal setzen bzw. entfernen.
// Ein ganzer Zug ist EIN Rückgängig-Schritt.
let paint = null;   // { mode: "add"|"del", last: "x,y", changed: bool }

function paintAt(e) {
  const c = pointerCell(e);
  if (paint.mode === "del") {
    const p = tileAtPointer(c.px, c.py);
    if (!p) return;
    const k = key(p[0], p[1], p[2]);
    if (k === paint.last) return;
    paint.last = k;
    if (removeTile(p, true)) paint.changed = true;
  } else {
    const k = c.x + "," + c.y;
    if (k === paint.last) return;
    paint.last = k;
    // auf einem vorhandenen Stein der Ebene: still überspringen
    const vorhanden = tileAtPointer(c.px, c.py);
    if (vorhanden && vorhanden[0] === c.x && vorhanden[1] === c.y) return;
    if (addAt(c.x, c.y, true)) paint.changed = true;
  }
}

function onPointerDown(e) {
  if (testing) return;
  if (e.button !== 0 && e.button !== 2) return;
  e.preventDefault();
  snapshot();
  paint = { mode: (tool === "del" || e.button === 2) ? "del" : "add", last: null, changed: false };
  try { $("edboard").setPointerCapture(e.pointerId); } catch (err) {}
  paintAt(e);
  updateGhost(e);
}

function onPointerMove(e) {
  if (paint && !testing) paintAt(e);
  updateGhost(e);
}

function onPointerUp() {
  if (!paint) return;
  if (!paint.changed) undoStack.pop();   // nichts verändert: keinen leeren Rückgängig-Schritt behalten
  paint = null;
}

// =====================================================================
// STATUS, SPEICHERN, LADEN
// =====================================================================
function dims(list) {
  if (!list.length) return { a: 0, b: 0, z: 0 };
  const xs = list.map(p => p[0]), ys = list.map(p => p[1]), zs = list.map(p => p[2]);
  return { a: Math.ceil((Math.max(...xs) - Math.min(...xs)) / 2 + 1), b: Math.ceil((Math.max(...ys) - Math.min(...ys)) / 2 + 1), z: Math.max(...zs) + 1 };
}

function renderStatus() {
  const n = tiles.size;
  const list = [...tiles.values()];
  const pills = [];
  pills.push(['', t("ed.count", { n: n })]);
  if (n < 2) pills.push(["bad", t("ed.toofew")]);
  else pills.push(n % 2 ? ["bad", t("ed.odd")] : ["ok", t("ed.even")]);
  if (n >= 2 && n % 2 === 0) {
    if (solvable === null) pills.push(["wait", t("ed.solv.wait")]);
    else pills.push(solvable ? ["ok", t("ed.solv.ok")] : ["bad", t("ed.solv.bad")]);
  }
  if (n) { const d = dims(list); pills.push(['', t("ed.size", { a: d.a, b: d.b, z: d.z })]); }
  const box = $("edstatus");
  box.innerHTML = "";
  for (const [cls, txt] of pills) {
    const s = document.createElement("span");
    s.className = "pill " + cls;
    s.textContent = txt;
    box.appendChild(s);
  }
  // Ebenen-Knöpfe: Zahl der Steine je Ebene anzeigen
  const counts = new Array(GZ).fill(0);
  for (const p of list) counts[p[2]]++;
  document.querySelectorAll("#edlayers button").forEach((b, z) => {
    b.textContent = z + (counts[z] ? " (" + counts[z] + ")" : "");
    b.classList.toggle("on", z === layer);
  });
}

function ready() {
  return tiles.size >= 2 && tiles.size % 2 === 0 && checkSolvable([...tiles.values()], 60);
}

function normalized(list) {
  if (!list.length) return [];
  const mx = Math.min(...list.map(p => p[0])), my = Math.min(...list.map(p => p[1]));
  return list.map(p => [p[0] - mx, p[1] - my, p[2]]).sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
}

function slug(name) {
  const s = (name || "level").toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return s || "level";
}

function saveFile() {
  if (!ready()) { showMsg(t("ed.m.notsave")); return; }
  const name = ($("edname").value || t("ed.name")).trim().slice(0, 40);
  const data = { name: name, tiles: normalized([...tiles.values()]) };
  const json = JSON.stringify(data).replace(/\],\[/g, "],\n[").replace('"tiles":[[', '"tiles":[\n[');
  const file = slug(name) + ".json";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = file;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  showMsg(t("ed.m.saved", { file: file }));
}

// Level in die Mitte des Rasters legen
function loadList(list, name) {
  const n = normalized(list.map(p => p.map(Number)));
  const d = { a: Math.max(0, ...n.map(p => p[0])), b: Math.max(0, ...n.map(p => p[1])) };
  let ox = Math.floor((GW - 2 - d.a) / 2), oy = Math.floor((GH - 2 - d.b) / 2);
  ox -= ox % 2; oy -= oy % 2;
  const moved = n.map(p => [p[0] + Math.max(0, ox), p[1] + Math.max(0, oy), p[2]]);
  if (moved.some(p => p[0] > GW - 2 || p[1] > GH - 2 || p[2] >= GZ)) { showMsg(t("ed.m.badfile")); return false; }
  snapshot();
  setTiles(moved);
  if (name) $("edname").value = name;
  layer = 0;
  changed();
  showMsg(t("ed.m.loaded", { name: name || "" }));
  return true;
}

function openFile(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      const list = Array.isArray(data) ? data : data.tiles;
      if (!Array.isArray(list) || !list.every(p => Array.isArray(p) && p.length === 3)) throw new Error("bad");
      loadList(list, data.name || file.name.replace(/\.json$/i, ""));
    } catch (e) { showMsg(t("ed.m.badfile")); }
  };
  r.readAsText(file);
}

let templates = [];
function loadTemplates() {
  fetch("/levels.json").then(r => r.ok ? r.json() : []).then(list => {
    templates = list || [];
    const sel = $("edtemplate");
    for (const l of templates) {
      const o = document.createElement("option");
      o.value = l.id;
      const k = "level." + l.id;
      o.textContent = (t(k) !== k ? t(k) : l.name) + " (" + l.tiles.length + ")";
      sel.appendChild(o);
    }
  }).catch(() => {});
}

function save() {
  try { localStorage.setItem("mj_editor", JSON.stringify({ name: $("edname").value, tiles: [...tiles.values()] })); } catch (e) {}
}
function restore() {
  try {
    const d = JSON.parse(localStorage.getItem("mj_editor") || "null");
    if (d && Array.isArray(d.tiles)) { setTiles(d.tiles); $("edname").value = d.name || ""; }
  } catch (e) {}
}

let msgTimer = null;
function showMsg(text) {
  $("edmsg").textContent = text;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => { $("edmsg").textContent = ""; }, 6000);
}

// =====================================================================
// PROBESPIELEN (klassisch: zwei gleiche freie Steine antippen)
// =====================================================================
const NORMAL = [];
for (const s of "PBZ") for (let n = 1; n <= 9; n++) NORMAL.push(s + n);
NORMAL.push("WO", "WS", "WW", "WN", "DR", "DG", "DW");
function allPairs() {
  const pairs = [];
  for (const f of NORMAL) { pairs.push([f, f], [f, f]); }
  pairs.push(["F1", "F2"], ["F3", "F4"], ["J1", "J2"], ["J3", "J4"]);
  return pairs;
}
const matchKey = f => f[0] === "F" ? "F" : (f[0] === "J" ? "J" : f);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function testDeal() {
  const list = [...tiles.values()];
  for (let i = 0; i < 100; i++) {
    const slots = dealBackward(list);
    if (!slots) continue;
    const faces = shuffle(allPairs()).slice(0, slots.length);
    testing = { faces: new Map(), sel: null, hint: null };
    slots.forEach(([a, b], k) => { testing.faces.set(a, faces[k][0]); testing.faces.set(b, faces[k][1]); });
    testInfo();
    draw();
    return true;
  }
  return false;
}
function testInfo() {
  $("testinfo").textContent = t("ed.test.left", { n: testing.faces.size });
}
function findPair() {
  const present = [...testing.faces.keys()];
  const frei = present.filter(p => isFree(p, present));
  for (let i = 0; i < frei.length; i++)
    for (let j = i + 1; j < frei.length; j++)
      if (matchKey(testing.faces.get(frei[i])) === matchKey(testing.faces.get(frei[j]))) return [frei[i], frei[j]];
  return null;
}
function testClick(p, free) {
  if (!free) { showMsg(t("ed.m.blocked")); return; }
  testing.hint = null;
  if (!testing.sel || testing.sel === p) { testing.sel = testing.sel === p ? null : p; draw(); return; }
  if (matchKey(testing.faces.get(testing.sel)) === matchKey(testing.faces.get(p))) {
    testing.faces.delete(testing.sel);
    testing.faces.delete(p);
    testing.sel = null;
    testInfo();
    if (!testing.faces.size) showMsg(t("ed.m.won"));
    else if (!findPair()) showMsg(t("ed.m.nomoves"));
  } else {
    testing.sel = p;
    showMsg(t("ed.m.nomatch"));
  }
  draw();
}
function startTest() {
  if (!ready()) { showMsg(t("ed.m.notest")); return; }
  document.body.classList.add("testing");
  testDeal();
}
function stopTest() {
  testing = null;
  document.body.classList.remove("testing");
  draw();
}

// =====================================================================
// OBERFLÄCHE
// =====================================================================
function applyTexts() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-e]").forEach(e => { e.textContent = t("ed." + e.dataset.e); });
  $("edhelp").innerHTML = t("ed.help");
  $("edname").placeholder = t("ed.name");
  $("edlang").textContent = LANG === "de" ? "EN" : "DE";
  document.title = "Mahjong Solitaire – " + t("ed.title").replace("🛠 ", "");
  const sel = $("edtheme");
  sel.innerHTML = "";
  for (const id of Object.keys(THEMES)) {
    const o = document.createElement("option");
    o.value = id; o.textContent = THEMES[id].name;
    sel.appendChild(o);
  }
  sel.value = themeId;
  renderStatus();
}

function applyEdTheme(id) {
  themeId = id;
  try { localStorage.setItem("mj_theme", id); } catch (e) {}
  document.body.className = "theme-" + id + (testing ? " testing" : "");
  $("bg").innerHTML = bgDecor(id);
  loadFonts(id);
  draw();
}

function init() {
  // Ebenen-Knöpfe
  const seg = $("edlayers");
  for (let z = 0; z < GZ; z++) {
    const b = document.createElement("button");
    b.onclick = () => { layer = z; renderStatus(); draw(); };
    seg.appendChild(b);
  }
  document.querySelectorAll("#edtools button").forEach(b => {
    b.onclick = () => {
      tool = b.dataset.tool;
      document.querySelectorAll("#edtools button").forEach(x => x.classList.toggle("on", x === b));
    };
  });
  for (const id of ["edhide", "edhalf", "edmirx", "edmiry"]) $(id).onchange = draw;
  $("edundo").onclick = undo;
  $("ednew").onclick = () => {
    if (tiles.size && !confirm(t("ed.m.newq"))) return;
    snapshot(); tiles = new Map(); layer = 0; $("edname").value = ""; changed();
  };
  $("edtemplate").onchange = () => {
    const l = templates.find(x => x.id === $("edtemplate").value);
    if (l) loadList(l.tiles, l.name || (t("level." + l.id) !== "level." + l.id ? t("level." + l.id) : l.id));
    $("edtemplate").value = "";
  };
  $("edfile").onchange = e => { if (e.target.files[0]) openFile(e.target.files[0]); e.target.value = ""; };
  $("edsave").onclick = saveFile;
  $("edtest").onclick = startTest;
  $("testback").onclick = stopTest;
  $("testdeal").onclick = () => { testDeal(); showMsg(""); };
  $("testhint").onclick = () => { if (!testing) return; testing.hint = findPair(); if (!testing.hint) showMsg(t("ed.m.nomoves")); draw(); };
  $("edname").oninput = save;
  $("edtheme").onchange = () => applyEdTheme($("edtheme").value);
  $("edlang").onclick = () => {
    LANG = LANG === "de" ? "en" : "de";
    try { localStorage.setItem("mj_lang", LANG); } catch (e) {}
    applyTexts();
    loadTemplatesNames();
    draw();
  };

  const board = $("edboard");
  board.addEventListener("pointermove", onPointerMove);
  board.addEventListener("pointerleave", () => { if (!paint) $("ghost").hidden = true; });
  board.addEventListener("pointerdown", onPointerDown);
  board.addEventListener("pointerup", onPointerUp);
  board.addEventListener("pointercancel", onPointerUp);
  board.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT") return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
    if (/^[0-5]$/.test(e.key)) { layer = Number(e.key); renderStatus(); draw(); }
  });
  window.addEventListener("resize", draw);

  restore();
  applyTexts();
  applyEdTheme(themeId);
  loadTemplates();
  changed();
}

function loadTemplatesNames() {
  const sel = $("edtemplate");
  [...sel.options].forEach(o => {
    if (!o.value) { o.textContent = t("ed.template"); return; }
    const l = templates.find(x => x.id === o.value);
    if (!l) return;
    const k = "level." + l.id;
    o.textContent = (t(k) !== k ? t(k) : l.name) + " (" + l.tiles.length + ")";
  });
}

init();
