// Emberfall Vale — every sound is synthesized with WebAudio: no audio files,
// no network, and the same code plays the chop, the growl and the fire.
export function createAudio() {
  const audio = {
    context: null,
    master: null,
    fireNodes: null,
    muted: false,
    enabled: false,
  };
  return audio;
}

function ensureContext(audio) {
  if (audio.context) {
    if (audio.context.state === 'suspended') void audio.context.resume();
    return true;
  }
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return false;
    audio.context = new Ctx();
    audio.master = audio.context.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.context.destination);
    audio.enabled = true;
    return true;
  } catch {
    return false;
  }
}

export function unlockAudio(audio) {
  return ensureContext(audio);
}

function tone(audio, { frequency, frequencyEnd, duration, type = 'sine', volume = 0.2, delay = 0 }) {
  if (!audio.enabled || audio.muted || !audio.context) return;
  const now = audio.context.currentTime + delay;
  const osc = audio.context.createOscillator();
  const gain = audio.context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (frequencyEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, frequencyEnd), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

function noiseBurst(audio, { duration, volume = 0.2, lowpass = 1200, delay = 0 }) {
  if (!audio.enabled || audio.muted || !audio.context) return;
  const now = audio.context.currentTime + delay;
  const length = Math.max(1, Math.floor(audio.context.sampleRate * duration));
  const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  const filter = audio.context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audio.context.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start(now);
}

export function playChop(audio) {
  noiseBurst(audio, { duration: 0.09, volume: 0.35, lowpass: 900 });
  tone(audio, { frequency: 180, frequencyEnd: 90, duration: 0.08, type: 'triangle', volume: 0.22 });
}

export function playPickup(audio) {
  tone(audio, { frequency: 620, frequencyEnd: 940, duration: 0.12, type: 'sine', volume: 0.2 });
}

export function playCraft(audio) {
  tone(audio, { frequency: 320, duration: 0.1, type: 'triangle', volume: 0.2 });
  tone(audio, { frequency: 480, duration: 0.14, type: 'triangle', volume: 0.2, delay: 0.09 });
  tone(audio, { frequency: 640, duration: 0.18, type: 'triangle', volume: 0.18, delay: 0.18 });
}

export function playEat(audio) {
  tone(audio, { frequency: 300, frequencyEnd: 180, duration: 0.12, type: 'sine', volume: 0.22 });
  noiseBurst(audio, { duration: 0.06, volume: 0.12, lowpass: 2000, delay: 0.05 });
}

export function playHurt(audio) {
  tone(audio, { frequency: 220, frequencyEnd: 70, duration: 0.25, type: 'sawtooth', volume: 0.25 });
  noiseBurst(audio, { duration: 0.15, volume: 0.2, lowpass: 600 });
}

export function playWolfGrowl(audio) {
  tone(audio, { frequency: 95, frequencyEnd: 55, duration: 0.7, type: 'sawtooth', volume: 0.16 });
  tone(audio, { frequency: 130, frequencyEnd: 70, duration: 0.55, type: 'square', volume: 0.07, delay: 0.05 });
}

export function playWolfDie(audio) {
  tone(audio, { frequency: 300, frequencyEnd: 60, duration: 0.4, type: 'sawtooth', volume: 0.18 });
}

export function playDeny(audio) {
  tone(audio, { frequency: 160, duration: 0.12, type: 'square', volume: 0.12 });
}

export function playDawn(audio) {
  tone(audio, { frequency: 392, duration: 0.25, type: 'sine', volume: 0.16 });
  tone(audio, { frequency: 523, duration: 0.35, type: 'sine', volume: 0.16, delay: 0.18 });
  tone(audio, { frequency: 659, duration: 0.5, type: 'sine', volume: 0.14, delay: 0.36 });
}

export function playWin(audio) {
  [523, 659, 784, 1047].forEach((frequency, i) => {
    tone(audio, { frequency, duration: 0.4, type: 'triangle', volume: 0.18, delay: i * 0.16 });
  });
}

export function playLose(audio) {
  [392, 330, 262, 196].forEach((frequency, i) => {
    tone(audio, { frequency, duration: 0.45, type: 'triangle', volume: 0.16, delay: i * 0.2 });
  });
}

/** A looping fire crackle that follows the nearest campfire; call every frame. */
export function updateFireSound(audio, distanceToFire) {
  if (!audio.enabled || !audio.context) return;
  if (distanceToFire === null || distanceToFire > 520) {
    stopFireSound(audio);
    return;
  }
  if (!audio.fireNodes) {
    const length = audio.context.sampleRate;
    const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = audio.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = audio.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    const gain = audio.context.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    source.start();
    audio.fireNodes = { source, gain };
  }
  const closeness = Math.max(0, 1 - distanceToFire / 520);
  audio.fireNodes.gain.gain.setTargetAtTime(0.05 + closeness * 0.09, audio.context.currentTime, 0.2);
}

export function stopFireSound(audio) {
  if (!audio.fireNodes || !audio.context) return;
  try {
    audio.fireNodes.source.stop();
  } catch {
    // Already stopped.
  }
  audio.fireNodes = null;
}
