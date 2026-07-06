let ctx = null;

function ensureContext() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, duration, type = 'sine', volume = 0.15) {
  const ac = ensureContext();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  osc.connect(gain);
  gain.connect(ac.destination);
  const now = ac.currentTime;
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.start(now);
  osc.stop(now + duration);
}

export function playDiceClick() {
  tone(520, 0.06, 'triangle', 0.12);
}

export function playScore() {
  tone(660, 0.08, 'sine', 0.14);
  setTimeout(() => tone(880, 0.1, 'sine', 0.12), 70);
}

export function playYahtzee() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(f, 0.15, 'square', 0.1), i * 90);
  });
}

export function playWin() {
  [392, 494, 587, 784, 988].forEach((f, i) => {
    setTimeout(() => tone(f, 0.2, 'sine', 0.13), i * 120);
  });
}

export function playUndo() {
  tone(330, 0.1, 'triangle', 0.1);
}
