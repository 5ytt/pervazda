// Ortam sesi mikseri: hepsi WebAudio ile anlık üretilir, internet gerekmez.
export const AMBIENCES = [
  { id: 'rain', name: 'Yağmur', ico: '🌧' },
  { id: 'fire', name: 'Şömine', ico: '🔥' },
  { id: 'waves', name: 'Dalgalar', ico: '🌊' },
  { id: 'wind', name: 'Rüzgâr', ico: '🍃' },
  { id: 'forest', name: 'Orman', ico: '🐦' },
  { id: 'cafe', name: 'Kafe', ico: '☕' },
  { id: 'brown', name: 'Derin gürültü', ico: '〰' },
  { id: 'clock', name: 'Tik tak', ico: '🕰' },
  { id: 'stream', name: 'Dere', ico: '💧' },
  { id: 'night', name: 'Cırcır böceği', ico: '🦗' },
  { id: 'keys', name: 'Klavye', ico: '⌨' },
  { id: 'purr', name: 'Kedi mırlaması', ico: '🐈' },
];

export class Ambience {
  constructor(sound) {
    this.snd = sound;
    this.layers = {};
    this.levels = {};
    this.timer = null;
  }
  get ctx() { return this.snd.ctx; }

  ensure() {
    if (!this.snd.init()) return false;
    if (!this.bus) {
      const ctx = this.ctx;
      this.bus = ctx.createGain();
      this.bus.gain.value = 1;
      this.bus.connect(this.snd.master);
      this.brownBuf = this.makeBrown(4);
      this.pinkBuf = this.makePink(4);
    }
    return true;
  }

  makeBrown(sec) {
    const ctx = this.ctx, len = ctx.sampleRate * sec, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    return b;
  }
  makePink(sec) {
    const ctx = this.ctx, len = ctx.sampleRate * sec, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return b;
  }

  loop(buf, type, f, q, gain, out) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const fl = ctx.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(fl).connect(g).connect(out);
    src.start(0, Math.random() * 3);
    return { src, fl, g };
  }

  build(id) {
    const ctx = this.ctx, out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.bus);
    const L = { out, nodes: [], tick: null };
    const add = (n) => (L.nodes.push(n), n);
    if (id === 'rain') {
      add(this.loop(this.pinkBuf, 'lowpass', 2600, 0.4, 0.55, out));
      add(this.loop(this.snd.noiseBuf, 'bandpass', 6500, 0.7, 0.05, out));
      L.tick = (t) => { if (Math.random() < 0.6) this.ping(out, t, 2500 + Math.random() * 4000, 0.02 + Math.random() * 0.03, 0.03, 5); };
    } else if (id === 'fire') {
      add(this.loop(this.brownBuf, 'lowpass', 500, 0.5, 0.5, out));
      L.tick = (t) => {
        if (Math.random() < 0.55) this.ping(out, t + Math.random() * 0.1, 1500 + Math.random() * 3500, 0.05 + Math.random() * 0.12, 0.012, 1.2);
        if (Math.random() < 0.05) this.ping(out, t, 800 + Math.random() * 800, 0.25, 0.04, 0.8);
      };
    } else if (id === 'waves') {
      const w = add(this.loop(this.pinkBuf, 'lowpass', 900, 0.5, 0, out));
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.09;
      lg.gain.value = 0.45;
      lfo.connect(lg).connect(w.g.gain);
      w.g.gain.value = 0.5;
      lfo.start();
      const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain();
      lfo2.frequency.value = 0.09;
      lg2.gain.value = 600;
      lfo2.connect(lg2).connect(w.fl.frequency);
      lfo2.start();
      L.nodes.push({ src: lfo }, { src: lfo2 });
    } else if (id === 'wind') {
      const w = add(this.loop(this.pinkBuf, 'bandpass', 500, 1.2, 0.8, out));
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.05;
      lg.gain.value = 300;
      lfo.connect(lg).connect(w.fl.frequency);
      lfo.start();
      L.nodes.push({ src: lfo });
    } else if (id === 'forest') {
      add(this.loop(this.pinkBuf, 'highpass', 2500, 0.3, 0.06, out));
      L.tick = (t) => { if (Math.random() < 0.035) this.bird(out, t); };
    } else if (id === 'cafe') {
      add(this.loop(this.brownBuf, 'bandpass', 420, 0.8, 0.5, out));
      add(this.loop(this.pinkBuf, 'bandpass', 1100, 1.5, 0.18, out));
      L.tick = (t) => {
        if (Math.random() < 0.025) for (let i = 0; i < 2; i++) this.ping(out, t + i * 0.09, 3800 + Math.random() * 1800, 0.035, 0.25, 30); // fincan şıngırtısı
        if (Math.random() < 0.012) this.ping(out, t, 2200, 0.05, 0.08, 2);
      };
    } else if (id === 'brown') {
      add(this.loop(this.brownBuf, 'lowpass', 800, 0.3, 0.7, out));
    } else if (id === 'stream') {
      const w = add(this.loop(this.pinkBuf, 'bandpass', 1800, 0.6, 0.5, out));
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.7; lg.gain.value = 500;
      lfo.connect(lg).connect(w.fl.frequency); lfo.start();
      L.nodes.push({ src: lfo });
      L.tick = (t) => { if (Math.random() < 0.5) this.ping(out, t + Math.random() * 0.08, 700 + Math.random() * 1600, 0.03 + Math.random() * 0.04, 0.05, 9); };
    } else if (id === 'night') {
      add(this.loop(this.brownBuf, 'lowpass', 300, 0.3, 0.15, out));
      L.tick = (t) => {
        if (Math.random() < 0.09) {
          const f = 4300 + Math.random() * 600, n = 3 + ((Math.random() * 4) | 0);
          for (let i = 0; i < n; i++) {
            const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.055;
            o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.02, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.04);
            o.connect(g).connect(out); o.start(s); o.stop(s + 0.05);
          }
        }
      };
    } else if (id === 'keys') {
      L.tick = (t) => {
        // yazma ritmi: kelime grupları, arada duraklama
        if (!L.burst && Math.random() < 0.08) L.burst = 3 + ((Math.random() * 9) | 0);
        if (L.burst) {
          L.burst--;
          this.ping(out, t + Math.random() * 0.03, 1800 + Math.random() * 1600, 0.05 + Math.random() * 0.05, 0.025, 4);
          if (Math.random() < 0.08) this.ping(out, t + 0.04, 900, 0.07, 0.05, 3); // boşluk tuşu
        }
      };
    } else if (id === 'purr') {
      const w = add(this.loop(this.brownBuf, 'lowpass', 260, 0.8, 0, out));
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 26; lg.gain.value = 0.5;
      lfo.connect(lg).connect(w.g.gain); lfo.start();
      const br = ctx.createOscillator(), bg = ctx.createGain();
      br.frequency.value = 0.28; bg.gain.value = 0.35;
      br.connect(bg).connect(w.g.gain); br.start();
      w.g.gain.value = 0.6;
      L.nodes.push({ src: lfo }, { src: br });
    } else if (id === 'clock') {
      let k = 0;
      L.tick = (t) => {
        const now = ctx.currentTime;
        if (!L.next || L.next < now) L.next = now + 0.1;
        while (L.next < now + 0.2) { this.ping(out, L.next, k++ % 2 ? 2600 : 3200, 0.05, 0.02, 8); L.next += 1; }
      };
    }
    return L;
  }

  ping(out, t, f, peak, dec, q) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.snd.noiseBuf;
    const fl = ctx.createBiquadFilter();
    fl.type = 'bandpass';
    fl.frequency.value = f;
    fl.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    src.connect(fl).connect(g).connect(out);
    src.start(t, Math.random());
    src.stop(t + dec + 0.05);
  }

  bird(out, t) {
    const ctx = this.ctx, n = 2 + ((Math.random() * 4) | 0), base = 2600 + Math.random() * 1800;
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * (0.11 + Math.random() * 0.05);
      o.frequency.setValueAtTime(base * (1 + Math.random() * 0.2), s);
      o.frequency.exponentialRampToValueAtTime(base * (0.7 + Math.random() * 0.6), s + 0.08);
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.025, s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.09);
      o.connect(g).connect(out);
      o.start(s);
      o.stop(s + 0.1);
    }
  }

  set(id, v) {
    this.levels[id] = v;
    if (!this.ensure()) return;
    let L = this.layers[id];
    if (v > 0.001 && !L) L = this.layers[id] = this.build(id);
    if (!L) return;
    L.out.gain.setTargetAtTime(Math.pow(v, 1.5) * 0.9, this.ctx.currentTime, 0.4);
    if (v <= 0.001) {
      const dead = L;
      delete this.layers[id];
      setTimeout(() => { for (const n of dead.nodes) try { n.src.stop(); } catch (e) {} dead.out.disconnect(); }, 1600);
    }
    if (!this.timer && Object.keys(this.layers).length) this.timer = setInterval(() => this.tick(), 90);
    if (this.timer && !Object.keys(this.layers).length) { clearInterval(this.timer); this.timer = null; }
  }

  tick() {
    const t = this.ctx.currentTime + 0.05;
    for (const L of Object.values(this.layers)) if (L.tick) L.tick(t);
  }

  apply(levels) { for (const [k, v] of Object.entries(levels || {})) if (v > 0) this.set(k, v); }
  active() { return Object.keys(this.layers); }
}
