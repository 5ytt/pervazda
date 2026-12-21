// Ses motoru: tek AudioContext, efekt sesleri ve ortak yankı. Hiç dosya indirmez.
export class Sound {
  constructor() {
    this.ctx = null;
    this.sfxOn = true;
  }

  init() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.gain.value = this.sfxOn ? 1 : 0;
    this.sfx.connect(this.master);
    this.music = ctx.createGain();
    this.music.gain.value = 0;
    this.music.connect(this.master);
    // yankı
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(3.2, 2.4);
    this.reverbIn = ctx.createGain();
    this.reverbIn.connect(this.reverb).connect(this.music);
    this.noiseBuf = this.makeNoise(2);
    this.startAmbient();
    return ctx;
  }

  impulse(sec, decay) {
    const ctx = this.ctx, len = ctx.sampleRate * sec;
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  makeNoise(sec) {
    const ctx = this.ctx, len = ctx.sampleRate * sec;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  // akvaryum motorunun hafif uğultusu
  startAmbient() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const g = ctx.createGain();
    g.gain.value = 0;
    this.hum = g;
    src.connect(lp).connect(g).connect(this.sfx);
    src.start();
    this.initOutside();
  }

  // ---------- Dış ortam: pencere açılınca duyulur, radyodan ve efektlerden bağımsız ----------
  initOutside() {
    const ctx = this.ctx;
    this.amb = ctx.createGain();
    this.amb.gain.value = 1;
    this.amb.connect(this.master);
    this.ambPan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const out = this.ambPan ? (this.ambPan.pan.value = -0.35, this.ambPan.connect(this.amb), this.ambPan) : this.amb;
    this.ambOut = out;
    const loop = (buf) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
    const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const gain = () => { const g = ctx.createGain(); g.gain.value = 0; return g; };
    // yağmur: kapalı camın ardında boğuk, açıkken net
    this.rainLP = filt('lowpass', 700);
    this.rainGain = gain();
    loop(this.noiseBuf).connect(filt('bandpass', 1500, 0.35)).connect(filt('highpass', 400)).connect(this.rainLP).connect(this.rainGain).connect(out);
    // rüzgâr
    this.windBP = filt('bandpass', 380, 0.8);
    this.windGain = gain();
    loop(this.noiseBuf).connect(this.windBP).connect(this.windGain).connect(out);
    // uzak şehir uğultusu (kahverengi gürültü)
    const len = ctx.sampleRate * 4, bb = ctx.createBuffer(1, len, ctx.sampleRate), d = bb.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    this.cityGain = gain();
    loop(bb).connect(filt('lowpass', 260)).connect(this.cityGain).connect(out);
    this._birdT = 1;
    this._crickT = 1;
    this._wt = 0;
    this._open = 0;
  }

  outsideTick(dt, o) {
    if (!this.ctx || !this.amb) return;
    const t = this.ctx.currentTime, open = o.open ? 1 : 0, tc = 1.2;
    this._open = open;
    const set = (p, v) => p.setTargetAtTime(v, t, tc);
    set(this.rainGain.gain, o.rain * (open ? 0.12 : 0.025));
    set(this.rainLP.frequency, open ? 7000 : 650);
    this._wt += dt;
    const gust = 0.6 + 0.4 * Math.sin(this._wt * 0.37) * Math.sin(this._wt * 0.11 + 1);
    const windLvl = open ? (0.012 + o.snow * 0.05 + o.storm * 0.07 + o.cloud * 0.012 + o.rain * 0.015) * gust : 0;
    set(this.windGain.gain, windLvl);
    this.windBP.frequency.setTargetAtTime(300 + 180 * gust, t, 0.5);
    set(this.cityGain.gain, open ? 0.05 * (1 - o.night * 0.65) * (1 - o.snow * 0.5) : 0);
    if (!open) return;
    // kuşlar: gündüz, yağmursuz
    if (o.night < 0.4 && o.rain < 0.2 && o.storm < 0.5) {
      this._birdT -= dt * (o.winter ? 0.35 : 1) * (1 - o.night);
      if (this._birdT <= 0) { this._birdT = 1 + Math.random() * 3.5; this.bird(o.winter); }
    }
    // cırcır böcekleri: gece, kış değil, yağmursuz
    if (o.night > 0.6 && !o.winter && o.rain < 0.2) {
      this._crickT -= dt;
      if (this._crickT <= 0) { this._crickT = 0.7 + Math.random() * 0.9; this.cricket(); }
    }
  }

  bird(winter) {
    this.touch();
    const ctx = this.ctx, t0 = ctx.currentTime + 0.02;
    const kind = Math.random();
    const base = winter ? 3800 + Math.random() * 800 : 2400 + Math.random() * 2600;
    const n = kind < 0.4 ? 2 + ((Math.random() * 3) | 0) : 4 + ((Math.random() * 5) | 0);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = -0.8 + Math.random() * 0.9; pan.connect(this.amb); }
    const dest = pan || this.ambOut;
    const vol = 0.018 + Math.random() * 0.02;
    for (let i = 0; i < n; i++) {
      const t = t0 + i * (kind < 0.4 ? 0.16 : 0.085) + Math.random() * 0.02;
      const dur = kind < 0.4 ? 0.12 : 0.055;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      const f = base * (1 + (i % 2 ? 0.12 : 0) + (Math.random() - 0.5) * 0.05);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (kind < 0.4 ? 0.7 : 1.3), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
  }

  cricket() {
    this.touch();
    const ctx = this.ctx, t0 = ctx.currentTime + 0.02;
    const f = 4200 + Math.random() * 700, vol = 0.006 + Math.random() * 0.006;
    for (let i = 0; i < 3 + ((Math.random() * 2) | 0); i++) {
      const t = t0 + i * 0.055;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      o.connect(g).connect(this.ambOut);
      o.start(t);
      o.stop(t + 0.05);
    }
  }

  thunder() {
    if (!this.ctx) return;
    this.touch();
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(this._open ? 320 : 160, t);
    lp.frequency.exponentialRampToValueAtTime(60, t + 3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(this._open ? 0.55 : 0.2, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
    src.connect(lp).connect(g).connect(this.ambOut || this.sfx);
    src.start(t);
    src.stop(t + 3.6);
  }

  creak() {
    if (!this.ctx) return;
    this.touch();
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(140, t);
    o.frequency.linearRampToValueAtTime(95, t + 0.35);
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 4;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(f).connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + 0.45);
  }

  resume() { this.touch(); }
  // her ses çalmadan önce çağrılır: motor uyuyorsa uyandırır
  touch() {
    this.used = performance.now();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  // ses gerekmiyorsa birkaç saniye sonra motoru uyut
  idle(need) {
    if (!this.ctx) return;
    if (need) { if (this.ctx.state === 'suspended') this.touch(); return; }
    if (this.ctx.state === 'running' && performance.now() - (this.used || 0) > 6000) this.ctx.suspend().catch(() => {});
  }
  // akvaryum motorunun uğultusu yalnızca akvaryuma yaklaşınca duyulsun
  setHum(on) {
    if (this.hum && this._hum !== on) { this._hum = on; this.hum.gain.setTargetAtTime(on ? 0.18 : 0, this.ctx.currentTime, 0.6); }
  }
  setSfx(on) {
    this.sfxOn = on;
    if (this.ctx) this.sfx.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.2);
  }

  env(node, peak, a, d, t0) {
    const t = t0 ?? this.ctx.currentTime;
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  tone(type, f0, f1, dur, peak, dest = this.sfx) {
    if (!this.ctx) return;
    this.touch();
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
    o.connect(g).connect(dest);
    this.env(g, peak, 0.005, dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  blip(vol = 1, base = 320) { this.tone('sine', base, base * 2.8, 0.1, 0.05 * vol); }
  plop() { this.tone('sine', 520, 140, 0.16, 0.06); }
  bubbles() { for (let i = 0; i < 10; i++) setTimeout(() => this.blip(0.5 + Math.random() * 0.5, 180 + Math.random() * 380), i * 70 + Math.random() * 60); }
  squeak() { this.tone('triangle', 1400 + Math.random() * 500, 1900, 0.08, 0.015); }
  click() { this.tone('square', 1800, 900, 0.03, 0.02); }

  chime(vol = 1, note) {
    if (!this.ctx) return;
    this.touch();
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const f = note || scale[(Math.random() * scale.length) | 0];
    const t = this.ctx.currentTime;
    for (const [m, v] of [[1, 1], [2, 0.25], [3.01, 0.08]]) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.value = f * m;
      o.connect(g).connect(this.sfx);
      this.env(g, 0.045 * vol * v, 0.008, 1.3, t);
      o.start(t);
      o.stop(t + 1.5);
    }
  }

  upgrade() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => setTimeout(() => this.chime(1.2, n), i * 160)); }

  purr() {
    if (!this.ctx) return;
    this.touch();
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 220;
    const g = this.ctx.createGain();
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
    lfo.frequency.value = 24;
    lg.gain.value = 0.25;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.8);
    lfo.connect(lg).connect(g.gain);
    src.connect(lp).connect(g).connect(this.sfx);
    src.start(t);
    lfo.start(t);
    src.stop(t + 1.9);
    lfo.stop(t + 1.9);
  }

  page() {
    if (!this.ctx) return;
    this.touch();
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3000;
    const g = this.ctx.createGain();
    this.env(g, 0.05, 0.02, 0.18, t);
    src.connect(bp).connect(g).connect(this.sfx);
    src.start(t, Math.random());
    src.stop(t + 0.25);
  }
}
