// Tiny square-wave blips made with Web Audio, so there are no sound files.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function setMuted(value) { muted = value; }

function audio() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// notes: [frequency Hz, duration s] played one after another.
function blip(notes, volume = 0.06) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  let t = ac.currentTime;
  for (const [freq, dur] of notes) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur);
    t += dur;
  }
}

export const SOUNDS = {
  jump: () => blip([[660, 0.05], [990, 0.07]]),
  hit: () => blip([[300, 0.08], [200, 0.12]], 0.08),
  over: () => blip([[523, 0.12], [392, 0.12], [262, 0.25]], 0.08),
  coin: () => blip([[1320, 0.04], [1760, 0.06]], 0.04),
  combo: () => blip([[660, 0.05], [880, 0.05], [1100, 0.08]], 0.05),
  power: () => blip([[523, 0.05], [784, 0.05], [1046, 0.05], [1568, 0.1]], 0.05),
  shield: () => blip([[440, 0.05], [220, 0.1]], 0.07),
  level: () => blip([[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.07], [1318, 0.16]], 0.06),
  milestone: () => blip([[880, 0.06], [1175, 0.06], [1568, 0.1]], 0.05),
};

export function play(event) {
  SOUNDS[event]?.();
}
