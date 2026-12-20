// Laptoptaki "Odak" uygulaması: çalışma teknikleri ve zamanlayıcı.
// Süre gerçek saate göre tutulur; sayfa kapansa da kaldığı yerden devam eder.

export const TECHS = {
  pomo: {
    name: 'Pomodoro', work: 25, brk: 5, long: 15, every: 4,
    desc: '25 dakika tek bir işe odaklan, 5 dakika mola ver. Dört turda bir 15 dakikalık uzun mola. Başlamakta zorlandığın günler için birebir.',
  },
  d52: {
    name: '52 / 17', work: 52, brk: 17,
    desc: '52 dakika derin çalışma, ardından 17 dakika ekrandan tamamen uzak bir mola. Uzun ve yoğun işler için dengeli bir ritim.',
  },
  ultra: {
    name: 'Ultradyan', work: 90, brk: 20,
    desc: 'Vücudun doğal 90 dakikalık enerji döngüsüne göre: 90 dakika kesintisiz odak, 20 dakika gerçek dinlenme. Yaratıcı işler için.',
  },
  mini: {
    name: 'Mini Odak', work: 10, brk: 2,
    desc: 'Gözünü korkutan bir iş mi var? Sadece 10 dakika başla. Çoğu zaman başlamak işin yarısıdır.',
  },
};

export const TIPS = [
  'Telefonunu başka bir odaya bırak. Görmediğin bildirim seni bölmez.',
  '20-20-20: Her 20 dakikada bir, 20 saniye boyunca 6 metre uzağa bak.',
  'Molada ekrana bakma. Pencereden dışarı bak ya da balıklarını izle.',
  'Başlamadan önce tek bir cümleyle hedefini yaz. Netlik odağı kolaylaştırır.',
  'Su iç. Hafif susuzluk bile dikkati düşürür.',
  'Molada kalk, gerin, birkaç adım yürü. Beden dinlenince zihin de dinlenir.',
  'Aklına gelen başka işleri bir kenara not et, sonra dön.',
  'Büyük işi küçük parçalara böl. Her tur bir parça.',
];

export class Focus {
  constructor(game, onEvent) {
    this.game = game;
    this.onEvent = onEvent;
  }

  get st() {
    const s = this.game.s;
    if (!s.focus) s.focus = { tech: 'pomo', phase: 'work', running: false, endAt: 0, left: 25 * 60, cycles: 0, task: '', auto: false, day: '', todayMin: 0, total: 0 };
    const f = s.focus, day = this.game.today();
    if (f.day !== day) { f.day = day; f.todayMin = 0; }
    return f;
  }
  get tech() { return TECHS[this.st.tech] || TECHS.pomo; }
  dur(phase) {
    const t = this.tech;
    return (phase === 'work' ? t.work : phase === 'long' ? t.long : t.brk) * 60;
  }
  remaining() {
    const f = this.st;
    return f.running ? Math.max(0, (f.endAt - Date.now()) / 1000) : f.left;
  }
  info() {
    const f = this.st;
    return { left: this.remaining(), total: this.dur(f.phase), phase: f.phase, running: f.running };
  }

  start() {
    const f = this.st;
    if (f.running) return;
    f.running = true;
    f.endAt = Date.now() + f.left * 1000;
    this.game.save();
  }
  pause() {
    const f = this.st;
    if (!f.running) return;
    f.left = this.remaining();
    f.running = false;
    this.game.save();
  }
  toggle() { this.st.running ? this.pause() : this.start(); }
  reset() {
    const f = this.st;
    f.running = false;
    f.left = this.dur(f.phase);
    this.game.save();
  }
  skip() { this.complete(true); }
  setTech(k) {
    const f = this.st;
    f.tech = k;
    f.phase = 'work';
    f.running = false;
    f.cycles = 0;
    f.left = this.dur('work');
    this.game.save();
  }

  tick() {
    const f = this.st;
    if (f.running && Date.now() >= f.endAt) this.complete(false);
  }

  complete(skipped) {
    const f = this.st, t = this.tech, g = this.game;
    let msg;
    if (f.phase === 'work') {
      if (!skipped) {
        f.cycles++;
        f.todayMin += t.work;
        f.total += t.work;
        const lg = g.s.focusLog || (g.s.focusLog = {});
        lg[g.today()] = (lg[g.today()] || 0) + t.work;
        const reward = Math.min(20, Math.round(t.work / 5));
        g.s.pearls += reward;
        g.s.totals.pearls += reward;
        g.tally('focusMin', t.work);
        if (f.cycles % 4 === 0) g.journal(`Çalışma masasında ${f.cycles}. odak turu tamamlandı.`);
        const fishN = g.focusBoost ? g.focusBoost() : 0;
        msg = `Odak turu bitti, eline sağlık! +${reward} inci.${fishN ? ' Balıkların da sevindi, su tazelendi 🐠' : ''} Şimdi mola zamanı.`;
      } else msg = 'Odak turunu atladın. Mola zamanı.';
      f.phase = t.long && f.cycles > 0 && f.cycles % t.every === 0 ? 'long' : 'break';
    } else {
      f.phase = 'work';
      msg = 'Mola bitti. Hazırsan yeni bir tur başlat.';
    }
    f.left = this.dur(f.phase);
    f.running = !!f.auto && !skipped;
    if (f.running) f.endAt = Date.now() + f.left * 1000;
    g.save();
    this.onEvent(msg, skipped);
  }
}

export const fmt = (sec) => {
  sec = Math.ceil(sec);
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
