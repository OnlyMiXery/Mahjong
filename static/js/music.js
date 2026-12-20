// =====================================================================
// HINTERGRUNDMUSIK (wird im Browser erzeugt - keine Musikdateien nötig)
// Pro Theme drei Stücke: "lobby" (spannend, einladend), "soft" (sanft),
// "fast" (schneller). Melodien entstehen aus Tonleiter, Akkordfolge und
// einem festen Zufallswert pro Theme - so klingt jedes Theme anders,
// aber dasselbe Stück wiederholt sich immer gleich (8 Takte Schleife).
// =====================================================================
const MUSIC = (() => {
  const SCALES = {
    pent: [0, 2, 4, 7, 9], major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11]
  };
  // Grundton (MIDI), Tonleiter, Akkordfolge (Stufen), Klangfarben, Tempo
  const CONF = {
    classic: { root: 62, scale: "pent", prog: [0, 3, 1, 4], lead: "pluck", pad: "softpad", bass: "sinebass",
               drums: "hand", echo: 0.22, bpm: { lobby: 112, soft: 68, fast: 106 } },
    nature:  { root: 65, scale: "major", prog: [0, 5, 3, 4], lead: "marimba", pad: "softpad", bass: "sinebass",
               drums: "wood", echo: 0.15, bpm: { lobby: 118, soft: 74, fast: 114 } },
    retro:   { root: 57, scale: "minor", prog: [0, 5, 2, 6], lead: "pulse", pad: "sawpad", bass: "squarebass",
               drums: "chip", echo: 0.12, bpm: { lobby: 132, soft: 90, fast: 136 } },
    future:  { root: 52, scale: "dorian", prog: [0, 3, 6, 4], lead: "sawlead", pad: "widepad", bass: "pulsebass",
               drums: "electro", echo: 0.3, bpm: { lobby: 126, soft: 82, fast: 124 } },
    ocean:   { root: 67, scale: "lydian", prog: [0, 4, 5, 3], lead: "bell", pad: "slowpad", bass: "sinebass",
               drums: "bubble", echo: 0.38, bpm: { lobby: 110, soft: 62, fast: 98 } }
  };
  const SEED = { classic: 11, nature: 23, retro: 37, future: 41, ocean: 53 };
  // gleicht die Lautstärke der Themes und Stücke aneinander an
  const LEVEL = { classic: 0.8, nature: 0.8, retro: 1.75, future: 1.9, ocean: 0.8 };
  const KIND_LEVEL = { lobby: 1, soft: 0.85, fast: 1.05 };

  let ctx = null, out = null, delayIn = null, noise = null, pulseWave = null;
  let trackGain = null, track = null, step = 0, nextTime = 0, timer = null, playingKey = "";
  let mode = "soft", vol = 0.5, wantKind = "lobby";
  try {
    mode = localStorage.getItem("mj_music") || "soft";
    const v = localStorage.getItem("mj_musicvol");
    if (v !== null) vol = Number(v);
  } catch (e) {}

  function rngFrom(seed) {   // kleiner fester Zufallsgenerator (immer gleiche Folge)
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function setup() {
    const c = getAudio();
    if (!c) return false;
    if (!out) buildGraph(c);
    return true;
  }

  function buildGraph(c) {
    {
      ctx = c;
      out = c.createGain();
      out.gain.value = vol * 0.55;
      const comp = c.createDynamicsCompressor();
      out.connect(comp);
      comp.connect(c.destination);
      // Echo (für Glocken, Synthies ...)
      delayIn = c.createGain();
      const d = c.createDelay(1.5), fb = c.createGain(), wet = c.createGain();
      d.delayTime.value = 0.36; fb.gain.value = 0.38; wet.gain.value = 0.55;
      delayIn.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(out);
      // Rauschen für Schlagzeug
      noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const ch = noise.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      // Puls-Welle (25 %) für den 8-Bit-Klang
      const N = 32, re = new Float32Array(N), im = new Float32Array(N);
      for (let n = 1; n < N; n++) re[n] = 2 * Math.sin(n * Math.PI * 0.25) / (n * Math.PI);
      pulseWave = c.createPeriodicWave(re, im);
    }
  }

  // ---------------------------------------------------------- Komponieren
  function degToMidi(cf, deg, octave) {
    const sc = SCALES[cf.scale], n = sc.length;
    const o = Math.floor(deg / n), idx = ((deg % n) + n) % n;
    return cf.root + 12 * (o + (octave || 0)) + sc[idx];
  }

  function compose(theme, kind) {
    const cf = CONF[theme], sc = SCALES[cf.scale], n = sc.length;
    const rnd = rngFrom(SEED[theme] * 7 + (kind === "soft" ? 1 : kind === "fast" ? 2 : 3));
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    const BARS = 8, LEN = BARS * 16;
    const ev = Array.from({ length: LEN }, () => []);
    const add = (s, e) => ev[s % LEN].push(e);
    const prog = kind === "lobby" ? [cf.prog[0], cf.prog[0], cf.prog[1], cf.prog[3]] : cf.prog;

    const RHY = {
      soft: [[0, 6, 8, 12], [0, 8], [0, 4, 8, 14], [0, 10, 12]],
      fast: [[0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 6, 8, 10, 12, 14], [0, 2, 3, 6, 8, 11, 12, 14], [0, 4, 6, 8, 12, 14]],
      lobby: [[0, 3, 6, 8, 10, 12], [0, 3, 6, 10, 12, 14], [0, 2, 4, 6, 8, 11, 14]]
    }[kind];
    // Motiv (2 Takte) einmal erfinden und mit Variation wiederholen -> erkennbare Melodie
    let pos = n + Math.floor(rnd() * 3);
    const motif = [];
    for (let b = 0; b < 2; b++) {
      const r = pick(RHY), notes = [];
      r.forEach((st, i) => {
        if (st === 0 || st === 8) pos = pos - (pos % 2) + (rnd() < 0.5 ? 0 : 2);   // auf Akkordton
        else pos += pick([-2, -1, -1, 1, 1, 2, 0]);
        pos = Math.max(n - 2, Math.min(n * 2 + 2, pos));
        const next = r[i + 1] !== undefined ? r[i + 1] : 16;
        notes.push([st, pos, Math.max(1, next - st)]);
      });
      motif.push(notes);
    }

    for (let bar = 0; bar < BARS; bar++) {
      const chord = prog[bar % prog.length];
      const base = bar * 16;
      // Melodie: Motiv, in der zweiten Hälfte leicht verändert
      const m = motif[bar % 2], shift = (bar >= 4 && bar % 2 === 1) ? pick([-1, 1, 2]) : 0;
      if (!(kind === "lobby" && bar < 2)) {   // Lobby: erst Spannung aufbauen
        m.forEach(([st, deg, dur]) => {
          add(base + st, { i: cf.lead, m: degToMidi(cf, deg + chord + shift, 0), d: kind === "soft" ? dur : Math.min(dur, 3), v: kind === "soft" ? 0.62 : 0.46 });
        });
      }
      // Bass
      const r0 = degToMidi(cf, chord, -2), r5 = degToMidi(cf, chord + (n === 5 ? 3 : 4), -2);
      if (kind === "soft") { add(base, { i: cf.bass, m: r0, d: 8, v: 0.3 }); add(base + 8, { i: cf.bass, m: r5, d: 8, v: 0.24 }); }
      else if (kind === "fast") [[0, r0], [4, r0], [8, r5], [12, r0 + 12], [14, r5]].forEach(([s, mm]) => add(base + s, { i: cf.bass, m: mm, d: 2, v: 0.5 }));
      else for (let s = 0; s < 16; s += 2) add(base + s, { i: cf.bass, m: s % 8 === 6 ? r5 : r0, d: 2, v: 0.5 });
      // Flächenklang (Akkord)
      const triad = [0, 2, 4].map(k => degToMidi(cf, chord + k, -1));
      triad.forEach(mm => add(base, { i: cf.pad, m: mm, d: kind === "soft" ? 16 : 8, v: kind === "soft" ? 0.11 : 0.08 }));
      if (kind !== "soft") triad.forEach(mm => add(base + 8, { i: cf.pad, m: mm, d: 8, v: 0.08 }));
      // Arpeggio (Lobby und schnelle Stücke): steigende Akkordtöne
      if (kind === "lobby" || (kind === "fast" && (theme === "retro" || theme === "future"))) {
        const ar = [0, 2, 4, 7].map(k => degToMidi(cf, chord + k, 0));
        for (let s = 0; s < 16; s++) add(base + s, { i: cf.lead, m: ar[s % 4] + (kind === "lobby" && bar >= 6 ? 12 : 0), d: 1, v: 0.16 });
      }
      // Schlagzeug
      drumBar(cf.drums, kind, bar, base, add, rnd);
    }
    return { len: LEN, bpm: cf.bpm[kind], ev: ev, echo: cf.echo, level: LEVEL[theme] * KIND_LEVEL[kind] };
  }

  function drumBar(kit, kind, bar, base, add, rnd) {
    const D = (s, i, v) => add(base + s, { i: i, v: v || 1 });
    if (kind === "soft") {
      if (kit === "wood") { D(0, "wood", 0.5); D(8, "wood", 0.35); }
      else if (kit === "bubble") { if (rnd() < 0.7) D(Math.floor(rnd() * 16), "bubble", 0.6); }
      else if (kit === "hand") { D(0, "tom", 0.45); if (bar % 2) D(10, "tom", 0.3); }
      else { for (let s = 0; s < 16; s += 4) D(s, "hat", 0.35); }
      return;
    }
    if (kind === "fast") {
      D(0, "kick"); D(8, "kick", 0.85);
      if (kit === "electro" || kit === "chip") D(10, "kick", 0.6);
      if (kit === "wood") { D(4, "wood"); D(12, "wood"); D(14, "wood", 0.5); }
      else if (kit === "hand") { D(4, "tom", 0.8); D(12, "tom", 0.8); D(6, "tom", 0.4); }
      else D(4, "snare"), D(12, "snare");
      for (let s = 2; s < 16; s += 4) D(s, kit === "bubble" ? "bubble" : "hat", 0.6);
      if (kit !== "bubble") for (let s = 0; s < 16; s += 4) D(s, "hat", 0.3);
      return;
    }
    // Lobby: treibend, baut Spannung auf, Wirbel + Rauschen vor dem Neustart
    if (bar >= 1) for (let s = 0; s < 16; s += 4) D(s, "kick", bar < 2 ? 0.6 : 1);
    if (bar >= 2) { D(4, kit === "wood" ? "wood" : "snare"); D(12, kit === "wood" ? "wood" : "snare"); }
    for (let s = 0; s < 16; s += 2) D(s, "hat", s % 4 === 2 ? 0.7 : 0.35);
    if (bar === 7) { for (let s = 8; s < 16; s++) D(s, "snare", 0.3 + (s - 8) * 0.08); D(0, "riser", 1); }
  }

  // ---------------------------------------------------------- Klangerzeugung
  function env(g, t, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    if (hold > 0) g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + Math.max(0, hold) + rel);
    return t + a + Math.max(0, hold) + rel + 0.05;
  }
  function osc(type, f, t, end, dest, detune) {
    const o = ctx.createOscillator();
    if (type === "pulse") o.setPeriodicWave(pulseWave); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (detune) o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(end);
    return o;
  }
  function voice(e, t, stepDur, echo) {
    const f = mtof(e.m), dur = e.d * stepDur, v = e.v;
    const g = ctx.createGain();
    g.connect(trackGain);
    const send = (amt) => { const s = ctx.createGain(); s.gain.value = amt; g.connect(s); s.connect(delayIn); };
    let end;
    switch (e.i) {
      case "pluck": {   // gezupft (Guzheng-artig)
        const lp = ctx.createBiquadFilter(); lp.frequency.value = 3200; lp.connect(g);
        end = env(g, t, 0.004, v * 0.5, 0, 0.5 + Math.min(dur, 0.8));
        osc("triangle", f, t, end, lp); osc("sine", f * 2, t, end, lp);
        send(echo); break;
      }
      case "marimba": {
        end = env(g, t, 0.003, v * 0.55, 0, 0.45);
        osc("sine", f, t, end, g);
        const g2 = ctx.createGain(); g2.connect(g); const e2 = env(g2, t, 0.002, 0.35, 0, 0.08); osc("sine", f * 4, t, e2, g2);
        send(echo); break;
      }
      case "pulse": {
        const lp = ctx.createBiquadFilter(); lp.frequency.value = 2600; lp.connect(g);
        end = env(g, t, 0.005, v * 0.22, Math.max(0, dur - 0.06), 0.06);
        osc("pulse", f, t, end, lp); send(echo); break;
      }
      case "sawlead": {
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 6;
        lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(700, t + Math.max(0.12, dur));
        lp.connect(g);
        end = env(g, t, 0.01, v * 0.2, Math.max(0, dur - 0.08), 0.12);
        osc("sawtooth", f, t, end, lp); osc("sawtooth", f, t, end, lp, 7); send(echo); break;
      }
      case "bell": {
        end = env(g, t, 0.003, v * 0.45, 0, 1.3);
        osc("sine", f, t, end, g);
        const g2 = ctx.createGain(); g2.connect(g); const e2 = env(g2, t, 0.002, 0.25, 0, 0.5); osc("sine", f * 2.76, t, e2, g2);
        send(echo); break;
      }
      case "softpad": case "slowpad": {
        const a = e.i === "slowpad" ? 1.2 : 0.5;
        end = env(g, t, a, v * 0.4, Math.max(0, dur - a), 0.9);
        osc(e.i === "slowpad" ? "triangle" : "sine", f, t, end, g, -6); osc("sine", f, t, end, g, 6);
        send(echo * 0.6); break;
      }
      case "sawpad": case "widepad": {
        const lp = ctx.createBiquadFilter(); lp.frequency.value = e.i === "widepad" ? 1500 : 1100; lp.connect(g);
        end = env(g, t, 0.35, v * 0.22, Math.max(0, dur - 0.35), 0.7);
        osc("sawtooth", f, t, end, lp, -10); osc("sawtooth", f, t, end, lp, 10);
        if (e.i === "widepad") osc("sawtooth", f * 2, t, end, lp, 3);
        send(echo * 0.5); break;
      }
      case "sinebass": {
        end = env(g, t, 0.01, v * 0.75, Math.max(0, dur - 0.1), 0.12);
        osc("sine", f, t, end, g); osc("triangle", f, t, end, g); break;
      }
      case "squarebass": case "pulsebass": {
        const lp = ctx.createBiquadFilter(); lp.frequency.value = 700; lp.connect(g);
        end = env(g, t, 0.005, v * 0.35, Math.max(0, dur - 0.05), 0.06);
        osc(e.i === "squarebass" ? "square" : "pulse", f, t, end, lp); break;
      }
      default: return;
    }
  }
  function noiseHit(t, v, type, freq, decay, dest) {
    const src = ctx.createBufferSource(); src.buffer = noise;
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = freq;
    const g = ctx.createGain(); src.connect(flt); flt.connect(g); g.connect(dest || trackGain);
    const end = env(g, t, 0.002, v, 0, decay);
    src.start(t); src.stop(end);
    return flt;
  }
  function drum(e, t, barDur) {
    const v = e.v;
    if (e.i === "kick") {
      const g = ctx.createGain(); g.connect(trackGain);
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      const end = env(g, t, 0.003, 0.9 * v, 0, 0.28); o.connect(g); o.start(t); o.stop(end);
    } else if (e.i === "snare") {
      noiseHit(t, 0.35 * v, "highpass", 1500, 0.14);
      const g = ctx.createGain(); g.connect(trackGain); const end = env(g, t, 0.002, 0.25 * v, 0, 0.08);
      const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = 190; o.connect(g); o.start(t); o.stop(end);
    } else if (e.i === "hat") {
      noiseHit(t, 0.12 * v, "highpass", 7500, 0.035);
    } else if (e.i === "wood" || e.i === "tom" || e.i === "bubble") {
      const g = ctx.createGain(); g.connect(trackGain);
      const o = ctx.createOscillator(); o.type = "sine";
      const f0 = e.i === "wood" ? 1050 : e.i === "tom" ? 170 : 380, f1 = e.i === "wood" ? 800 : e.i === "tom" ? 110 : 1250;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + (e.i === "bubble" ? 0.09 : 0.08));
      const end = env(g, t, 0.002, (e.i === "tom" ? 0.6 : 0.3) * v, 0, e.i === "tom" ? 0.25 : 0.07);
      o.connect(g); o.start(t); o.stop(end);
    } else if (e.i === "riser") {   // Rauschen, das ansteigt (Vorfreude)
      const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 3;
      bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(6000, t + barDur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + barDur);
      g.gain.exponentialRampToValueAtTime(0.0001, t + barDur + 0.05);
      src.connect(bp); bp.connect(g); g.connect(trackGain); src.start(t); src.stop(t + barDur + 0.1);
    }
  }

  // ---------------------------------------------------------- Ablauf
  function tick() {
    if (!track || !ctx) return;
    const stepDur = 60 / track.bpm / 4;
    while (nextTime < ctx.currentTime + 0.15) {
      for (const e of track.ev[step]) {
        if (["kick", "snare", "hat", "wood", "tom", "bubble", "riser"].includes(e.i)) drum(e, nextTime, stepDur * 16);
        else voice(e, nextTime, stepDur, track.echo);
      }
      nextTime += stepDur;
      step = (step + 1) % track.len;
    }
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    if (trackGain && ctx) {
      const old = trackGain;
      old.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.setValueAtTime(old.gain.value, ctx.currentTime);
      old.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      setTimeout(() => old.disconnect(), 1200);
    }
    trackGain = null; track = null; playingKey = "";
  }

  function play(theme, kind) {
    const key = theme + ":" + kind;
    if (key === playingKey) return;
    if (!setup()) return;
    stop();
    track = compose(theme, kind);
    trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0, ctx.currentTime);
    trackGain.gain.linearRampToValueAtTime(track.level, ctx.currentTime + 1.2);
    trackGain.connect(out);
    step = 0;
    nextTime = ctx.currentTime + 0.1;
    playingKey = key;
    timer = setInterval(tick, 25);
    tick();
  }

  return {
    get mode() { return mode; },
    get volume() { return vol; },
    // kind: "lobby" oder "game" - spielt das passende Stück zum aktuellen Theme
    update(kind) {
      if (kind) wantKind = kind;
      if (mode === "off" || !audioCtx) { stop(); return; }
      play(themeId, wantKind === "game" ? mode : "lobby");
    },
    setMode(m) {
      mode = m;
      try { localStorage.setItem("mj_music", m); } catch (e) {}
      playingKey = playingKey ? "x" : "";   // erzwingt Neustart mit neuem Stück
      this.update();
    },
    setVolume(v) {
      vol = v;
      try { localStorage.setItem("mj_musicvol", String(v)); } catch (e) {}
      if (out && ctx) out.gain.setTargetAtTime(v * 0.55, ctx.currentTime, 0.05);
    },
    compose: compose,   // für Tests
    // Test/Hörprobe: rendert ein Stück offline und gibt den AudioBuffer zurück
    renderOffline(theme, kind, seconds) {
      const saved = [ctx, out, delayIn, noise, pulseWave, trackGain, track, vol];
      const oc = new OfflineAudioContext(1, 44100 * seconds, 44100);
      vol = 0.8;
      buildGraph(oc);
      track = compose(theme, kind);
      trackGain = oc.createGain(); trackGain.gain.value = track.level; trackGain.connect(out);
      const stepDur = 60 / track.bpm / 4;
      let t = 0.05, st = 0;
      while (t < seconds - 0.5) {
        for (const e of track.ev[st]) {
          if (["kick", "snare", "hat", "wood", "tom", "bubble", "riser"].includes(e.i)) drum(e, t, stepDur * 16);
          else voice(e, t, stepDur, track.echo);
        }
        t += stepDur; st = (st + 1) % track.len;
      }
      [ctx, out, delayIn, noise, pulseWave, trackGain, track, vol] = saved;
      return oc.startRendering();
    }
  };
})();
