let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = !!on;
}

export function isSoundEnabled() {
  return enabled;
}

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function unlock() {
  const c = ac();
  if (!c) return;
  if (c.state === "suspended") c.resume();
}

function beep(freq, dur, type, gain, slide) {
  if (!enabled) return;
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur + 0.02);
}

export function stitchTick() {
  // Short pull (thread yanked from the picture) then a tiny wind onto the bobbin.
  const pull = 340 + Math.random() * 40;
  beep(pull, 0.055, "triangle", 0.045, pull * 0.45);
  setTimeout(() => beep(520 + Math.random() * 80, 0.07, "sawtooth", 0.022, 880), 16);
}

export function mergePop() {
  beep(220, 0.12, "triangle", 0.08, 520);
  setTimeout(() => beep(660, 0.08, "sine", 0.05), 40);
}

export function whoosh() {
  beep(180, 0.16, "sawtooth", 0.03, 420);
}

export function winChime() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((n, i) => setTimeout(() => beep(n, 0.28, "sine", 0.07), i * 110));
}

export function shakeClick() {
  beep(140, 0.07, "square", 0.04);
}

export function failSound() {
  // Soft, sad descending sigh — not a harsh buzz.
  beep(392, 0.22, "sine", 0.055, 262);
  setTimeout(() => beep(330, 0.28, "triangle", 0.04, 196), 140);
  setTimeout(() => beep(247, 0.4, "sine", 0.035, 165), 300);
}
