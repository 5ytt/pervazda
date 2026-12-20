// Radyo: gerçek zamanlı üretilen müzik kanalları (WebAudio, dosya yok).
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export const CHANNELS = [
  { name: 'Lo-fi Dalga', freq: '88.4', desc: 'Yumuşak piyano, tok davul, plak cızırtısı.' },
  { name: 'Okyanus Ambient', freq: '94.2', desc: 'Geniş ve yavaş tınılar, uzak çanlar.' },
  { name: 'Akustik Sabah', freq: '101.7', desc: 'Parlak gitar arpejleri, hafif ritim.' },
  { name: 'Yağmurlu Pencere', freq: '107.3', desc: 'Camda yağmur, seyrek piyano.' },
  { name: 'Gece Cazı', freq: '90.6', desc: 'Fırça davul, yürüyen bas, yedili akorlar.' },
  { name: 'Müzik Kutusu', freq: '92.8', desc: 'Tıngırdayan küçük çanlar, yumuşak bir halı.' },
  { name: 'Yavaş Piyano', freq: '96.5', desc: 'Tek başına bir piyano, ağır ve sıcak.' },
  { name: 'Bossa Kafe', freq: '99.1', desc: 'Naylon tel gitar, hafif bossa ritmi.' },
  { name: 'Gece Synth', freq: '104.4', desc: 'Retro synth arpejleri, uzun yankılar.' },
];

// İnternet radyoları: https yayınlar, denenip çalıştığı görülenler.
export const NET_STATIONS = [
  { name: 'Lo-fi (laut.fm)', tag: 'lofi · çalışma', url: 'https://stream.laut.fm/lofi' },
  { name: 'I Love Chillhop', tag: 'chillhop · beats', url: 'https://ilm.stream27.radiohost.de/ilm_ilovechillhop_mp3-192' },
  { name: 'Smooth Chill', tag: 'chill · rahat', url: 'https://media-ssl.musicradio.com/ChillMP3' },
  { name: 'Radio Paradise Mellow', tag: 'yumuşak · karışık', url: 'https://stream.radioparadise.com/mellow-128' },
  { name: 'Radio Paradise', tag: 'eklektik · rock/pop', url: 'https://stream.radioparadise.com/mp3-128' },
  { name: 'Radio Paradise World', tag: 'dünya müziği', url: 'https://stream.radioparadise.com/world-etc-128' },
  { name: 'FIP', tag: 'Paris · eklektik', url: 'https://icecast.radiofrance.fr/fip-midfi.mp3' },
  { name: 'FIP Jazz', tag: 'caz', url: 'https://icecast.radiofrance.fr/fipjazz-midfi.mp3' },
  { name: 'FIP Groove', tag: 'soul · funk', url: 'https://icecast.radiofrance.fr/fipgroove-midfi.mp3' },
  { name: 'FIP Monde', tag: 'dünya', url: 'https://icecast.radiofrance.fr/fipworld-midfi.mp3' },
  { name: 'Radio Swiss Classic', tag: 'klasik · sözsüz', url: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128' },
  { name: 'Radio Swiss Jazz', tag: 'caz · sakin', url: 'https://stream.srg-ssr.ch/m/rsj/mp3_128' },
  { name: 'Radio Swiss Pop', tag: 'pop · hafif', url: 'https://stream.srg-ssr.ch/m/rsp/mp3_128' },
  { name: 'France Musique', tag: 'klasik', url: 'https://icecast.radiofrance.fr/francemusique-midfi.mp3' },
  { name: 'Smooth Jazz Lounge', tag: 'smooth caz', url: 'https://radio4.vip-radios.fm:18060/stream-128kmp3-SmoothJazzLounge' },
  { name: 'KEXP Seattle', tag: 'indie · alternatif', url: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3' },
  { name: 'Joy Türk', tag: 'Türkçe · slow', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_TURK_SC' },
];

export class Radio {
  constructor(sound) {
    this.snd = sound;
    this.on = false;
    this.ch = 0;
    this.vol = 0.55;
    this.step = 0;
    this.next = 0;
    this.timer = null;
    this.loops = [];
  }

  get ctx() { return this.snd.ctx; }

  start() {
    if (!this.snd.init()) return;
    if (this.timer) return;
    this.next = this.ctx.currentTime + 0.1;
    this.step = 0;
    this.timer = setInterval(() => this.schedule(), 25);
    this.startLoops();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.stopLoops();
  }

  setOn(on) {
    this.on = on;
    if (!this.snd.init()) return;
    this.applyVol();
    if (on) this.start(); else setTimeout(() => !this.on && this.stop(), 600);
  }

  setVolume(v) {
    this.vol = v;
    this.applyVol();
  }

  applyVol() {
    if (!this.ctx) return;
    const g = this.on ? Math.pow(this.vol, 1.6) * 0.95 : 0;
    this.snd.music.gain.setTargetAtTime(g, this.ctx.currentTime, 0.25);
  }

  setChannel(i) {
    if (i === this.ch && this.timer) return;
    this.ch = i;
    if (!this.ctx) return;
    this.static();
    this.stopLoops();
    this.step = 0;
    this.next = this.ctx.currentTime + 0.35;
    if (this.on) this.startLoops();
  }

  // kanal değişirken kısa radyo cızırtısı
  static() {
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.snd.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(800, t);
    bp.frequency.exponentialRampToValueAtTime(3000, t + 0.3);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    src.connect(bp).connect(g).connect(this.snd.music);
    src.start(t, Math.random());
    src.stop(t + 0.4);
  }

  // ---------- Sürekli katmanlar (plak cızırtısı, yağmur) ----------
  startLoops() {
    const ctx = this.ctx;
    const mk = (type, f, q, gain) => {
      const src = ctx.createBufferSource();
      src.buffer = this.snd.noiseBuf;
      src.loop = true;
      const fl = ctx.createBiquadFilter();
      fl.type = type;
      fl.frequency.value = f;
      fl.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.gain.setTargetAtTime(gain, ctx.currentTime, 0.8);
      src.connect(fl).connect(g).connect(this.snd.music);
      src.start();
      this.loops.push({ src, g });
    };
    if (this.ch === 0 || this.ch === 4) mk('highpass', 3500, 0.5, this.ch === 4 ? 0.004 : 0.006);
    if (this.ch === 3) {
      mk('lowpass', 1200, 0.3, 0.09);
      mk('bandpass', 5000, 0.8, 0.025);
    }
  }
  stopLoops() {
    if (!this.ctx) return;
    for (const l of this.loops) {
      l.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      l.src.stop(this.ctx.currentTime + 1);
    }
    this.loops = [];
  }

  // ---------- Zamanlayıcı ----------
  schedule() {
    const ctx = this.ctx;
    const bpm = [74, 60, 98, 62, 96, 84, 58, 132, 92][this.ch];
    const s16 = 60 / bpm / 4;
    while (this.next < ctx.currentTime + 0.15) {
      let t = this.next;
      if ((this.ch === 0 || this.ch === 4) && this.step % 2 === 1) t += s16 * (this.ch === 4 ? 0.36 : 0.28); // swing
      [this.lofi, this.ambient, this.acoustic, this.rain, this.jazz, this.musicbox, this.slowpiano, this.bossa, this.synth][this.ch].call(this, t, this.step, s16);
      this.next += s16;
      this.step++;
    }
  }

  // ---------- Kanallar ----------
  lofi(t, st, s16) {
    const bar = Math.floor(st / 16) % 4, b = st % 16;
    const chords = [[50, 53, 57, 60, 64], [43, 53, 59, 64, 69], [48, 52, 55, 59, 62], [45, 55, 60, 64, 67]];
    const roots = [38, 31, 36, 33];
    const ch = chords[bar];
    if (b === 0) ch.forEach((m, i) => this.rhodes(t + i * 0.012, m, s16 * 14, 0.5));
    if (b === 10 && Math.random() < 0.6) ch.slice(2).forEach((m) => this.rhodes(t, m + 12, s16 * 4, 0.22));
    if (b === 0 || b === 7 || (b === 10 && bar % 2)) this.bass(t, roots[bar], s16 * (b === 0 ? 6 : 3), 0.5);
    if (b === 0 || b === 9) this.kick(t, 0.55);
    if (b === 4 || b === 12) this.snare(t, 0.35);
    if (b % 2 === 0) this.hat(t, b % 4 === 0 ? 0.5 : 0.3);
    if (b % 4 === 2 && Math.random() < 0.35) {
      const pent = [72, 74, 76, 79, 81, 84];
      this.rhodes(t, pent[(Math.random() * pent.length) | 0], s16 * 3, 0.28, 0.25);
    }
  }

  ambient(t, st, s16) {
    const bar = Math.floor(st / 32) % 4, b = st % 32;
    const chords = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 61], [45, 52, 57, 61, 64]];
    if (b === 0) {
      this.pad(t, chords[bar], s16 * 32);
      this.sub(t, chords[bar][0] - 12, s16 * 32);
    }
    if (b % 4 === 0 && Math.random() < 0.3) {
      const pent = [74, 76, 78, 81, 83, 86, 88];
      this.bell(t, pent[(Math.random() * pent.length) | 0], 0.35);
    }
  }

  acoustic(t, st, s16) {
    const bar = Math.floor(st / 16) % 4, b = st % 16;
    const chords = [[43, 50, 55, 59, 62, 67], [38, 45, 50, 54, 57, 62], [40, 47, 52, 55, 59, 64], [36, 43, 48, 52, 55, 60]];
    const pattern = [0, 3, 2, 4, 1, 3, 2, 5];
    const ch = chords[bar];
    if (b % 2 === 0) {
      const idx = pattern[(b / 2) % 8];
      this.pluck(t, ch[idx], b === 0 ? 0.6 : 0.4);
      if (b === 0) this.pluck(t, ch[0], 0.55);
    }
    if (b === 0 || b === 8) this.kick(t, 0.3);
    if (b === 4 || b === 12) this.snare(t, 0.12);
    this.hat(t, b % 2 ? 0.18 : 0.3, 0.025);
    if (b === 8 && Math.random() < 0.4) {
      const mel = [74, 76, 79, 81, 83];
      this.whistle(t, mel[(Math.random() * mel.length) | 0], s16 * 6);
    }
  }

  rain(t, st, s16) {
    const bar = Math.floor(st / 16) % 4, b = st % 16;
    const chords = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [36, 43, 48, 52, 55], [43, 50, 55, 59, 62]];
    if (b === 0) chords[bar].forEach((m, i) => this.piano(t + i * 0.09, m, 0.32));
    if (b % 4 === 2 && Math.random() < 0.45) {
      const mel = [69, 71, 72, 74, 76, 79];
      this.piano(t, mel[(Math.random() * mel.length) | 0], 0.25);
    }
    // camdaki damlalar
    if (Math.random() < 0.5) this.drop(t + Math.random() * s16);
  }

  jazz(t, st, s16) {
    const bar = Math.floor(st / 16) % 4, b = st % 16;
    const chords = [[50, 53, 57, 60, 64], [43, 53, 55, 59, 62], [48, 52, 55, 59, 62], [45, 52, 55, 60, 63]];
    const walk = [[38, 41, 45, 48], [31, 35, 38, 41], [36, 40, 43, 45], [33, 36, 39, 37]];
    if (b % 4 === 0) this.bass(t, walk[bar][b / 4], s16 * 3.5, 0.55);
    if (b === 0 || (b === 6 && Math.random() < 0.6) || b === 10) chords[bar].slice(1).forEach((m, i) => this.rhodes(t + i * 0.01, m, s16 * (b === 0 ? 5 : 3), b === 0 ? 0.42 : 0.3, 0.3));
    // fırça: sürekli hafif sürtme
    if (b % 2 === 0) this.noise(t, 'bandpass', 3000, b % 4 === 0 ? 0.012 : 0.008, s16 * 1.6, 0.1, 0.6);
    if (b % 4 === 0) this.hat(t, 0.4, 0.06);
    if (b === 4 || b === 12) this.noise(t, 'bandpass', 2000, 0.03, 0.12, 0.2);
    if (b % 2 === 0 && Math.random() < 0.28) {
      const sc = [62, 65, 67, 69, 72, 74, 77];
      this.piano(t, sc[(Math.random() * sc.length) | 0] + 12, 0.18);
    }
  }

  musicbox(t, st, s16) {
    const bar = Math.floor(st / 16) % 8, b = st % 16;
    const mel = [[79, 0, 76, 0, 72, 0, 76, 0, 79, 0, 84, 0, 83, 0, 79, 0], [81, 0, 77, 0, 74, 0, 77, 0, 81, 0, 79, 0, 77, 0, 76, 0],
      [79, 0, 76, 0, 72, 0, 74, 0, 76, 0, 79, 0, 81, 0, 79, 0], [77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0]];
    const roots = [[48, 55], [53, 57], [48, 55], [43, 55]];
    const n = mel[bar % 4][b];
    if (n) this.bell(t, n, 0.55 + Math.random() * 0.15);
    if (b === 0) { this.bell(t, roots[bar % 4][0] + 12, 0.35); this.pad(t, roots[bar % 4].map((x) => x + 12), s16 * 16); }
    if (b === 8) this.bell(t, roots[bar % 4][1] + 12, 0.28);
  }

  slowpiano(t, st, s16) {
    const bar = Math.floor(st / 16) % 4, b = st % 16;
    const chords = [[40, 52, 55, 59, 64], [36, 48, 52, 55, 60], [43, 50, 55, 59, 62], [38, 50, 54, 57, 62]];
    const ch = chords[bar];
    if (b === 0) this.piano(t, ch[0], 0.45);
    if (b % 2 === 0) this.piano(t, ch[1 + ((b / 2) % 4)], 0.22 + (b === 0 ? 0.08 : 0));
    if ((b === 4 || b === 10) && Math.random() < 0.7) {
      const mel = [67, 69, 71, 72, 74, 76];
      this.piano(t, mel[(Math.random() * mel.length) | 0] + 0, 0.3);
    }
  }

  bossa(t, st, s16) {
    const bar = Math.floor(st / 16) % 4, b = st % 16;
    const chords = [[45, 55, 60, 64], [50, 57, 60, 65], [43, 53, 59, 64], [48, 55, 59, 64]];
    const ch = chords[bar];
    if (b === 0 || b === 6 || b === 10) this.bass(t, ch[0] - 12, s16 * 3, 0.42);
    if ([0, 3, 6, 10, 13].includes(b)) ch.slice(1).forEach((m, i) => this.pluck(t + i * 0.008, m, 0.3));
    if (b % 2 === 0) this.noise(t, 'highpass', 6000, 0.012, 0.05, 0.05); // shaker
    if ([0, 3, 6, 10, 12].includes(b)) this.noise(t, 'bandpass', 1200, 0.03, 0.04, 0.1, 3); // rim
    if (b === 8 && Math.random() < 0.5) {
      const mel = [72, 74, 76, 79, 81];
      this.whistle(t, mel[(Math.random() * mel.length) | 0], s16 * 5);
    }
  }

  synth(t, st, s16) {
    const bar = Math.floor(st / 16) % 4, b = st % 16;
    const chords = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62], [40, 47, 52, 55, 59]];
    const ch = chords[bar];
    if (b === 0) { this.pad(t, ch.slice(1), s16 * 16); this.sub(t, ch[0] - 12, s16 * 16); }
    if (b % 2 === 0) this.pluck(t, ch[[1, 2, 3, 4, 3, 2, 3, 4][(b / 2) % 8]] + 12, 0.22);
    if (b === 0 || b === 8) this.kick(t, 0.3);
    if (b === 4 || b === 12) this.noise(t, 'bandpass', 1500, 0.05, 0.25, 0.6);
  }

  // ---------- Enstrümanlar ----------
  out(node, wet = 0.25) {
    node.connect(this.snd.music);
    if (wet > 0) {
      const w = this.ctx.createGain();
      w.gain.value = wet;
      node.connect(w).connect(this.snd.reverbIn);
    }
  }

  rhodes(t, m, dur, vel, wet = 0.2) {
    const ctx = this.ctx, f = mtof(m);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
    o1.type = 'sine'; o1.frequency.value = f;
    o2.type = 'triangle'; o2.frequency.value = f; o2.detune.value = 5;
    mod.frequency.value = f * 2; mg.gain.setValueAtTime(f * 0.9, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.4);
    mod.connect(mg).connect(o1.frequency);
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    o1.connect(g); o2.connect(g2).connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06 * vel, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.02 * vel, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.8);
    g.connect(lp);
    this.out(lp, wet);
    for (const o of [o1, o2, mod]) { o.start(t); o.stop(t + dur + 1); }
  }

  piano(t, m, vel) {
    const ctx = this.ctx, f = mtof(m);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3000, t);
    lp.frequency.exponentialRampToValueAtTime(700, t + 2);
    const os = [['triangle', 1, 1], ['sine', 2, 0.3], ['sine', 3, 0.1]].map(([ty, mul, a]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = ty; o.frequency.value = f * mul; og.gain.value = a;
      o.connect(og).connect(g);
      return o;
    });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07 * vel, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
    g.connect(lp);
    this.out(lp, 0.5);
    for (const o of os) { o.start(t); o.stop(t + 3.6); }
  }

  pluck(t, m, vel) {
    const ctx = this.ctx, f = mtof(m);
    const o = ctx.createOscillator(), o2 = ctx.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = f;
    o2.type = 'triangle'; o2.frequency.value = f * 2;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(4200, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.35);
    const g = ctx.createGain(), g2 = ctx.createGain();
    g2.gain.value = 0.25;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(lp); o2.connect(g2).connect(lp);
    lp.connect(g);
    this.out(g, 0.22);
    o.start(t); o2.start(t);
    o.stop(t + 1.5); o2.stop(t + 1.5);
  }

  pad(t, notes, dur) {
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(1400, t + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(600, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.022, t + 2.5);
    g.gain.setValueAtTime(0.022, t + dur - 1);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 2.5);
    lp.connect(g);
    this.out(g, 0.7);
    for (const m of notes) for (const det of [-8, 8]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(m);
      o.detune.value = det;
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 2.6);
    }
  }

  sub(t, m, dur) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = mtof(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1);
    o.connect(g);
    this.out(g, 0);
    o.start(t);
    o.stop(t + dur + 1.1);
  }

  bell(t, m, vel) {
    const ctx = this.ctx, f = mtof(m);
    const g = ctx.createGain();
    for (const [mul, a] of [[1, 1], [2.76, 0.3], [5.4, 0.1]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.value = f * mul; og.gain.value = a;
      o.connect(og).connect(g);
      o.start(t); o.stop(t + 3);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    this.out(g, 0.8);
  }

  whistle(t, m, dur) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain();
    o.frequency.value = mtof(m);
    v.frequency.value = 5.5;
    vg.gain.value = 6;
    v.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.018, t + 0.15);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    this.out(g, 0.35);
    o.start(t); v.start(t);
    o.stop(t + dur + 0.1); v.stop(t + dur + 0.1);
  }

  bass(t, m, dur, vel) {
    const ctx = this.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = mtof(m);
    o2.type = 'triangle';
    o2.frequency.value = mtof(m);
    const g2 = ctx.createGain();
    g2.gain.value = 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.13 * vel, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); o2.connect(g2).connect(g);
    this.out(g, 0);
    o.start(t); o2.start(t);
    o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  kick(t, vel) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g);
    this.out(g, 0);
    o.start(t);
    o.stop(t + 0.35);
  }

  noise(t, type, f, peak, dec, wet = 0.1, q = 0.7) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.snd.noiseBuf;
    const fl = ctx.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    src.connect(fl).connect(g);
    this.out(g, wet);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dec + 0.05);
  }
  snare(t, vel) {
    this.noise(t, 'bandpass', 1700, 0.12 * vel, 0.18, 0.2);
    const lp = this.ctx.createBiquadFilter();
    this.noise(t, 'lowpass', 400, 0.06 * vel, 0.1, 0);
  }
  hat(t, vel, dec = 0.04) { this.noise(t, 'highpass', 7500, 0.035 * vel, dec, 0.05); }
  drop(t) { this.noise(t, 'bandpass', 2500 + Math.random() * 3000, 0.012 + Math.random() * 0.02, 0.05, 0.3, 4); }
}
