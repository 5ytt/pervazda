// Pil dostu çalışma: karanlık saat ekranı, kilit ekranı bildirimi ve medya bilgisi.
// Karanlık ekranda oda çizimi tamamen durur; yalnızca birkaç yazı saniyede bir güncellenir.
const $ = (id) => document.getElementById(id);
const mmss = (sec) => { sec = Math.max(0, Math.ceil(sec)); return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; };
const hhmm = (ms) => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

export class Power {
  constructor({ focus, game, ui, snd, onResume }) {
    this.focus = focus; this.game = game; this.ui = ui; this.snd = snd; this.onResume = onResume;
    this.on = false;
    this.sig = '';
    this.ctrlT = 0;
    this.lastNote = 0;
    setInterval(() => this.tick(), 1000);
    // ekran kilitlenince bildirimi hemen tazele; geri dönünce sayacı hemen yakala
    document.addEventListener('visibilitychange', () => { this.sig = ''; this.tick(); });
    window.addEventListener('focus', () => this.tick());
    // karanlık ekran düğmeleri
    $('lowpower').addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      this.showCtrl();
    });
    $('lpwPlay').onclick = () => { this.focus.toggle(); this.snd.click(); this.render(); this.showCtrl(); };
    $('lpwSkip').onclick = () => { this.focus.skip(); this.render(); this.showCtrl(); };
    $('lpwExit').onclick = () => this.exit();
    window.addEventListener('keydown', (e) => { if (this.on && e.key === 'Escape') this.exit(); });
    // bildirimdeki düğmeler (service worker'dan gelir)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (e) => {
        const d = e.data || {};
        if (d.type === 'focus-toggle') { this.focus.toggle(); this.render(); }
        if (d.type === 'focus-skip') { this.focus.skip(); this.render(); }
      });
    }
  }

  get s() { return this.game.s; }
  get prefs() { return this.s.power || (this.s.power = { notify: false, auto: true }); }

  // ---------- Karanlık saat ekranı ----------
  enter() {
    if (this.on) return;
    this.on = true;
    document.body.classList.add('lowpower');
    this.render();
    this.showCtrl(2500);
    this.ui.toast('Pil tasarrufu: ekran karardı, sayaç sürüyor. Dokun: kontroller', 3000);
  }
  exit() {
    if (!this.on) return;
    this.on = false;
    document.body.classList.remove('lowpower');
    this.onResume && this.onResume();
  }
  showCtrl(ms = 4000) {
    $('lowpower').classList.add('show');
    clearTimeout(this.ctrlT);
    this.ctrlT = setTimeout(() => $('lowpower').classList.remove('show'), ms);
  }
  render() {
    if (!this.on) return;
    const i = this.focus.info(), f = this.focus.st, d = new Date();
    $('lpwLeft').textContent = mmss(i.left);
    $('lpwPhase').textContent = (i.phase === 'work' ? 'odak' : i.phase === 'long' ? 'uzun mola' : 'mola') + (i.running ? ` · ${hhmm(Date.now() + i.left * 1000)}'e kadar` : i.left < i.total - 0.5 ? ' · durdu' : ' · hazır');
    $('lpwTask').textContent = i.phase === 'work' ? (f.task || '') : 'Gözlerini dinlendir, uzağa bak.';
    $('lpwBar').style.width = (100 * (1 - i.left / i.total)).toFixed(1) + '%';
    $('lpwClock').textContent = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    $('lpwPlay').textContent = i.running ? '❚❚ Duraklat' : '▶ Başlat';
    $('lowpower').classList.toggle('brk', i.phase !== 'work');
    // ekran yanığına karşı yazılar dakikada bir hafifçe yer değiştirir
    const m = d.getMinutes();
    if (this._m !== m) {
      this._m = m;
      $('lpwWrap').style.transform = `translate(${Math.round(Math.sin(m * 1.7) * 24)}px, ${Math.round(Math.cos(m * 1.3) * 30)}px)`;
    }
  }

  // ---------- Kilit ekranı bildirimi ----------
  canNotify() { return 'Notification' in window && Notification.permission === 'granted' && this.prefs.notify; }
  async enableNotify(want) {
    const p = this.prefs;
    if (!want) { p.notify = false; this.game.save(); this.clearNote(); return false; }
    if (!('Notification' in window)) { this.ui.toast('Bu tarayıcı bildirim desteklemiyor. iPhone\'da önce "Ana Ekrana Ekle" ile kur.', 4500); return false; }
    let perm = Notification.permission;
    if (perm === 'default') perm = await Notification.requestPermission();
    p.notify = perm === 'granted';
    this.game.save();
    if (!p.notify) this.ui.toast('Bildirim izni verilmedi. Tarayıcı ayarlarından açabilirsin.', 4000);
    else { this.sig = ''; this.tick(); }
    return p.notify;
  }
  async note(title, body, opts = {}) {
    if (!this.canNotify()) return;
    const o = { body, tag: opts.tag || 'sakin-focus', icon: 'icon.svg', badge: 'icon.svg', silent: !opts.loud, renotify: !!opts.loud, requireInteraction: false, data: { kind: 'focus' }, ...opts.extra };
    if (opts.vibrate) o.vibrate = [200, 120, 200];
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) await reg.showNotification(title, { ...o, actions: opts.actions || [] });
      else new Notification(title, o);
    } catch (e) {}
  }
  async clearNote() {
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) (await reg.getNotifications({ tag: 'sakin-focus' })).forEach((n) => n.close());
    } catch (e) {}
  }
  async closeDone() {
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) (await reg.getNotifications({ tag: 'sakin-done' })).forEach((n) => n.close());
    } catch (e) {}
  }
  // tur bittiğinde: sayfa arka plandaysa ya da ekran karartılmışsa haber ver
  completed(msg, phase) {
    if (navigator.vibrate) try { navigator.vibrate([180, 100, 180]); } catch (e) {}
    if (document.hidden || this.on) this.note(phase === 'work' ? '☕ Mola zamanı' : '⏱ Mola bitti', msg, { loud: true, vibrate: true, tag: 'sakin-done' });
    this.sig = '';
    this.render();
  }

  // ---------- Her saniye ----------
  tick() {
    this.focus.tick();
    this.render();
    const i = this.focus.info(), f = this.focus.st;
    const active = i.running || i.left < i.total - 0.5;
    // durum değişince ya da dakikada bir bildirimi tazele
    const sig = `${i.running}|${i.phase}|${f.endAt}|${Math.ceil(i.left / 60)}`;
    if (sig !== this.sig) {
      this.sig = sig;
      const name = i.phase === 'work' ? 'Odak' : i.phase === 'long' ? 'Uzun mola' : 'Mola';
      if (!active) this.clearNote();
      else if (i.running) { this.closeDone(); this.note(`⏱ ${name} · ${Math.ceil(i.left / 60)} dk kaldı`, `${hhmm(Date.now() + i.left * 1000)}'de bitiyor${f.task && i.phase === 'work' ? ' · ' + f.task : ''}`, { actions: [{ action: 'toggle', title: '❚❚ Duraklat' }, { action: 'skip', title: '⏭ Atla' }] }); }
      else this.note(`❚❚ ${name} duraklatıldı`, `${mmss(i.left)} kaldı · devam etmek için dokun`, { actions: [{ action: 'toggle', title: '▶ Devam' }] });
      this.media();
    }
    // izleme modunda uzun süre dokunulmazsa ekranı karart
    if (!this.on && this.prefs.auto && document.body.classList.contains('watch') && this.idleSince && performance.now() - this.idleSince > 3 * 60000) this.enter();
  }
  poke() { this.idleSince = performance.now(); }

  // kilit ekranındaki müzik kartına kalan süreyi yaz (radyo çalarken görünür)
  media() {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.metadata) return;
    const i = this.focus.info();
    const line = i.running ? `⏱ ${i.phase === 'work' ? 'Odak' : 'Mola'} · ${Math.ceil(i.left / 60)} dk kaldı` : null;
    try {
      const m = navigator.mediaSession.metadata;
      if (!this._artist || !m.artist.startsWith('⏱')) this._artist = m.artist;
      m.artist = line || this._artist;
    } catch (e) {}
  }
}
