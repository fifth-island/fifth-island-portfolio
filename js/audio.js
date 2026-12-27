// Sound: synthesised whale clicks and a quiet bed of water noise. Nothing plays before the visitor presses a button.
let ctx, master, bed;
let enabled = true;

export function initAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = enabled ? 0.5 : 0;
      master.connect(ctx.destination);
      // water: looped noise through a low filter
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        last = last * 0.985 + (Math.random() * 2 - 1) * 0.015;
        data[i] = last * 9;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 420;
      bed = ctx.createGain();
      bed.gain.value = 0.16;
      source.connect(low).connect(bed).connect(master);
      source.start();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch {
    ctx = null;
  }
}

export function setSound(on) {
  enabled = on;
  if (master) master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.05);
}

/** One click, `delay` seconds from now. */
export function click(delay = 0) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + delay;
  const length = Math.floor(ctx.sampleRate * 0.03);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.0035));
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 3400;
  band.Q.value = 1.1;
  source.connect(band).connect(master);
  source.start(t);
  const knock = ctx.createOscillator();
  const gain = ctx.createGain();
  knock.frequency.setValueAtTime(880, t);
  knock.frequency.exponentialRampToValueAtTime(230, t + 0.035);
  gain.gain.setValueAtTime(0.4, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  knock.connect(gain).connect(master);
  knock.start(t);
  knock.stop(t + 0.07);
}
