// audio.js — procedural Web Audio: piston engine whose pitch follows the
// throttle, wind rush that follows airspeed, a stall horn, gate chimes
// that climb with the combo, touchdown thump and a delivery fanfare.
// No audio files, no network; starts on the first key or click.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch from throttle.
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = "sawtooth";
    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = "square";
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
    this.engineOsc2.start();
    // Wind: filtered noise, gain from airspeed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.windSrc = ctx.createBufferSource();
    this.windSrc.buffer = buffer;
    this.windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windSrc.start();
    // Stall horn oscillator, gated by update().
    this.horn = ctx.createOscillator();
    this.horn.type = "triangle";
    this.horn.frequency.value = 1180;
    this.hornGain = ctx.createGain();
    this.hornGain.gain.value = 0;
    this.horn.connect(this.hornGain);
    this.hornGain.connect(this.master);
    this.horn.start();
  }

  update(plane, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 42 + plane.throttle * 96 + plane.speed * 0.12;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 1.5 + 3, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(300 + plane.throttle * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(
      this.muted || !flying ? 0 : 0.035 + plane.throttle * 0.075, t, 0.12);
    this.windGain.gain.setTargetAtTime(
      this.muted || !flying ? 0 : Math.min(0.14, plane.speed / 1400), t, 0.2);
    this.windFilter.frequency.setTargetAtTime(420 + plane.speed * 5.5, t, 0.2);
    this.hornGain.gain.setTargetAtTime(
      !this.muted && plane.stalled ? 0.05 : 0, t, 0.03);
  }

  blip(freq, dur = 0.16, type = "sine", gain = 0.16, when = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  gate(combo, bullseye) {
    const base = 523 * Math.pow(1.059, Math.min(combo, 12));
    this.blip(base, 0.22, "sine", 0.18);
    this.blip(base * 1.5, 0.3, "sine", 0.14, 0.07);
    if (bullseye) this.blip(base * 2, 0.42, "triangle", 0.16, 0.14);
  }

  thump(hard) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t0 = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hard ? 64 : 88, t0);
    osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.28);
    g.gain.setValueAtTime(hard ? 0.5 : 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + 0.4);
  }

  fanfare(grade) {
    const notes = grade === "S" ? [523, 659, 784, 1047, 1319] :
      grade === "A" ? [523, 659, 784, 1047] : [440, 554, 659];
    notes.forEach((n, i) => this.blip(n, 0.4, "triangle", 0.16, i * 0.13));
  }

  click() { this.blip(880, 0.06, "square", 0.05); }
}
