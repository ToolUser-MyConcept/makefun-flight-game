// Procedural WebAudio: engine hum tied to throttle, wind, ring chimes,
// mail-drop whistle, thunder. No audio files, nothing fetched.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch follows throttle.
    this.engGain = ctx.createGain(); this.engGain.gain.value = 0.0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.osc1 = ctx.createOscillator(); this.osc1.type = 'sawtooth'; this.osc1.frequency.value = 62;
    this.osc2 = ctx.createOscillator(); this.osc2.type = 'square'; this.osc2.frequency.value = 31;
    this.osc1.connect(lp); this.osc2.connect(lp); lp.connect(this.engGain);
    this.engGain.connect(this.master); this.osc1.start(); this.osc2.start();
    // Wind: filtered noise, level follows airspeed.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.0;
    src.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master); src.start();
  }
  engine(throttle, speed, on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = 52 + throttle * 58;
    this.osc1.frequency.setTargetAtTime(f, t, 0.08);
    this.osc2.frequency.setTargetAtTime(f / 2, t, 0.08);
    this.engGain.gain.setTargetAtTime(on && !this.muted ? 0.05 + throttle * 0.05 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(on && !this.muted ? Math.min(0.14, speed / 1600) : 0, t, 0.2);
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  chime(streak) { const base = 660 * Math.pow(1.059, Math.min(streak, 12)); this.tone(base, 0.35, 'sine', 0.18); this.tone(base * 1.5, 0.5, 'sine', 0.1); }
  miss() { this.tone(196, 0.3, 'triangle', 0.12, -60); }
  thud() { this.tone(70, 0.4, 'sine', 0.3, -35); }
  whistle() { this.tone(1400, 0.7, 'sine', 0.07, -900); }
  thunder() { this.tone(48, 1.6, 'sawtooth', 0.12, -20); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.5, 'triangle', 0.16), i * 130)); }
}
