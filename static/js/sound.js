// =====================================================================
// SOUND (wird direkt im Browser erzeugt, keine Sounddateien nötig)
// =====================================================================
let audioCtx = null;
let muted = false;
try { muted = localStorage.getItem("mj_muted") === "1"; } catch (e) {}

function getAudio() {
  if (!audioCtx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    audioCtx = new C();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type, vol, delay, toFreq) {
  if (muted) return;
  const c = getAudio();
  if (!c) return;
  const t = c.currentTime + (delay || 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, t);
  if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

const SFX = {
  select: () => tone(880, 0.05, "triangle", 0.07),
  match: combo => {
    const k = Math.pow(1.12, Math.min(combo || 1, 5) - 1);   // höher bei Combo
    const art = THEMES[themeId].sound;
    if (art === "nature") {          // Holz-"Tock" + leises Glöckchen
      tone(262 * k, 0.07, "triangle", 0.18); tone(784 * k, 0.2, "sine", 0.07, 0.05);
    } else if (art === "retro") {    // 8-Bit-"Bling"
      tone(988 * k, 0.07, "square", 0.06); tone(1319 * k, 0.16, "square", 0.06, 0.07);
    } else if (art === "future") {   // Rutsche nach oben
      tone(600 * k, 0.18, "sine", 0.1, 0, 1300 * k); tone(1800 * k, 0.08, "sine", 0.04, 0.13);
    } else if (art === "ocean") {    // "Blubb"
      tone(260 * k, 0.12, "sine", 0.16, 0, 620 * k); tone(340 * k, 0.12, "sine", 0.12, 0.1, 820 * k);
    } else {                         // klassisch
      tone(523 * k, 0.12, "sine", 0.14); tone(784 * k, 0.2, "sine", 0.11, 0.08);
    }
  },
  store: () => { tone(392, 0.08, "triangle", 0.1); tone(330, 0.1, "triangle", 0.08, 0.06); },
  error: () => tone(150, 0.16, "square", 0.05),
  snatch: () => { tone(700, 0.07, "sawtooth", 0.05); tone(420, 0.14, "sawtooth", 0.045, 0.06); },
  other: () => tone(330, 0.06, "sine", 0.05),
  back: () => { tone(330, 0.08, "triangle", 0.09); tone(247, 0.12, "triangle", 0.08, 0.07); },
  tick: () => tone(1200, 0.03, "square", 0.035),
  end: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, "sine", 0.12, i * 0.12))
};

function updateSoundButton() { document.getElementById("soundbtn").textContent = muted ? "🔇" : "🔊"; }
