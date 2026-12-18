// Tiny WebAudio lantern chimes, made on the fly. No files, no network, and
// silence is always an option: the mute toggle lives on the table.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(frequency, seconds, delay = 0, type = 'sine', gain = 0.08) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds);
}

export function playSelectSound() { tone(660, 0.12); }
export function playCardSound() { tone(440, 0.16); tone(880, 0.2, 0.07); }
export function playChainSound() { tone(740, 0.14); tone(988, 0.14, 0.08); tone(1318, 0.22, 0.16); }
export function playClashSound() { tone(196, 0.28, 0, 'triangle', 0.12); tone(147, 0.34, 0.05, 'triangle', 0.1); }
export function playWinSound() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, i * 0.13)); }
export function playLossSound() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, i * 0.15, 'triangle')); }

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
