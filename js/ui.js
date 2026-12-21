// DOM arayüzü: üst bilgi, mağaza, hedefler, radyo, kitap okuyucu, su testi, bakım çubuğu.
import { TANKS, SPECIES, DECOR, EQUIP, STYLES, ROOMITEMS, ROOM } from './data.js';
import { drawFishShape, drawJelly, drawSnail, drawShrimp } from './fish.js';
import { drawDecor } from './decor.js';
import { BOOKS } from './books.js';
import { CHANNELS, NET_STATIONS } from './music.js';
import { AMBIENCES } from './ambience.js';
import * as NR from './netradio.js';
import { CITIES, CITY_GROUPS, wxIcon, wxName } from './weather.js';
import { POSTIT_COLORS, DESK_STYLES, CHAIR_STYLES, WALL_COLORS, WALL_PATTERNS, FLOORS, SHELF_STYLES, SHELF_SHAPES, REWARDS, CAT_COATS, COLLARS } from './room.js';
import { fmt, clamp } from './util.js';
import { TEST } from './game.js';
import { TECHS, TIPS, fmt as ffmt } from './focus.js';
import * as SET from './settings.js';

const ICONS = {
  shop: '<svg viewBox="0 0 24 24"><path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2"/></svg>',
  goals: '<svg viewBox="0 0 24 24"><path d="M5 21V4"/><path d="M5 4h11l-2 3.5L16 11H5"/></svg>',
  care: '<svg viewBox="0 0 24 24"><path d="M14 4l6 6-9 9H5v-6z"/><path d="M12 6l6 6"/></svg>',
  room: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
  tank: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="1.5"/><path d="M3 10c3 1.5 6-1.5 9 0s6 1.5 9 0"/><path d="M9 15l2-1.5L9 12M11 13.5h4"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.1"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/><circle cx="12" cy="12" r="6.6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M4 14v6h6M20 10V4h-6M4 20l6-6M20 4l-6 6"/></svg>',
  feed: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="2"/><circle cx="15" cy="7" r="1.6"/><circle cx="12" cy="13" r="2"/><circle cx="7" cy="16" r="1.4"/><circle cx="16" cy="15" r="1.6"/></svg>',
  drain: '<svg viewBox="0 0 24 24"><path d="M6 3v9a6 6 0 0 0 12 0V3"/><path d="M6 10h12"/><path d="M12 16v5"/></svg>',
  refill: '<svg viewBox="0 0 24 24"><path d="M5 8h10l-1 12H6z"/><path d="M15 10c3 0 4 2 4 4"/><path d="M19 14v4"/></svg>',
  wipe: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="9" rx="3"/><path d="M4 12h16"/><path d="M8 4l1 3M12 3v4M16 4l-1 3"/></svg>',
  filter: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M7 8h10M7 13h10M10 17h4"/></svg>',
  med: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v4l-4 6v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6l-4-6V3"/><path d="M12 12v5M9.5 14.5h5"/></svg>',
  done: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
};

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class UI {
  constructor() {
    this.sheetMode = null;
    this.shopTab = 'fish';
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    document.querySelectorAll('[data-ico]').forEach((el) => (el.innerHTML = ICONS[el.dataset.ico]));
    $('btnZen').innerHTML = ICONS.eye + '<span>İzle</span>';
    $('btnSet').innerHTML = ICONS.gear + '<span>Ayarlar</span>';
    $('btnSet').onclick = () => this.openSheet('set');
    $('zenExit').innerHTML = ICONS.close;
    document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', () => this.closeSheet()));
  }

  bind(game, a) {
    this.game = game;
    this.a = a;
    $('btnShop').onclick = () => this.openSheet('shop');
    $('btnGoals').onclick = () => this.openSheet('goals');
    $('stageChip').onclick = () => this.openSheet('goals');
    $('btnCare').onclick = () => a.care(true);
    $('btnView').onclick = () => a.toggleView();
    $('dkFocus').onclick = () => this.openLaptop();
    $('dkToday').onclick = () => this.openToday();
    $('tdClose').onclick = () => this.closeToday();
    $('today').onclick = (e) => { if (e.target.id === 'today') this.closeToday(); };
    $('dkCal').onclick = () => this.openCalendar();
    $('dkRadio').onclick = () => this.openSheet('radio');
    $('dkNote').onclick = () => a.newNote();
    $('dkBoard').onclick = () => a.openBoard();
    $('dkEdit').onclick = () => this.openSheet('edit');
    $('dkTank').onclick = () => a.toggleView();
    $('dkGames').onclick = () => this.openGames();
    $('gmClose').onclick = () => this.games.close();
    $('games').addEventListener('click', (e) => { if (e.target.id === 'games') this.games.close(); });
    $('wxPill').onclick = () => this.openSheet('city');
    $('miniTimer').onclick = (e) => { if (e.target.id === 'mtPlay') { a.focus.toggle(); this.updateMini(); return; } a.watch(false); this.openLaptop(); };
    $('rotX').onclick = () => { $('rotateHint').classList.remove('show'); localStorage.setItem('sakinsular.rot', '1'); };
    if (!localStorage.getItem('sakinsular.rot')) $('rotateHint').classList.add('show');
    $('btnZen').onclick = () => a.zen(true);
    $('zenExit').onclick = (e) => { e.stopPropagation(); a.zen(false); };
    $('meters').onclick = () => this.openSheet('test');
    $('toolDone').onclick = () => a.care(false);
    document.querySelectorAll('#tools [data-tool]').forEach((b) => (b.onclick = () => a.tool(b.dataset.tool)));
    $('readerClose').onclick = () => this.closeBook();
    $('readerPrev').onclick = () => this.turn(-1);
    $('readerNext').onclick = () => this.turn(1);
    $('shelfBack').onclick = () => a.toggleView();
    $('lpClose').onclick = () => this.closeLaptop();
    $('calClose').onclick = () => this.closeCalendar();
    $('laptop').onclick = (e) => { if (e.target.id === 'laptop') this.closeLaptop(); };
    $('calendar').onclick = (e) => { if (e.target.id === 'calendar') this.closeCalendar(); };
    let sx = null, sy = 0;
    $('readerBook').addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    $('readerBook').addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) return this.turn(dx < 0 ? 1 : -1);
      // dokunma: sağ sayfa ileri, sol sayfa geri
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && $('reader').classList.contains('opened')) {
        if (e.target.closest('.rd-left')) this.turn(-1);
        else if (e.target.closest('.rd-paper, .rd-flip')) this.turn(1);
      }
    });
    // kitabın dışındaki boşluğa dokununca kapat
    $('reader').addEventListener('click', (e) => {
      if (!this.book) return;
      if (e.target.closest('.rd-book, .reader-nav, #readerClose')) return;
      this.closeBook();
    });
    addEventListener('keydown', (e) => {
      if (!this.book) return;
      if (e.key === 'ArrowRight') this.turn(1);
      else if (e.key === 'ArrowLeft') this.turn(-1);
      else if (e.key === 'Escape') this.closeBook();
    });
    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if ($('laptop').classList.contains('open')) this.closeLaptop();
      if ($('calendar').classList.contains('open')) this.closeCalendar();
      if ($('today').classList.contains('open')) this.closeToday();
      if ($('noteEd').classList.contains('open')) this.closeNote();
      if ($('board').classList.contains('open')) this.closeBoard();
    });
  }

  setView(view) {
    $('btnView').querySelector('.ico').innerHTML = ICONS.room;
    $('btnView').querySelector('.lbl').textContent = 'Odaya dön';
    document.body.classList.toggle('tankview', view === 'tank');
    document.body.classList.toggle('deskview', view === 'desk');
  }

  // ---------- Mini sayaç ----------
  updateMini() {
    const F = this.a.focus, i = F.info(), el = $('miniTimer');
    const active = i.running || i.left < i.total - 0.5;
    const show = active && !$('laptop').classList.contains('open');
    el.classList.toggle('on', show);
    $('dkFocus').classList.toggle('on', active);
    if (!show) return;
    el.classList.toggle('brk', i.phase !== 'work');
    $('mtTime').textContent = ffmt(i.left);
    $('mtPhase').textContent = (i.phase === 'work' ? (F.st.task ? F.st.task.slice(0, 22) : 'odak') : i.phase === 'long' ? 'uzun mola' : 'mola') + (i.running ? '' : ' · durdu');
    $('mtRing').style.strokeDashoffset = String(94.25 * (i.left / i.total));
    $('mtPlay').textContent = i.running ? '❚❚' : '▶';
  }

  pearlTarget() {
    if (!this._pt || this._ptT++ > 60) {
      const r = $('pearlPill').getBoundingClientRect();
      this._pt = { x: r.left + 20, y: r.top + r.height / 2 };
      this._ptT = 0;
    }
    return this._pt;
  }

  bump() {
    const el = $('pearlPill');
    el.classList.add('bump');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => el.classList.remove('bump'), 160);
    $('pearlCount').textContent = TEST ? '∞' : fmt(this.game.s.pearls);
  }

  refresh() {
    const g = this.game, s = g.s, w = s.water;
    $('pearlCount').textContent = TEST ? '∞' : fmt(s.pearls);
    $('stageStep').textContent = `${s.stage + 1}/${TANKS.length}`;
    $('stageName').textContent = g.stage.name;
    const goals = g.goals();
    const done = goals.filter((x) => x.done).length;
    $('stageBar').style.width = (done / goals.length) * 100 + '%';
    const ready = g.canUpgrade();
    $('stageChip').classList.toggle('ready', ready);
    const badge = $('goalBadge');
    const claim = g.dailies().filter((d) => d.done && !d.claimed).length;
    badge.textContent = ready || claim ? '!' : `${done}/${goals.length}`;
    badge.classList.toggle('on', ready || claim > 0 || done > 0);

    const set = (id, val, frac, low) => {
      const el = $(id);
      el.querySelector('b').textContent = val;
      el.querySelector('i').style.width = Math.round(clamp(frac, 0, 1) * 100) + '%';
      el.classList.toggle('low', low);
    };
    set('mClean', Math.round((1 - w.P) * 100) + '%', 1 - w.P, w.P > 0.45);
    const tempBad = g.fish.some((f) => f.tempFit < 0.6);
    set('mTemp', w.T.toFixed(1) + '°', (w.T - 14) / 18, tempBad);
    set('mO2', Math.round(w.O * 100) + '%', w.O, w.O < 0.38);
    set('mHappy', Math.round(g.happyAvg * 100) + '%', g.happyAvg, g.happyAvg < 0.5);

    if (this.toolsOpen) this.refreshTools();
    if (this.sheetMode === 'goals') this.renderGoals(true);
    if (this.sheetMode === 'test') this.renderTest();
    if (this.sheetMode === 'shop') this.updateShopAfford();
  }

  // ---------- Bakım araç çubuğu ----------
  showTools(on, tool) {
    this.toolsOpen = on;
    document.body.classList.toggle('caring', on);
    if (on) this.refreshTools(tool);
  }
  refreshTools(tool) {
    const g = this.game, bowl = g.stage.bowl, w = g.s.water;
    tool = tool || g.tool;
    const names = { drain: bowl ? 'Bardak' : 'Sifon', refill: bowl ? 'Sürahi' : 'Kova', wipe: 'Sünger', filter: 'Filtre', feed: 'Yem', med: 'İlaç' };
    const anySick = g.fish.some((f) => f.sick > 0) || g.s.medT > 0;
    document.querySelectorAll('#tools [data-tool]').forEach((b) => {
      const t = b.dataset.tool;
      b.classList.toggle('on', t === tool);
      b.querySelector('.lbl').textContent = names[t];
      b.classList.toggle('hidden', (t === 'filter' && !g.s.equip.on.filter) || (t === 'med' && !anySick));
      if (!b.querySelector('.ico').innerHTML) b.querySelector('.ico').innerHTML = ICONS[t];
    });
    const hints = {
      feed: 'Suya dokun: yem at.',
      drain: bowl ? 'Bardağı suya daldırıp gezdir: kirli su alınır.' : 'Sifonu zemine yakın gezdir: su ve kir çekilir.',
      refill: bowl ? 'Basılı tut: sürahiden taze su dökülür.' : 'Basılı tut: kovadan taze su dökülür.',
      wipe: 'Parmağını camda gezdir: yosun silinir.',
      filter: 'Basılı tut: filtre süngeri akvaryum suyunda durulanır.',
      med: g.s.medT > 0 ? `İlaç etkili · ${Math.ceil(g.s.medT)} sn kaldı.` : 'Suya dokun: birkaç damla ilaç (15 inci).',
    };
    $('toolHint').textContent = hints[tool];
    $('lvlFill').style.height = Math.round(w.L * 100) + '%';
    $('lvlText').textContent = `Su %${Math.round(w.L * 100)}`;
    const drained = g.drained;
    $('lvlSub').textContent = drained > 0.01 ? `Değişen: %${Math.round(drained * 100)}` : `Temizlik %${Math.round((1 - w.P) * 100)}`;
  }

  // ---------- Panel ----------
  openSheet(mode, arg) {
    document.querySelector('.sheet').dataset.mode = mode;
    if (this.sheetMode !== mode) $('sheetBody').scrollTop = 0;
    this.sheetMode = mode;
    this._gsig = null;
    if (mode === 'shop') this.renderShop();
    else if (mode === 'goals') this.renderGoals();
    else if (mode === 'radio') this.renderRadio();
    else if (mode === 'test') this.renderTest();
    else if (mode === 'city') this.renderCity();
    else if (mode === 'edit') this.renderEdit();
    else if (mode === 'set') this.renderSettings();
    $('sheetWrap').classList.add('open');
  }
  closeSheet() {
    this.sheetMode = null;
    $('sheetWrap').classList.remove('open');
  }

  renderShop() {
    const g = this.game, s = g.s, st = g.stage;
    const body = $('sheetBody');
    const tabs = [['fish', 'Canlılar'], ['decor', 'Dekor'], ['equip', 'Ekipman'], ['room', 'Oda']];
    const sub = {
      fish: `Canlı ${g.fish.length}/${st.capFish} · ${st.name} (${st.liters} L)`,
      decor: `Süs ${s.decor.length}/${st.capDecor} · Zemin ve arka fon burada`,
      equip: `Her türden bir tane çalışır. Sahip olduklarına dokunarak tak/çıkar.`,
      room: `Odanı süsle. Eşyalara odada dokunabilirsin.`,
    }[this.shopTab];
    body.innerHTML = `<h3>Mağaza</h3><p class="sub">${sub}</p>
      <div class="tabs">${tabs.map(([k, n]) => `<button data-tab="${k}" class="${this.shopTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div id="shopList"></div>`;
    body.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { this.shopTab = b.dataset.tab; this.renderShop(); }));
    const list = $('shopList');
    const section = (title) => { const h = document.createElement('h4'); h.textContent = title; list.appendChild(h); const grid = document.createElement('div'); grid.className = 'grid'; list.appendChild(grid); return grid; };

    if (this.shopTab === 'fish') {
      const grid = section('');
      for (const [key, it] of Object.entries(SPECIES)) this.card(grid, 'fish', key, it, { owned: g.fish.filter((f) => f.type === key).length, note: `${it.temp[0]}–${it.temp[1]}°C` });
    } else if (this.shopTab === 'decor') {
      let grid = section('Bitki ve Süsler');
      for (const [key, it] of Object.entries(DECOR)) this.card(grid, 'decor', key, it, { owned: s.decor.filter((d) => d.type === key).length });
      grid = section('Zemin');
      for (const [key, it] of Object.entries(STYLES)) if (it.cat === 'substrate') this.card(grid, 'style', key, it, { active: s.style.substrate === key, has: s.styleOwned.includes(key) });
      grid = section('Arka Fon');
      for (const [key, it] of Object.entries(STYLES)) if (it.cat === 'backdrop') this.card(grid, 'style', key, it, { active: s.style.backdrop === key, has: s.styleOwned.includes(key) });
    } else if (this.shopTab === 'equip') {
      const slots = [['filter', 'Filtreler'], ['heater', 'Isıtma'], ['light', 'Aydınlatma'], ['air', 'Hava'], ['feeder', 'Besleme'], ['wave', 'Akıntı'], ['glass', 'Cam'], ['moon', 'Gece Işığı'], ['ctrl', 'Kontrol']];
      for (const [slot, title] of slots) {
        const grid = section(title + (st.slots.includes(slot) ? '' : ' · bu akvaryuma takılmaz'));
        for (const [key, it] of Object.entries(EQUIP)) if (it.slot === slot) this.card(grid, 'equip', key, it, { active: s.equip.on[slot] === key, has: s.equip.owned.includes(key), blocked: !st.slots.includes(slot) });
      }
    } else {
      const cats = [['obj', 'Eşyalar'], ['wall', 'Duvar Rengi'], ['cabinet', 'Dolap Modeli'], ['stand', 'Ahşap Rengi'], ['curtain', 'Perde'], ['rug', 'Halı']];
      for (const [cat, title] of cats) {
        const grid = section(title);
        for (const [key, it] of Object.entries(ROOMITEMS)) if (it.cat === cat) {
          const has = s.room.owned.includes(key);
          this.card(grid, 'room', key, it, { has, active: cat === 'obj' ? !!s.room.objs[key] : s.room.style[cat] === key });
        }
      }
    }
    this.updateShopAfford();
  }

  card(grid, kind, key, it, o) {
    const g = this.game;
    const locked = !TEST && it.stage > g.s.stage;
    const card = document.createElement('button');
    card.className = 'card' + (locked ? ' locked' : '') + (o.active ? ' active' : '') + (o.blocked ? ' blocked' : '');
    const owned = o.has || o.active;
    card.dataset.price = owned ? 0 : it.price;
    let price = `<span class="pearl-dot"></span>${it.price}`;
    if (o.active) price = kind === 'room' && it.cat === 'obj' ? 'Odada · kaldır' : kind === 'equip' ? 'Takılı · çıkar' : 'Seçili';
    else if (o.has) price = kind === 'equip' ? 'Sende · tak' : kind === 'room' && it.cat === 'obj' ? 'Sende · yerleştir' : 'Sende · seç';
    else if (it.price === 0) price = 'Ücretsiz';
    const desc = locked ? `${TANKS[it.stage].name} ile açılır.` : it.desc || (o.note ?? '');
    card.innerHTML = `<canvas></canvas>${o.owned ? `<span class="own">×${o.owned}</span>` : ''}
      <span class="nm">${locked ? '???' : it.name}</span>
      <span class="ds">${desc}${o.note && !locked && it.desc ? ` · ${o.note}` : ''}</span>
      <span class="pr" data-lock="Kademe ${it.stage + 1}">${price}</span>`;
    grid.appendChild(card);
    requestAnimationFrame(() => this.thumb(card.querySelector('canvas'), kind, key, it, locked));
    card.onclick = () => {
      if (locked) return this.toast(`${TANKS[it.stage].name} kademesinde açılır.`);
      const fn = { fish: 'buyFish', decor: 'buyDecor', style: 'buyStyle', equip: 'buyEquip', room: 'buyRoom' }[kind];
      const err = g[fn](key);
      if (err) this.toast(err);
      else this.renderShop();
    };
  }

  updateShopAfford() {
    const p = this.game.s.pearls;
    document.querySelectorAll('#shopList .card').forEach((c) => c.classList.toggle('poor', +c.dataset.price > p && !TEST));
  }

  thumb(cv, kind, key, it, locked) {
    const r = cv.getBoundingClientRect();
    const w = r.width || 140, h = r.height || 72;
    cv.width = w * this.dpr;
    cv.height = h * this.dpr;
    const ctx = cv.getContext('2d');
    ctx.scale(this.dpr, this.dpr);
    if (locked) ctx.filter = 'brightness(0) opacity(0.5)';
    ctx.save();
    if (kind === 'fish') drawSpeciesThumb(ctx, it, w, h);
    else if (kind === 'decor') {
      drawDecor(ctx, { type: key, seed: 4242, open: 1 }, w / 2, h - 6, 0.5, 0, 0, false);
      if (it.glow) drawDecor(ctx, { type: key, seed: 4242 }, w / 2, h - 6, 0.5, 0, 0, true);
    } else if (kind === 'style') drawStyleThumb(ctx, key, it, w, h);
    else if (kind === 'equip') drawEquipThumb(ctx, key, w, h);
    else if (kind === 'room') this.a.roomThumb(ctx, key, it, w, h);
    ctx.restore();
  }

  renderGoals(update = false) {
    const g = this.game, s = g.s, st = g.stage;
    const goals = g.goals();
    const daily = g.dailies();
    const sig = JSON.stringify(goals) + JSON.stringify(daily) + s.pearls + g.canUpgrade();
    if (update && sig === this._gsig) return;
    this._gsig = sig;
    const road = TANKS.map((_, i) => `<span class="${i < s.stage ? 'past' : i === s.stage ? 'now' : ''}"></span>`).join('');
    const list = goals.map((x) => `<div class="goal ${x.done ? 'done' : ''}"><span class="ck"></span><span class="tx">${x.text}</span><span class="pg">${x.done ? '' : `${x.cur}/${x.target}`}</span></div>`).join('');
    let btn;
    if (g.isFinal()) btn = `<button class="big-btn" disabled>Son akvaryum · keyfini çıkar</button>`;
    else {
      const next = TANKS[s.stage + 1];
      const label = g.goalsDone() || TEST
        ? s.pearls >= st.cost ? `${next.name} (${next.liters} L) · <span class="pearl-dot"></span> ${st.cost}` : `${st.cost - s.pearls} inci daha gerekli`
        : `Hedefleri tamamla · sıradaki: ${next.name}`;
      btn = `<button class="big-btn" id="btnUpgrade" ${g.canUpgrade() ? '' : 'disabled'}>${label}</button>`;
    }
    $('sheetBody').innerHTML = `
      <h3>${st.name} · ${st.liters} litre</h3>
      <p class="sub">${st.text}</p>
      <div class="road">${road}</div>
      ${list}${btn}
      <h4 style="margin-top:22px">Bugünün Görevleri</h4>
      ${daily.map((d) => `<div class="goal daily ${d.claimed ? 'done' : ''}"><span class="ck"></span><span class="tx">${d.text}</span>${d.claimed ? '<span class="pg">Alındı</span>' : d.done ? `<button class="claim" data-claim="${d.i}"><span class="pearl-dot"></span>+${d.reward}</button>` : `<span class="pg">${d.cur}/${d.target}</span>`}</div>`).join('')}
      <p class="sub" style="margin-top:6px">Görevler her gün yenilenir.</p>
      <p class="sub" style="margin-top:14px;text-align:center">Keşfedilen türler ${s.discovered.length}/${Object.keys(SPECIES).length} · Kitaplıktaki Atlas'a bak</p>`;
    const up = $('btnUpgrade');
    if (up) up.onclick = () => { if (g.upgrade()) { this.closeSheet(); this.a.onUpgrade(); } };
    document.querySelectorAll('[data-claim]').forEach((b) => (b.onclick = () => { g.claimDaily(+b.dataset.claim); this._gsig = null; this.renderGoals(); }));
  }

  renderRadio() {
    const s = this.game.s, r = s.radio, tab = this.radioTab || 'amb';
    this.radioTab = tab;
    const now = r.src === 'net' && r.net ? `<b>${esc(r.net.name)}</b><small>canlı radyo · ${esc(r.net.tag || '')}</small>` : `<b>${CHANNELS[r.ch].freq} · ${CHANNELS[r.ch].name}</b><small>lo-fi · internetsiz</small>`;
    const mixOn = Object.values(s.mix || {}).some((v) => v > 0), anyOn = r.on || mixOn;
    let body = '';
    const isFav = r.src === 'net' && r.net && (r.favs || []).some((f) => f.url === r.net.url);
    const ctrlHTML = `<div class="ctrl"><button id="nPrev" aria-label="Önceki">⏮</button><button id="nPlay" class="main">${r.on ? '❚❚' : '▶'}</button><button id="nNext" aria-label="Sonraki">⏭</button>
          <button id="nFav" class="${isFav ? 'on' : ''}" ${r.src === 'net' ? '' : 'disabled'} aria-label="Favori">${isFav ? '♥' : '♡'}</button>
          <button id="nSleep" aria-label="Uyku zamanlayıcısı">🌙<em id="sleepLeft"></em></button></div>
        <div class="sleeprow" id="sleepRow" hidden>${[0, 15, 30, 45, 60, 90].map((n) => `<button data-sleep="${n}">${n ? n + ' dk' : 'Kapat'}</button>`).join('')}</div>`;
    if (tab === 'local') {
      body = `<p class="sub">Sakin müzik kanalları. Telefonunda anlık üretilir, internet harcamaz.</p>
        <div class="chan-grid">${CHANNELS.map((c, i) => `<button class="chan ${r.src !== 'net' && r.ch === i ? 'on' : ''}" data-ch="${i}"><b>${c.freq}</b><span><strong>${c.name}</strong><small>${c.desc}</small></span></button>`).join('')}</div>`;
    } else if (tab === 'net') {
      const sub = this.netSub || 'mood';
      const row = (c, extra = '') => `<button class="chan net ${r.src === 'net' && r.net && r.net.url === c.url ? 'on' : ''}" data-url="${esc(c.url)}" data-name="${esc(c.name)}" data-tag="${esc(c.tag || '')}" data-id="${esc(c.id || '')}" data-cc="${esc(c.cc || '')}"><b>${c.cc ? NR.flag(c.cc) : c.mine ? '★' : '◉'}</b><span><strong>${esc(c.name)}</strong><small>${esc(c.tag || '')}</small></span>${extra}</button>`;
      let list = '';
      if (sub === 'mood') list = `<div class="moodchips">${NR.MOODS.map((m, mi) => `<button data-mood="${m.id}" style="--h:${(mi * 29 + 10) % 360}"><span>${m.ico}</span>${m.name}</button>`).join('')}</div>
          <div class="row2 spin"><button class="big-btn sm" id="spinTR">🇹🇷 Türkiye'den rastgele</button><button class="big-btn sm" id="spinWorld">🌍 Dünyayı çevir</button></div>
          <div id="netRes">${this.netRes || ''}</div>
          <h4>Seçtiklerimiz</h4><div class="chan-grid">${NET_STATIONS.map((c) => row(c)).join('')}</div>`;
      else if (sub === 'favs') {
        const favs = [...(r.favs || []), ...(r.custom || []).map((c) => ({ ...c, mine: 1 }))];
        list = favs.length ? `<div class="chan-grid">${favs.map((c) => row(c, `<i class="del" data-del="${esc(c.url)}">✕</i>`)).join('')}</div>` : '<p class="sub">Henüz favorin yok. Çalan kanalda ♥ düğmesine bas.</p>';
        list += `<details class="addst"><summary>+ Kendi kanalını ekle</summary>
          <input id="stName" placeholder="Kanal adı"><input id="stUrl" placeholder="https://… yayın adresi (mp3/aac)">
          <button id="stAdd">Ekle ve çal</button><small>İpucu: radyonun sitesindeki "stream" ya da "dinle" bağlantısını yapıştır.</small></details>`;
      } else if (sub === 'recent') list = (r.recent || []).length ? `<div class="chan-grid">${r.recent.map((c) => row(c)).join('')}</div>` : '<p class="sub">Dinlediğin kanallar burada birikir.</p>';
      else list = `<div class="net-search"><input id="netQ" placeholder="İsim, tür ya da şehir: Ankara, caz, TRT…" value="${esc(this.netQ || '')}"><button id="netGo">Ara</button></div><div id="netRes">${this.netRes || ''}</div>`;
      body = `<div class="seg">${[['mood', '🧭 Keşfet'], ['favs', '♥ Favoriler'], ['recent', '🕘 Son dinlenen'], ['search', '🔍 Ara']].map(([k, n]) => `<button data-ns="${k}" class="${sub === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        ${list}`;
    } else {
      const mix = s.mix || {};
      body = `<h4 class="mix-h">Hazır ortamlar · tek dokunuş</h4>
        <div class="mix-presets"><button data-pre="rainy">🌧 Yağmurlu akşam</button><button data-pre="cabin">🔥 Dağ evi</button><button data-pre="cafe">☕ Kafede ders</button><button data-pre="sea">🌊 Deniz kenarı</button><button data-pre="summer">🦗 Yaz gecesi</button><button data-pre="lib">📚 Kütüphane</button><button data-pre="cat">🐈 Kucakta kedi</button><button data-pre="off">✕ Kapat</button></div>
        <h4 class="mix-h">Kendin karıştır</h4>
        <div class="mix">${AMBIENCES.map((a) => `<label class="mx ${mix[a.id] > 0 ? 'on' : ''}"><span class="mx-i">${a.ico}</span><span class="mx-n">${a.name}</span><input type="range" min="0" max="100" value="${Math.round((mix[a.id] || 0) * 100)}" data-mix="${a.id}"></label>`).join('')}</div>
        <h4 class="mix-h">Karışımlarım</h4>
        <div class="mix-presets mine">${(s.mixes || []).map((p, i) => `<button data-my="${i}">★ ${esc(p.name)}<i data-mydel="${i}">✕</i></button>`).join('')}<button id="mixSave" class="save">＋ Şu anki karışımı kaydet</button></div>`;
    }
    $('sheetBody').innerHTML = `
      <div class="radio-head"><h3>Sesler</h3>${anyOn ? '<button class="mute-all" id="muteAll">🔇 Hepsini sustur</button>' : ''}</div>
      <div class="tabs rtabs">${[['amb', '🌧 Ortam', mixOn], ['local', '🎵 Lo-fi', r.on && r.src !== 'net'], ['net', '📻 Radyo', r.on && r.src === 'net']].map(([k, n, live]) => `<button data-rt="${k}" class="${tab === k ? 'on' : ''}">${n}${live ? '<i class="live"></i>' : ''}</button>`).join('')}</div>
      ${tab === 'amb' ? body : ''}
      ${tab === 'amb' ? '<h4 class="mix-h">Birlikte çalan müzik</h4>' : ''}
      <div class="now"><div class="eq ${r.on ? 'on' : ''}" id="radioEq"><i></i><i></i><i></i><i></i></div><div class="now-t">${now}<em id="netSt"></em></div></div>
      ${ctrlHTML}
      <div class="slider-row"><span>Müzik sesi</span><input type="range" id="radioVol" min="0" max="100" value="${Math.round(r.vol * 100)}"></div>
      ${tab === 'amb' ? '' : body}
      <div class="slider-row"><span>Dokunma ve oda sesleri</span><label class="switch"><input type="checkbox" id="sfxOn" ${s.sfx ? 'checked' : ''}><span></span></label></div>`;
    this.radioState();
    if ($('muteAll')) $('muteAll').onclick = () => { this.a.radio({ on: false }); AMBIENCES.forEach((a) => this.a.mix(a.id, 0)); this.renderRadio(); };
    $('radioVol').oninput = (e) => this.a.radio({ vol: e.target.value / 100 });
    $('sfxOn').onchange = (e) => this.a.sfx(e.target.checked);
    document.querySelectorAll('[data-rt]').forEach((b) => (b.onclick = () => { this.radioTab = b.dataset.rt; this.renderRadio(); }));
    document.querySelectorAll('.chan[data-ch]').forEach((b) => (b.onclick = () => { this.a.radio({ ch: +b.dataset.ch, on: true }); this.renderRadio(); }));
    const asSt = (b) => ({ name: b.dataset.name, url: b.dataset.url, tag: b.dataset.tag, id: b.dataset.id, cc: b.dataset.cc });
    document.querySelectorAll('.chan-grid:not(#netRes .chan-grid) .chan.net').forEach((b) => (b.onclick = (e) => {
      if (e.target.dataset.del) {
        const url = e.target.dataset.del, rr = this.game.s.radio;
        rr.favs = (rr.favs || []).filter((f) => f.url !== url);
        this.a.removeStation(url);
        return this.renderRadio();
      }
      const grid = [...b.parentElement.querySelectorAll('.chan.net')].map(asSt);
      this.a.radio({ net: asSt(b), queue: grid, on: true });
      this.renderRadio();
    }));
    const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    on('nPrev', () => { this.a.netStep(-1); setTimeout(() => this.renderRadio(), 50); });
    on('nNext', () => { this.a.netStep(1); setTimeout(() => this.renderRadio(), 50); });
    on('nPlay', () => { this.a.radio({ on: !r.on }); this.renderRadio(); });
    on('nFav', () => { const added = this.a.toggleFav(); this.toast(added ? 'Favorilere eklendi ♥' : 'Favorilerden çıkarıldı'); this.renderRadio(); });
    on('nSleep', () => { $('sleepRow').hidden = !$('sleepRow').hidden; });
    document.querySelectorAll('[data-sleep]').forEach((b) => (b.onclick = () => { this.a.sleep(+b.dataset.sleep); $('sleepRow').hidden = true; }));
    document.querySelectorAll('[data-ns]').forEach((b) => (b.onclick = () => { this.netSub = b.dataset.ns; this.netRes = ''; this.renderRadio(); }));
    const loadList = async (label, fn) => {
      const box = $('netRes');
      if (box) box.innerHTML = `<p class="sub">${label} aranıyor…</p>`;
      try {
        const list = (await fn()).slice(0, 40);
        if (!list.length) throw new Error('boş');
        const pick = NR.randomFrom(list, r.net ? [r.net.url] : []);
        this.a.radio({ net: pick, queue: list, on: true });
        this.netRes = `<div class="res-h">${esc(label)} · ${list.length} kanal</div><div class="chan-grid">${list.slice(0, 16).map((x) => `<button class="chan net res" data-url="${esc(x.url)}" data-name="${esc(x.name)}" data-tag="${esc(x.tag)}" data-id="${esc(x.id)}" data-cc="${esc(x.cc)}"><b>${NR.flag(x.cc)}</b><span><strong>${esc(x.name)}</strong><small>${esc(x.tag)}</small></span><i class="add" title="Favorilere ekle">＋</i></button>`).join('')}</div>`;
        this.netResList = list;
      } catch (e) {
        this.netRes = '<p class="sub">Şu an kanal bulunamadı. İnternet bağlantını kontrol et.</p>';
      }
      if (this.sheetMode === 'radio') this.renderRadio();
    };
    document.querySelectorAll('[data-mood]').forEach((b) => (b.onclick = () => {
      const m = NR.MOODS.find((x) => x.id === b.dataset.mood);
      b.classList.add('on');
      loadList(m.name, async () => { let l = await NR.search({ tag: m.tag, cc: 'TR' }); if (l.length < 4) l = await NR.search({ tag: m.tag, limit: 60 }); return l; });
    }));
    on('spinTR', () => loadList('Türkiye', () => NR.byCountry('TR')));
    on('spinWorld', async () => {
      try {
        const cs = this._countries || (this._countries = await NR.countries());
        const c = cs[Math.floor(Math.random() * cs.length)];
        loadList(`${NR.flag(c.cc)} ${c.name}`, () => NR.byCountry(c.cc));
      } catch (e) { this.toast('Ülke listesi alınamadı.'); }
    });
    document.querySelectorAll('[data-mix]').forEach((inp) => (inp.oninput = () => {
      this.a.mix(inp.dataset.mix, inp.value / 100);
      inp.parentElement.classList.toggle('on', inp.value > 0);
    }));
    const PRE = { rainy: { rain: 0.6, clock: 0.25, brown: 0 }, cabin: { fire: 0.6, wind: 0.35, rain: 0 }, cafe: { cafe: 0.55, rain: 0.2, keys: 0.25 }, sea: { waves: 0.7, wind: 0.2, forest: 0.2 }, summer: { night: 0.55, stream: 0.3, wind: 0.15 }, lib: { clock: 0.3, keys: 0.2, brown: 0.25 }, cat: { purr: 0.6, fire: 0.35, rain: 0.25 }, off: {} };
    document.querySelectorAll('[data-my]').forEach((b) => (b.onclick = (e) => {
      const i = +b.dataset.my, L = this.game.s.mixes;
      if (e.target.dataset.mydel != null) { L.splice(i, 1); this.game.save(); return this.renderRadio(); }
      AMBIENCES.forEach((a) => this.a.mix(a.id, L[i].mix[a.id] || 0));
      this.renderRadio();
    }));
    if ($('mixSave')) $('mixSave').onclick = () => {
      const cur = { ...(this.game.s.mix || {}) };
      Object.keys(cur).forEach((k) => { if (!(cur[k] > 0)) delete cur[k]; });
      if (!Object.keys(cur).length) return this.toast('Önce birkaç sesi aç, sonra kaydet.');
      const L = this.game.s.mixes || (this.game.s.mixes = []);
      const names = AMBIENCES.filter((a) => cur[a.id]).sort((x, y) => cur[y.id] - cur[x.id]).slice(0, 2).map((a) => a.name);
      L.push({ name: names.join(' + '), mix: cur });
      if (L.length > 6) L.shift();
      this.game.save(); this.toast('Karışım kaydedildi ★'); this.renderRadio();
    };
    document.querySelectorAll('[data-pre]').forEach((b) => (b.onclick = () => {
      const p = PRE[b.dataset.pre];
      AMBIENCES.forEach((a) => this.a.mix(a.id, p[a.id] || 0));
      this.renderRadio();
    }));
    if (tab === 'net') {
      const go = () => this.searchRadio($('netQ').value.trim());
      if ($('netGo')) { $('netGo').onclick = go; $('netQ').onkeydown = (e) => { if (e.key === 'Enter') go(); }; }
      this.bindNetRes();
      if ($('stAdd')) $('stAdd').onclick = () => {
        const name = $('stName').value.trim() || 'Kanalım', url = $('stUrl').value.trim();
        if (!/^https?:\/\//.test(url)) return this.toast('Yayın adresi http ya da https ile başlamalı.');
        if (location.protocol === 'https:' && url.startsWith('http:')) this.toast('Not: güvenli olmayan (http) yayınlar bazı telefonlarda çalmayabilir.', 3500);
        this.a.addStation({ name, url });
        this.a.radio({ net: { name, url, tag: 'eklediğin' }, on: true });
        this.renderRadio();
      };
    }
  }

  radioState() {
    const el = $('netSt'), eq = $('radioEq');
    if (!el) return;
    const r = this.game.s.radio, st = this.a.netState();
    el.textContent = r.src === 'net' && r.on ? ({ loading: 'bağlanıyor…', playing: 'yayında', error: 'ulaşılamadı', idle: '' }[st] || '') : '';
    el.className = st;
    if (eq) eq.classList.toggle('on', !!r.on && !(r.src === 'net' && st !== 'playing'));
    const sl = $('sleepLeft'), left = this.a.sleepLeft();
    if (sl) sl.textContent = left ? ` ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}` : '';
  }

  async searchRadio(q) {
    this.netQ = q;
    if (!q) return;
    const box = $('netRes');
    box.innerHTML = '<p class="sub">Aranıyor…</p>';
    try {
      const [a1, a2] = await Promise.all([NR.search({ name: q }), NR.search({ tag: q.toLocaleLowerCase('tr') }).catch(() => [])]);
      const seen = new Set();
      const list = [...a1, ...a2].filter((x) => !seen.has(x.url) && seen.add(x.url)).slice(0, 30);
      this.netResList = list;
      this.netRes = list.length
        ? `<div class="res-h">Sonuçlar · ${list.length}</div><div class="chan-grid">${list.map((x) => `<button class="chan net res" data-url="${esc(x.url)}" data-name="${esc(x.name)}" data-tag="${esc(x.tag)}" data-id="${esc(x.id)}" data-cc="${esc(x.cc)}"><b>${NR.flag(x.cc)}</b><span><strong>${esc(x.name)}</strong><small>${esc(x.tag)}</small></span><i class="add" title="Favorilere ekle">＋</i></button>`).join('')}</div>`
        : '<p class="sub">Bir şey bulamadım. Başka bir kelime dene (ör. "jazz", "lofi", "Türkçe").</p>';
    } catch (e) {
      this.netRes = '<p class="sub">Arama için internet gerekli. Bağlantını kontrol et.</p>';
    }
    if (this.sheetMode === 'radio' && this.radioTab === 'net') { box.innerHTML = this.netRes; this.bindNetRes(); }
  }

  bindNetRes() {
    document.querySelectorAll('#netRes .chan').forEach((b) => (b.onclick = (e) => {
      const st = { name: b.dataset.name, url: b.dataset.url, tag: b.dataset.tag, id: b.dataset.id, cc: b.dataset.cc };
      if (e.target.classList.contains('add')) {
        const rr = this.game.s.radio;
        rr.favs = rr.favs || [];
        if (!rr.favs.some((f) => f.url === st.url)) rr.favs.unshift(st);
        this.game.save();
        this.toast(`${st.name} favorilere eklendi ♥`);
        return;
      }
      this.a.radio({ net: st, queue: this.netResList || null, on: true });
      this.renderRadio();
    }));
  }

  renderTest() {
    const g = this.game, s = g.s, w = s.water;
    const load = g.bioload();
    const filter = s.equip.on.filter ? EQUIP[s.equip.on.filter].name : 'yok';
    const temps = g.fish.filter((f) => f.tempFit < 0.6).map((f) => f.sp.name);
    const sickN = g.fish.filter((f) => f.sick > 0).length;
    const rows = [
      ['Su temizliği', 1 - w.P, `%${Math.round((1 - w.P) * 100)}`, w.P > 0.45 ? 'Su değişimi zamanı.' : w.P > 0.25 ? 'İyi, ama yakında değişim gerekir.' : 'Pırıl pırıl.'],
      ['Sıcaklık', (w.T - 14) / 18, `${w.T.toFixed(1)}°C`, temps.length ? `${[...new Set(temps)].join(', ')} için uygun değil.` : 'Herkes için uygun.'],
      ['Oksijen', w.O, `%${Math.round(w.O * 100)}`, w.O < 0.38 ? 'Düşük! Hava motoru tak, kalabalığı azalt.' : 'Yeterli.'],
      ['Camdaki yosun', g.algaeAvg(), `%${Math.round(g.algaeAvg() * 100)}`, g.algaeAvg() > 0.2 ? 'Süngerle sil, ışığı biraz kıs.' : 'Temiz.'],
      ['Zemindeki kir', Math.min(1, s.dirt.length / 100), `${s.dirt.length} parça`, s.dirt.length > 40 ? 'Sifonla zemini çek.' : 'Az.'],
      ['Filtre', s.equip.on.filter ? w.filterH : 0, s.equip.on.filter ? `%${Math.round(w.filterH * 100)}` : '—', s.equip.on.filter ? (w.filterH < 0.35 ? 'Süngeri durula.' : filter) : g.s.stage ? 'Filtre takılı değil.' : 'Fanusta filtre olmaz; düzenli su değiştir.'],
      ['Su seviyesi', w.L, `%${Math.round(w.L * 100)}`, w.L < 0.9 ? 'Biraz su ekle.' : 'Tam.'],
      ['Sağlık', 1 - g.fish.filter((f) => f.sick > 0).length / Math.max(1, g.fish.length), sickN ? `${sickN} hasta` : 'İyi', sickN ? (s.medT > 0 ? 'İlaç etkili, iyileşiyorlar.' : 'Beyaz benek! Bakım → İlaç, ılık ve temiz su.') : 'Hastalık yok.'],
      ['Kalabalık', Math.min(1, load), `%${Math.round(load * 100)}`, load > 1 ? 'Akvaryum aşırı kalabalık!' : load > 0.8 ? 'Sınıra yakın.' : 'Rahat.'],
    ];
    $('sheetBody').innerHTML = `<h3>Su Testi</h3><p class="sub">${g.stage.name} · ${g.stage.liters} litre · Işık ${g.lightOn() ? 'açık' : 'kapalı'}</p>
      ${rows.map(([n, f, v, tip]) => `<div class="test-row"><div><b>${n}</b><small>${tip}</small></div><span>${v}</span><em><i style="width:${Math.round(clamp(f, 0, 1) * 100)}%"></i></em></div>`).join('')}`;
  }

  // ---------- Kitap okuyucu ----------
  openGames(id) { this.closeSheet && this.closeSheet(); this.games.open(id); }

  openBook(i) {
    const b = BOOKS[i];
    this.book = { b, i, page: 0, pages: b.pages(this.game.s) };
    if (b.mark) b.mark(this.game.s);
    clearTimeout(this._rdT);
    $('readerTitle').textContent = b.title;
    $('readerCoverTitle').textContent = b.title;
    document.querySelector('#readerCover .rd-cover-back').innerHTML = `<div class="rd-ex"><span class="rd-exo">❦</span><span class="rd-exbox"><i>Ex Libris</i><b>${esc(b.title)}</b><i>köşedeki kitaplıktan</i></span><small>${this.book.pages.length} sayfa · keyifli okumalar</small></div>`;
    $('readerBook').style.setProperty('--book', b.color);
    $('readerFlip').className = 'rd-flip';
    const r = $('reader');
    r.classList.remove('opened', 'closing');
    r.classList.add('open');
    this.renderPage();
    this._rdT = setTimeout(() => { r.classList.add('opened'); this.a.pageSound(); }, 260);
  }
  closeBook() {
    const r = $('reader');
    if (!this.book) return;
    clearTimeout(this._rdT);
    r.classList.add('closing');
    r.classList.remove('opened');
    this.book = null;
    this._rdT = setTimeout(() => r.classList.remove('open', 'closing'), 520);
  }
  pageHTML(pg) {
    return `${pg.species ? '<canvas class="rdPic"></canvas>' : ''}<h4>${pg.title}</h4><p>${pg.text.replace(/\n\n/g, '</p><p style="margin-top:12px">').replace(/\n/g, '<br>')}</p>`;
  }
  drawPic(root, pg) {
    if (!pg.species) return;
    const cv = root.querySelector('canvas.rdPic');
    if (!cv) return;
    const w = cv.clientWidth || 300, h = cv.clientHeight || 120;
    cv.width = w * this.dpr; cv.height = h * this.dpr;
    const ctx = cv.getContext('2d');
    ctx.scale(this.dpr, this.dpr);
    drawSpeciesThumb(ctx, SPECIES[pg.species], w, h);
  }
  // Mevcut sayfanın kopyası (çevrilen yaprak için)
  snapshot() {
    const el = $('readerPage').cloneNode(true);
    el.removeAttribute('id');
    const src = $('readerPage').querySelector('canvas.rdPic'), dst = el.querySelector('canvas.rdPic');
    if (src && dst) { const img = new Image(); img.src = src.toDataURL(); dst.replaceWith(img); }
    el.scrollTop = 0;
    return el;
  }
  turn(d) {
    if (!this.book || this._flipping) return;
    const n = this.book.pages.length;
    const p = clamp(this.book.page + d, 0, n - 1);
    if (p === this.book.page) return;
    const flip = $('readerFlip'), front = flip.querySelector('.f'), back = flip.querySelector('.b');
    this._flipping = true;
    this.a.pageSound();
    const fill = (el, node) => { el.innerHTML = ''; el.appendChild(node); };
    if (d > 0) {
      // sağdaki sayfa kalkar, sola yatar ve orada kalır
      fill(front, this.snapshot());
      fill(back, this.snapshot());
      this.book.page = p;
      this.renderPage(false);
      flip.className = 'rd-flip next';
      this.game.tally('pages', 1);
    } else {
      // soldaki sayfa geri sağa döner
      const pg = this.book.pages[p];
      front.innerHTML = `<div class="reader-page">${this.pageHTML(pg)}</div>`;
      back.innerHTML = front.innerHTML;
      requestAnimationFrame(() => { this.drawPic(front, pg); this.drawPic(back, pg); });
      this.book.page = p;
      this.renderLeft();
      flip.className = 'rd-flip prev';
    }
    setTimeout(() => {
      this.renderPage();
      flip.className = 'rd-flip';
      this._flipping = false;
    }, 740);
  }
  renderLeft() {
    const { pages, page } = this.book;
    const left = $('readerLeft');
    left.classList.toggle('on', page > 0);
    if (page === 0) return;
    const pg = pages[page - 1], el = left.querySelector('.reader-page');
    el.innerHTML = this.pageHTML(pg);
    left.querySelector('.rd-folio').textContent = `— ${page} —`;
    requestAnimationFrame(() => this.drawPic(el, pg));
  }
  renderPage(withLeft = true) {
    const { pages, page } = this.book;
    const pg = pages[page];
    const el = $('readerPage');
    el.innerHTML = this.pageHTML(pg);
    el.scrollTop = 0;
    $('readerFolio').textContent = `— ${page + 1} —`;
    $('readerNum').textContent = `Sayfa ${page + 1} / ${pages.length}`;
    $('readerPrev').disabled = page === 0;
    $('readerNext').disabled = page === pages.length - 1;
    requestAnimationFrame(() => this.drawPic(el, pg));
    if (withLeft) this.renderLeft();
  }

  setShelf(view) {
    const on = view === 'shelf' || view === 'desk';
    document.body.classList.toggle('shelf', on);
    if (view === 'shelf') { $('zbTitle').textContent = 'Kitaplık'; $('zbSub').textContent = 'Kitap, oyun ya da zar seç · boş yere dokun: odaya dön'; }
    if (view === 'desk') { $('zbTitle').textContent = 'Çalışma Köşesi'; $('zbSub').textContent = 'Eşyalara dokun · boş yere dokun: odaya dön'; }
  }

  // ---------- Laptop: Odak ----------
  openLaptop() {
    this.lpTip = TIPS[Math.floor(Math.random() * TIPS.length)];
    this.renderLaptop();
    $('laptop').classList.add('open');
    clearInterval(this._lpI);
    this._lpI = setInterval(() => this.updateLaptop(), 500);
  }
  closeLaptop() { $('laptop').classList.remove('open'); clearInterval(this._lpI); }
  renderLaptop() {
    const F = this.a.focus, f = F.st;
    const C = 2 * Math.PI * 88;
    $('lpScreen').innerHTML = `
      <div class="lp-top"><b>Odak</b><span id="lpStat"></span></div>
      <div class="lp-cols"><div class="lp-c1">
      <div class="lp-tabs">${Object.entries(TECHS).map(([k, t]) => `<button data-tech="${k}" class="${f.tech === k ? 'on' : ''}">${t.name}</button>`).join('')}</div>
      <div class="lp-ring"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="88"/><circle class="fg" id="lpArc" cx="100" cy="100" r="88" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
        <div class="lp-time"><b id="lpTime"></b><span id="lpPhase"></span></div></div>
      <div class="lp-dots" id="lpDots"></div>
      </div><div class="lp-c2">
      <input type="text" id="lpTask" maxlength="80" placeholder="Şu an ne üzerinde çalışıyorsun?" value="${(f.task || '').replace(/"/g, '&quot;')}">
      <div class="lp-btns"><button id="lpReset">Sıfırla</button><button class="main" id="lpGo"></button><button id="lpSkip">Atla</button></div>
      <label class="lp-auto"><input type="checkbox" id="lpAuto" ${f.auto ? 'checked' : ''}> Turlar kendiliğinden devam etsin</label>
      <p class="lp-desc">${F.tech.desc}</p>
      <button class="lp-watch" id="lpWatch">🪟 Pencereyi izle · sayaç altta devam etsin</button>
      <button class="lp-watch dark" id="lpDark">🌙 Ekranı karart · en az pil</button>
      <label class="lp-auto"><input type="checkbox" id="lpNotify" ${this.a.power && this.a.power.canNotify() ? 'checked' : ''}> Kalan süreyi kilit ekranında göster (bildirim)</label>
      <label class="lp-auto"><input type="checkbox" id="lpAutoDark" ${!this.a.power || this.a.power.prefs.auto ? 'checked' : ''}> Pencereyi izlerken 3 dk dokunmazsam ekran kararsın</label>
      <p class="lp-tip">💡 ${this.lpTip}</p>
      <p class="lp-tip">🐠 Sen odaklanırken akvaryum yarı hızda kirlenir; her tur bitince balıkların sevinir.</p>
      </div></div>`;
    $('lpScreen').querySelectorAll('[data-tech]').forEach((b) => (b.onclick = () => {
      if (f.running && !confirm('Süren tur sıfırlansın mı?')) return;
      F.setTech(b.dataset.tech); this.snd(); this.renderLaptop();
    }));
    $('lpGo').onclick = () => { F.toggle(); this.snd(); this.updateLaptop(); };
    $('lpReset').onclick = () => { F.reset(); this.snd(); this.updateLaptop(); };
    $('lpSkip').onclick = () => { F.skip(); this.updateLaptop(); };
    $('lpWatch').onclick = () => { if (!F.info().running) F.start(); this.closeLaptop(); this.a.watch(true); };
    $('lpAuto').onchange = (e) => { f.auto = e.target.checked; this.game.save(); };
    $('lpDark').onclick = () => { if (!F.info().running) F.start(); this.closeLaptop(); this.a.power.enter(); };
    $('lpNotify').onchange = async (e) => { const ok = await this.a.power.enableNotify(e.target.checked); e.target.checked = ok; if (ok) this.toast('Tamam! Sayaç çalışırken kilit ekranında kalan süre görünecek.', 3500); };
    $('lpAutoDark').onchange = (e) => { this.a.power.prefs.auto = e.target.checked; this.game.save(); };
    $('lpTask').oninput = (e) => { f.task = e.target.value; };
    $('lpTask').onchange = () => this.game.save();
    this.updateLaptop();
  }
  snd() { this.game.sfx.click(); }
  updateLaptop() {
    if (!$('lpTime')) return;
    const F = this.a.focus, f = F.st, i = F.info();
    const C = 2 * Math.PI * 88;
    $('lpTime').textContent = ffmt(i.left);
    $('lpPhase').textContent = (i.phase === 'work' ? 'Odak' : i.phase === 'long' ? 'Uzun mola' : 'Mola') + (i.running ? '' : ' · duraklatıldı');
    $('lpArc').setAttribute('stroke-dashoffset', String(C * (i.left / i.total)));
    $('lpGo').textContent = i.running ? 'Duraklat' : i.left < i.total ? 'Devam et' : 'Başlat';
    $('lpScreen').classList.toggle('brk', i.phase !== 'work');
    const every = F.tech.every || 4, done = f.cycles % every;
    $('lpDots').textContent = Array.from({ length: every }, (_, k) => (k < done ? '●' : '○')).join('');
    $('lpStat').textContent = `Bugün ${f.todayMin} dk · toplam ${f.cycles} tur`;
  }

  // ---------- Bugün: günün 3 işi, odak serisi, haftalık grafik ----------
  dayKey(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  todayList(key) {
    const s = this.game.s, t3 = s.today3 || (s.today3 = {});
    if (!t3[key]) t3[key] = [{ t: '', d: false }, { t: '', d: false }, { t: '', d: false }];
    return t3[key];
  }
  // seri: arka arkaya en az bir odak turu ya da bir iş bitirilen günler
  dayActive(d) {
    const s = this.game.s, k = this.dayKey(d);
    return ((s.focusLog || {})[k] || 0) > 0 || ((s.today3 || {})[k] || []).some((x) => x.d && x.t);
  }
  streak() {
    const d = new Date();
    if (!this.dayActive(d)) d.setDate(d.getDate() - 1);
    let n = 0;
    while (n < 999 && this.dayActive(d)) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  updateTodayBadge() {
    const L = (this.game.s.today3 || {})[this.game.today()];
    const left = L ? L.filter((x) => x.t && !x.d).length : 0;
    const el = $('dkTodayBadge');
    if (!el) return;
    el.textContent = left ? String(left) : '';
    el.classList.toggle('on', !!left);
  }
  openToday() {
    this.renderToday();
    $('today').classList.add('open');
  }
  closeToday() { $('today').classList.remove('open'); this.game.save(); this.updateTodayBadge(); }
  renderToday() {
    const g = this.game, s = g.s, now = new Date(), key = g.today(), hr = now.getHours();
    const L = this.todayList(key), log = s.focusLog || (s.focusLog = {}), moods = s.moods || (s.moods = {});
    const done = L.filter((x) => x.t && x.d).length, filled = L.filter((x) => x.t).length;
    const min = log[key] || 0, st = this.streak();
    if (st > (s.bestStreak || 0)) s.bestStreak = st;
    const wd = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];
    const week = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); week.push({ d, m: log[this.dayKey(d)] || 0, i }); }
    let prev = 0;
    for (let i = 13; i >= 7; i--) { const d = new Date(now); d.setDate(d.getDate() - i); prev += log[this.dayKey(d)] || 0; }
    const wsum = week.reduce((a, b) => a + b.m, 0), wmax = Math.max(60, ...week.map((w) => w.m));
    const cmp = prev ? (wsum >= prev ? `geçen haftadan ${wsum - prev} dk fazla 🌱` : `geçen hafta ${prev} dk idi`) : 'ilk haftan, güzel başlangıç';
    const evening = hr >= 18 || hr < 4;
    const head = hr < 4 ? 'Gece yarısı özeti' : hr < 11 ? 'Günaydın! Bugünün 3 işi' : hr < 18 ? 'Bugünün 3 işi' : 'Günün özeti';
    const moodK = ['😊', '🥰', '😌', '😐', '😴', '😣', '🥳', '📚'];
    const flame = st >= 7 ? '🔥🔥' : st ? '🔥' : '🕯';
    const msg = filled === 0 ? 'Küçük ve net üç iş yaz. Hepsi bitmese de olur, başlamak yeter.'
      : done === filled ? 'Hepsi bitti! Kendine bir çay ısmarla. ☕'
      : done ? `${done}/${filled} tamam, devam!` : 'Birini seç, bir odak turu başlat.';
    const ins = SET.installState(), askInst = !ins.standalone && (ins.canPrompt || ins.ios || ins.android) && Date.now() - (s.instLater || 0) > 10 * 864e5;
    $('tdBody').innerHTML = `
      <div class="td-head"><div><b>${head}</b><small>${now.getDate()} ${['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'][now.getMonth()]}</small></div>
        <div class="td-streak" title="Arka arkaya aktif gün"><span>${flame}</span><b>${st}</b><small>gün seri</small></div></div>
      ${askInst ? '<div class="td-inst"><span>📲</span><div><b>Ana ekranına ekle</b><small>Tam ekran açılır, internetsiz de çalışır.</small></div><button id="tdInst">Ekle</button><button id="tdInstX" aria-label="Sonra">✕</button></div>' : ''}
      <div class="td-body"><div class="td-c1">
      <div class="td-list">${L.map((x, i) => `<div class="td-item ${x.d ? 'done' : ''}">
          <button class="td-chk" data-chk="${i}" aria-label="Bitti">${x.d ? '✓' : ''}</button>
          <input type="text" data-t="${i}" maxlength="60" placeholder="${['En önemli iş…', 'İkinci iş…', 'Küçük bir iş…'][i]}" value="${esc(x.t)}">
          ${x.t && !x.d ? `<button class="td-go" data-go="${i}" title="Bununla odak turu başlat">⏱</button>` : ''}
        </div>`).join('')}</div>
      <p class="td-msg">${msg}</p>
      ${evening && L.some((x) => x.t && !x.d) ? '<button class="td-move" id="tdMove">Bitmeyenleri yarına aktar →</button>' : ''}
      ${evening ? `<div class="td-sum"><div><b>${min}</b><small>dk odak</small></div><div><b>${done}/${filled || 3}</b><small>iş</small></div><div><b>${(s.focus && s.focus.day === key ? s.focus.cycles : 0) || Math.round(min / 25)}</b><small>tur</small></div></div>
        <div class="td-mood"><span>Günün nasıldı?</span>${moodK.map((m) => `<button data-mood="${m}" class="${moods[key] === m ? 'on' : ''}">${m}</button>`).join('')}</div>` : ''}
      </div><div class="td-c2">
      <div class="td-week"><div class="td-wt"><b>Bu hafta ${wsum} dk</b><small>${cmp}</small></div>
        <div class="td-bars">${week.map((w) => `<div class="td-bar ${w.i === 0 ? 'now' : ''}"><em>${w.m ? w.m : ''}</em><i style="height:${Math.max(3, (w.m / wmax) * 100)}%"></i><span>${wd[w.d.getDay()]}</span></div>`).join('')}</div></div>
      <div class="td-stats"><span>🏆 En uzun seri: <b>${Math.max(st, s.bestStreak || 0)} gün</b></span><span>⏳ Toplam: <b>${Math.round(((s.focus && s.focus.total) || 0) / 60 * 10) / 10} saat</b></span>
        <button class="td-bk ${this.needBackup() ? 'warn' : ''}" id="tdBackup">💾 ${s.lastBackup ? 'Son yedek: ' + new Date(s.lastBackup).toLocaleDateString('tr-TR') : 'Henüz yedek yok · yedek al'}</button>
        <label class="td-bday">🎂 Doğum günün <input type="date" id="tdBday" value="${s.bday ? '2000-' + s.bday.split('-').map((v) => v.padStart(2, '0')).join('-') : ''}"></label></div>
      </div></div>`;
    const B = $('tdBody');
    B.querySelectorAll('[data-t]').forEach((inp) => {
      inp.oninput = () => { L[+inp.dataset.t].t = inp.value; };
      inp.onchange = () => { g.save(); this.renderToday(); };
      inp.onkeydown = (e) => { if (e.key === 'Enter') { inp.blur(); const nx = B.querySelector(`[data-t="${+inp.dataset.t + 1}"]`); if (nx) nx.focus(); } };
    });
    B.querySelectorAll('[data-chk]').forEach((b) => (b.onclick = () => {
      const x = L[+b.dataset.chk];
      if (!x.t.trim()) { B.querySelector(`[data-t="${b.dataset.chk}"]`).focus(); return; }
      x.d = !x.d;
      if (x.d && !x.paid) {
        x.paid = true;
        s.pearls += 5; s.totals.pearls += 5;
        this.toast('Bir iş bitti! +5 inci ✓', 2200);
        if (L.filter((y) => y.t).every((y) => y.d) && L.filter((y) => y.t).length === 3) {
          s.pearls += 15; s.totals.pearls += 15;
          g.journal('Günün üç işi de tamamlandı.');
          setTimeout(() => this.banner('Harika gün', 'Üç iş de bitti', 'Bugün kendine iyi davrandın. +15 inci bonus.'), 400);
        }
      }
      g.sfx.plop(); g.save(); this.renderToday(); this.updateTodayBadge();
    }));
    B.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => {
      const F = this.a.focus;
      F.st.task = L[+b.dataset.go].t;
      g.save(); this.closeToday(); this.openLaptop();
    }));
    B.querySelectorAll('[data-mood]').forEach((b) => (b.onclick = () => {
      if (moods[key] === b.dataset.mood) delete moods[key]; else moods[key] = b.dataset.mood;
      g.sfx.plop(); g.save(); this.renderToday();
    }));
    $('tdBackup').onclick = () => { this.closeToday(); this.openSheet('set'); };
    if ($('tdInst')) $('tdInst').onclick = async () => {
      if (SET.installState().canPrompt) { if (await SET.promptInstall()) this.toast('Kuruldu! Ana ekrandaki simgeden açabilirsin.', 3500); return this.renderToday(); }
      this.closeToday(); this.openSheet('set');
    };
    if ($('tdInstX')) $('tdInstX').onclick = () => { s.instLater = Date.now(); g.save(); this.renderToday(); };
    $('tdBday').onchange = (e) => {
      const v = e.target.value;
      if (!v) delete s.bday; else { const [, mm, dd] = v.split('-'); s.bday = `${+mm}-${+dd}`; this.toast('Not aldım. O gün köşen süslenecek 🎈', 2400); }
      g.save();
    };
    if ($('tdMove')) $('tdMove').onclick = () => {
      const t = new Date(now); t.setDate(t.getDate() + 1);
      const N = this.todayList(this.dayKey(t));
      for (const x of L) if (x.t && !x.d) { const slot = N.find((y) => !y.t); if (slot) { slot.t = x.t; x.t = x.t + ' →'; x.d = false; } }
      for (let i = 0; i < L.length; i++) if (L[i].t.endsWith(' →')) L[i] = { t: '', d: false };
      g.save(); this.toast('Yarının listesine eklendi. İyi dinlenmeler 🌙', 2600); this.renderToday(); this.updateTodayBadge();
    };
  }

  // ---------- Takvim ve günlük notlar ----------
  dkey(y, m, d) { return `${y}-${m + 1}-${d}`; }
  openCalendar() {
    const n = new Date();
    this.cal = { y: n.getFullYear(), m: n.getMonth(), sel: n.getDate() };
    this.renderCalendar();
    $('calendar').classList.add('open');
  }
  closeCalendar() { $('calendar').classList.remove('open'); this.game.save(); }
  renderCalendar() {
    const s = this.game.s, notes = s.notes || (s.notes = {}), moods = s.moods || (s.moods = {}), c = this.cal, n = new Date();
    const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const wdays = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const season = c.m === 11 || c.m < 2 ? 'kis' : c.m < 5 ? 'ilk' : c.m < 8 ? 'yaz' : 'son';
    const art = { kis: '☃️ ❄ ✨', ilk: '🌷 🌸 🐝', yaz: '☀️ 🍉 🌊', son: '🍂 🍁 ☕' }[season];
    const off = (new Date(c.y, c.m, 1).getDay() + 6) % 7, days = new Date(c.y, c.m + 1, 0).getDate();
    let cells = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((w) => `<span class="wd">${w}</span>`).join('');
    cells += '<span></span>'.repeat(off);
    for (let d = 1; d <= days; d++) {
      const col = (off + d - 1) % 7, k = this.dkey(c.y, c.m, d);
      const cls = [col >= 5 ? 'we' : '', d === c.sel ? 'sel' : '', notes[k] ? 'has' : '', moods[k] ? 'mood' : '',
        c.y === n.getFullYear() && c.m === n.getMonth() && d === n.getDate() ? 'today' : ''].join(' ');
      cells += `<button class="${cls}" data-d="${d}"><span>${d}</span>${moods[k] ? `<i>${moods[k]}</i>` : ''}</button>`;
    }
    const key = this.dkey(c.y, c.m, c.sel), sd = new Date(c.y, c.m, c.sel);
    const MOODS = ['😊', '🥰', '😌', '😐', '😴', '😣', '🥳', '📚'];
    const list = Object.entries(notes).filter(([k, v]) => v && k.startsWith(`${c.y}-${c.m + 1}-`) && k !== key)
      .sort((a, b) => +a[0].split('-')[2] - +b[0].split('-')[2]);
    $('calBody').className = `cal s-${season}`;
    $('calBody').innerHTML = `
      <div class="cal-l">
        <div class="cal-head"><button id="calPrev">‹</button><div class="cal-ttl"><b>${months[c.m]} ${c.y}</b><small>${art}</small></div><button id="calNext">›</button></div>
        <div class="cal-grid">${cells}</div>
        <button class="cal-today" id="calToday">Bugüne dön</button>
      </div>
      <div class="cal-r">
        <div class="cal-note"><h5>${c.sel} ${months[c.m]}, ${wdays[sd.getDay()]} <small id="calSaved"></small></h5>
          <div class="moods"><span>Günün nasıldı?</span>${MOODS.map((m) => `<button data-mood="${m}" class="${moods[key] === m ? 'on' : ''}">${m}</button>`).join('')}</div>
          <textarea id="calText" placeholder="Bu güne bir not bırak: bir hatırlatma, bir dilek, bugün neler yaptın...">${(notes[key] || '').replace(/</g, '&lt;')}</textarea></div>
        ${list.length ? `<div class="cal-list">Bu ayın diğer notları${list.map(([k, v]) => `<button data-go="${k.split('-')[2]}"><b>${k.split('-')[2]} ${months[c.m]}</b>${moods[k] || ''} ${v.slice(0, 60).replace(/</g, '&lt;')}${v.length > 60 ? '…' : ''}</button>`).join('')}</div>` : ''}
      </div>`;
    const shift = (dm) => { c.m += dm; if (c.m < 0) { c.m = 11; c.y--; } if (c.m > 11) { c.m = 0; c.y++; } c.sel = 1; this.game.sfx.page(); this.renderCalendar(); };
    $('calPrev').onclick = () => shift(-1);
    $('calNext').onclick = () => shift(1);
    $('calToday').onclick = () => { c.y = n.getFullYear(); c.m = n.getMonth(); c.sel = n.getDate(); this.renderCalendar(); };
    $('calBody').querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { c.sel = +b.dataset.d; this.game.sfx.click(); this.renderCalendar(); }));
    $('calBody').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { c.sel = +b.dataset.go; this.renderCalendar(); }));
    $('calBody').querySelectorAll('[data-mood]').forEach((b) => (b.onclick = () => {
      if (moods[key] === b.dataset.mood) delete moods[key]; else moods[key] = b.dataset.mood;
      this.game.sfx.plop();
      this.game.save();
      this.renderCalendar();
    }));
    let tmr;
    $('calText').oninput = (e) => {
      const v = e.target.value;
      if (v.trim()) notes[key] = v; else delete notes[key];
      $('calSaved').textContent = 'kaydediliyor…';
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        this.game.save();
        if ($('calSaved')) $('calSaved').textContent = 'kaydedildi ✓';
        const btn = $('calBody').querySelector(`[data-d="${c.sel}"]`);
        if (btn) btn.classList.toggle('has', !!notes[key]);
      }, 500);
    };
  }

  // ---------- Post-it düzenleyici ----------
  openNote(p, isNew) {
    this.note = p;
    this.noteNew = isNew;
    const ta = $('neText');
    ta.value = p.text || '';
    const paint = () => {
      $('nePaper').style.background = POSTIT_COLORS[p.c][0];
      $('neCols').innerHTML = POSTIT_COLORS.map((c, i) => `<button data-c="${i}" class="${p.c === i ? 'on' : ''}" style="background:${c[0]}"></button>`).join('');
      $('neCols').querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { p.c = +b.dataset.c; paint(); }));
    };
    paint();
    ta.oninput = () => { p.text = ta.value; };
    $('neOk').onclick = () => this.closeNote();
    $('neDel').onclick = () => { this.a.deleteNote(p); this.note = null; $('noteEd').classList.remove('open'); };
    $('noteEd').onclick = (e) => { if (e.target.id === 'noteEd') this.closeNote(); };
    $('noteEd').classList.add('open');
    setTimeout(() => ta.focus(), 250);
  }
  closeNote() {
    const p = this.note;
    $('noteEd').classList.remove('open');
    if (!p) return;
    p.text = $('neText').value.trim();
    this.game.save();
    if (this.noteNew) this.toast('Not hazır! Tutup sürükleyerek istediğin yere yapıştırabilirsin.', 3600);
    this.note = null;
  }

  // ---------- Beyaz tahta ----------
  openBoard() {
    const cv = $('bdCanvas'), c = cv.getContext('2d');
    const COLS = ['#2b2b2b', '#d64545', '#3f7bd9', '#2f9f6a', '#f08a24', '#e06aa8', '#8a5cd6', '#7a5a3a', '#f2c14e'];
    const SIZES = [3, 6, 12];
    const st = this.bd || (this.bd = { col: COLS[0], size: 6, erase: false, hist: [] });
    c.clearRect(0, 0, cv.width, cv.height);
    const saved = localStorage.getItem('sakinsular.board');
    if (saved) { const im = new Image(); im.onload = () => c.drawImage(im, 0, 0, cv.width, cv.height); im.src = saved; }
    st.hist = [];
    const paint = () => {
      $('bdCols').innerHTML = COLS.map((k) => `<button data-col="${k}" class="${!st.erase && st.col === k ? 'on' : ''}" style="background:${k}"></button>`).join('');
      $('bdSizes').innerHTML = SIZES.map((z) => `<button data-sz="${z}" class="${st.size === z ? 'on' : ''}"><i style="width:${z + 2}px;height:${z + 2}px"></i></button>`).join('');
      $('bdErase').classList.toggle('on', st.erase);
      $('bdPen').classList.toggle('on', !st.erase);
      $('bdSurf').classList.toggle('erase', st.erase);
      $('bdSurf').style.setProperty('--pen', st.col);
      $('bdCols').querySelectorAll('[data-col]').forEach((b) => (b.onclick = () => { st.col = b.dataset.col; st.erase = false; paint(); }));
      $('bdSizes').querySelectorAll('[data-sz]').forEach((b) => (b.onclick = () => { st.size = +b.dataset.sz; paint(); ring(null, true); }));
    };
    // fırça halkası: kalem/silgi kalınlığını gösterir
    const ring = (e, flash) => {
      const el = $('bdRing'), r = cv.getBoundingClientRect(), sr = $('bdSurf').getBoundingClientRect();
      const d = Math.max(6, (st.erase ? st.size * 4 : st.size) * (r.width / cv.width));
      el.style.width = el.style.height = d + 'px';
      el.classList.toggle('erase', st.erase);
      el.style.borderColor = st.erase ? 'rgba(60,60,60,.7)' : st.col;
      if (flash || !e) { el.style.left = r.left - sr.left + r.width / 2 + 'px'; el.style.top = r.top - sr.top + r.height / 2 + 'px'; el.classList.add('show', 'flash'); clearTimeout(this._rt); this._rt = setTimeout(() => el.classList.remove('show', 'flash'), 900); return; }
      el.style.left = e.clientX - sr.left + 'px';
      el.style.top = e.clientY - sr.top + 'px';
      el.classList.add('show');
    };
    cv.onpointerleave = () => { if (!drawing) $('bdRing').classList.remove('show'); };
    paint();
    $('bdErase').onclick = () => { st.erase = true; paint(); ring(null, true); };
    $('bdPen').onclick = () => { st.erase = false; paint(); ring(null, true); };
    $('bdUndo').onclick = () => { const last = st.hist.pop(); if (last) c.putImageData(last, 0, 0); };
    $('bdClear').onclick = () => { st.hist.push(c.getImageData(0, 0, cv.width, cv.height)); c.clearRect(0, 0, cv.width, cv.height); };
    $('bdDone').onclick = () => this.closeBoard();
    $('board').onclick = (e) => { if (e.target.id === 'board') this.closeBoard(); };
    let drawing = false, lx = 0, ly = 0;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height]; };
    cv.onpointerdown = (e) => {
      cv.setPointerCapture(e.pointerId);
      drawing = true;
      st.hist.push(c.getImageData(0, 0, cv.width, cv.height));
      if (st.hist.length > 25) st.hist.shift();
      [lx, ly] = pos(e);
      cv.onpointermove(e);
    };
    cv.onpointermove = (e) => {
      if (e.pointerType !== 'touch' || drawing) ring(e);
      if (!drawing) return;
      const [x, y] = pos(e);
      c.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
      c.strokeStyle = st.col;
      c.lineWidth = st.erase ? st.size * 4 : st.size;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(lx, ly);
      c.lineTo(x + 0.01, y);
      c.stroke();
      lx = x; ly = y;
    };
    cv.onpointerup = cv.onpointercancel = (e) => { drawing = false; if (e.pointerType === 'touch') $('bdRing').classList.remove('show'); };
    $('board').classList.add('open');
  }
  closeBoard() {
    const cv = $('bdCanvas');
    $('board').classList.remove('open');
    let blank = true;
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 3; i < d.length; i += 64) if (d[i]) { blank = false; break; }
    try {
      if (blank) localStorage.removeItem('sakinsular.board');
      else localStorage.setItem('sakinsular.board', cv.toDataURL('image/png'));
    } catch (e) { this.toast('Tahta kaydedilemedi: depolama dolu olabilir.'); }
    this.a.boardChanged();
  }

  // ---------- Şehir ve manzara ----------
  renderCity() {
    const s = this.game.s, c = s.city || (s.city = { id: 'dag', real: true, cityTime: false }), wx = this.a.wx, d = wx.data && wx.data.city === c.id ? wx.data : null;
    const now = d ? `${wxIcon(d.code, !d.isDay)} ${Math.round(d.temp)}° · ${wxName(d.code)}${d.wind != null ? ` · rüzgâr ${Math.round(d.wind)} km/sa` : ''}` : (c.real === false ? 'Gerçek hava kapalı: hava kendiliğinden değişir.' : wx.loading ? 'Hava durumu alınıyor…' : 'Hava bilgisi alınamadı, internet gelince yenilenir.');
    $('sheetBody').innerHTML = `<h3>Pencereden manzara</h3><p class="sub">Bir şehir seç: pencerendeki manzara, hava ve gün ışığı ona göre değişir.</p>
      <div class="now"><div class="now-t"><b>${esc(CITIES.find((x) => x.id === c.id)?.name || '')}</b><small>${esc(now)}</small></div></div>
      <div class="net-search"><input id="cityQ" placeholder="Şehir ya da yer ara: Rize, Mardin, Galata…" value="${esc(this.cityQ || '')}"></div>
      <div class="seg">${CITY_GROUPS.map(([k, n]) => `<button data-cg="${k}" class="${(this.cityG || 'one') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="city-grid" id="cityGrid"></div>
      <div class="slider-row"><span>Gerçek hava durumu<small class="hint">internetten, 20 dakikada bir</small></span><label class="switch"><input type="checkbox" id="cityReal" ${c.real !== false ? 'checked' : ''}><span></span></label></div>
      <div class="slider-row"><span>Şehrin kendi saati<small class="hint">kapalıysa senin saatine göre gece/gündüz</small></span><label class="switch"><input type="checkbox" id="cityTime" ${c.cityTime ? 'checked' : ''}><span></span></label></div>`;
    const fold = (t) => String(t).toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const paintGrid = () => {
      const q = fold(this.cityQ || ''), g = this.cityG || 'one';
      const list = q ? CITIES.filter((x) => fold(x.name + ' ' + x.sub).includes(q)) : CITIES.filter((x) => x.group === g || (g === 'tr' && x.id === 'istanbul'));
      if (g === 'tr' && !q) list.sort((a2, b2) => a2.name.localeCompare(b2.name, 'tr'));
      $('cityGrid').innerHTML = list.length ? list.map((x) => `<button class="city ${x.id === c.id ? 'on' : ''}" data-city="${x.id}"><canvas width="160" height="96"></canvas><b>${esc(x.name)}</b><small>${esc(x.sub)}</small></button>`).join('') : '<p class="sub">Bulunamadı.</p>';
      const io = new IntersectionObserver((ents) => ents.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        this.a.cityThumb(en.target.querySelector('canvas'), en.target.dataset.city);
      }), { root: $('sheetBody') });
      $('cityGrid').querySelectorAll('[data-city]').forEach((b) => {
        io.observe(b);
        b.onclick = () => { this.a.setCity(b.dataset.city); this.cityQ = ''; this.renderCity(); };
      });
    };
    paintGrid();
    $('cityQ').oninput = (e) => { this.cityQ = e.target.value; paintGrid(); };
    $('sheetBody').querySelectorAll('[data-cg]').forEach((b) => (b.onclick = () => { this.cityG = b.dataset.cg; this.cityQ = ''; this.renderCity(); }));
    $('cityReal').onchange = (e) => { c.real = e.target.checked; this.a.setCity(c.id); this.renderCity(); };
    $('cityTime').onchange = (e) => { c.cityTime = e.target.checked; this.game.save(); };
  }

  // ---------- Düzenle: masa, oda, pencere ----------
  unlocked(id) { const rw = REWARDS.find((x) => x.id === id); return TEST || !rw || ((this.game.s.focus && this.game.s.focus.total) || 0) >= rw.min; }
  needBackup() {
    const s = this.game.s, days = Object.keys(s.focusLog || {}).length + Object.keys(s.today3 || {}).length;
    return days >= 4 && (!s.lastBackup || Date.now() - s.lastBackup > 14 * 864e5);
  }
  settingsHtml() {
    const s = this.game.s, P = this.a.power, ins = SET.installState(), ms = SET.monthSummary(s);
    const notifOn = P && P.canNotify();
    let inst;
    if (ins.standalone) inst = '<p class="set-ok">✓ Uygulama olarak kurulu. Ana ekrandan tam ekran açılıyor.</p>';
    else if (ins.canPrompt) inst = '<p class="sub">Ana ekrana ekle: tam ekran açılır, internetsiz de çalışır, bildirimler daha düzgün gelir.</p><button class="big-btn" id="setInstall">📲 Ana ekrana kur</button>';
    else if (ins.ios) inst = `<p class="sub">iPhone/iPad'de bildirimler ve tam ekran için kurman gerekiyor:</p>
      <ol class="set-steps"><li><b>Safari</b> ile aç (başka tarayıcıda olmaz)</li><li>Alttaki <b>Paylaş</b> düğmesine dokun <span class="ios-share">⬆</span></li><li><b>Ana Ekrana Ekle</b>'yi seç, sonra <b>Ekle</b></li><li>Ana ekrandaki simgeden aç, buradan bildirimi aç</li></ol>`;
    else if (ins.android) inst = '<ol class="set-steps"><li>Tarayıcı menüsünü aç (sağ üstte <b>⋮</b>)</li><li><b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b> seçeneğine dokun</li></ol>';
    else inst = '<p class="sub">Adres çubuğunun sağındaki <b>yükle</b> simgesine (⊕) tıkla ya da tarayıcı menüsünden <b>Uygulamayı yükle</b> seçeneğini seç.</p>';
    return `<h4>📲 Ana ekrana ekle</h4>${inst}
      <h4>🔋 Pil ve ısınma</h4>
      <label class="set-row"><input type="checkbox" id="setEco" ${!P || P.prefs.eco !== false ? 'checked' : ''}><span><b>Pil dostu çizim</b><small>Eşyalar bir kez çizilir, yalnızca pencere, akvaryum ve kedi hareket eder. Telefon serin kalır. Kapatırsan yapraklar ve ışıklar da kıpırdar.</small></span></label>
      <label class="set-row"><input type="checkbox" id="setAutoDark" ${!P || P.prefs.auto ? 'checked' : ''}><span><b>İzlerken ekranı kendiliğinden karart</b><small>Pencereyi izlerken 3 dk dokunmazsan siyah saat ekranına geçer; oda çizilmez, pil çok az gider.</small></span></label>
      <h4>🔔 Kilit ekranı</h4>
      <label class="set-row"><input type="checkbox" id="setNotify" ${notifOn ? 'checked' : ''}><span><b>Kalan süreyi kilit ekranında göster</b><small>Sayaç çalışırken bildirim dakikada bir güncellenir: "18 dk kaldı · 14:25'te bitiyor". Tur bitince titreşimle haber verir.</small></span></label>
      <p class="sub">💡 Telefonu kilitleyip çalışırken radyo ya da ortam sesi açıksa tur sonu tam zamanında haber verilir. Ses kapalıysa telefon uygulamayı uyutabilir; bildirim birkaç dakika gecikebilir ama döndüğünde süre hep doğrudur.</p>
      <h4>💾 Yedek</h4>
      <p class="sub">Tüm verin (seri, notlar, işler, oda, tahta, fotoğraf) yalnızca bu cihazda duruyor. Ara sıra yedek al; telefon değiştirirken de bununla taşırsın.${s.lastBackup ? ' Son yedek: <b>' + new Date(s.lastBackup).toLocaleDateString('tr-TR') + '</b>' : ''}</p>
      <div class="row2"><button class="big-btn sm" id="setBackup">💾 Yedeği indir</button><button class="big-btn sm ghost" id="setRestore">📂 Yedekten geri yükle</button></div>
      <input type="file" id="setFile" accept=".json,application/json" hidden>
      <h4>📊 Çalışma verim</h4>
      <p class="sub">Bu ay <b>${Math.floor(ms.min / 60)} sa ${Math.round(ms.min % 60)} dk</b> odaklandın, <b>${ms.days} gün</b> çalıştın. Günlük dakikaları, biten işleri ve ruh hâlini tablo olarak indirebilirsin (Excel / Sheets açar).</p>
      <button class="big-btn sm" id="setCsv">📊 Tabloyu indir (CSV)</button>
      <h4>❓ Yardım</h4>
      <button class="big-btn sm ghost" id="setTour">👋 Kullanım turunu yeniden göster</button>`;
  }
  renderSettings() {
    $('sheetBody').innerHTML = `<h3>Ayarlar</h3>${this.settingsHtml()}`;
    this.bindSettings();
  }
  bindSettings() {
    const $ = (id) => document.getElementById(id), g = this.game, P = this.a.power;
    if ($('setInstall')) $('setInstall').onclick = async () => { const ok = await SET.promptInstall(); if (ok) this.toast('Kuruldu! Ana ekrandaki simgeden açabilirsin.', 3500); this.renderSettings(); };
    $('setEco').onchange = (e) => { P.prefs.eco = e.target.checked; g.save(); this.toast(e.target.checked ? 'Pil dostu çizim açık: cihaz daha serin kalır.' : 'Her şey canlı: yapraklar da sallanır, pil daha çok gider.', 3200); };
    $('setNotify').onchange = async (e) => { const ok = await P.enableNotify(e.target.checked); e.target.checked = ok; if (ok) this.toast('Tamam! Sayaç çalışırken kilit ekranında kalan süre görünecek.', 3500); };
    $('setAutoDark').onchange = (e) => { P.prefs.auto = e.target.checked; g.save(); };
    $('setBackup').onclick = () => { SET.exportBackup(g); this.toast('Yedek indirildi 💾 Güvenli bir yere (Drive, e-posta) koy.', 3500); this.renderSettings(); };
    $('setRestore').onclick = () => $('setFile').click();
    $('setFile').onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      try {
        const b = await SET.readBackup(f);
        const when = b.date ? new Date(b.date).toLocaleString('tr-TR') : 'bilinmeyen tarih';
        if (!confirm(`${when} tarihli yedek yüklensin mi? Bu cihazdaki şu anki verinin yerine geçecek.`)) return;
        g.noSave = true;
        SET.applyBackup(b);
        this.toast('Yedek yüklendi, yeniden açılıyor…', 2000);
        setTimeout(() => location.reload(), 900);
      } catch (err) { this.toast('Bu dosya bir yedek değil ya da bozuk.', 3500); }
    };
    $('setCsv').onclick = () => { const n = SET.exportCSV(g.s); this.toast(n ? `${n} günlük veri indirildi 📊` : 'Henüz kayıtlı çalışma günü yok.', 3000); };
    $('setTour').onclick = () => { this.closeSheet(); setTimeout(() => this.a.tour && this.a.tour.start(), 350); };
  }
  renderEdit() {
    const s = this.game.s, it = s.deskItems || {}, tab = this.editTab || 'desk';
    const ITEMS = [['lamp', '💡', 'Masa lambası'], ['mug', '🍵', 'Çay / kahve'], ['dclock', '⏰', 'Dijital saat'], ['calendar', '📅', 'Masa takvimi'], ['frame', '🖼', 'Fotoğraf çerçevesi'], ['pencup', '✏️', 'Kalemlik'], ['plantd', '🪴', 'Sukulent'], ['headphones', '🎧', 'Kulaklık'], ['books', '📚', 'Kitap yığını'], ['board', '🖍', 'Beyaz tahta']];
    let body = '';
    if (tab === 'desk') {
      body = `<p class="sub">Masanda ne dursun? Dokunarak ekle ya da kaldır.</p>
        <div class="toggles">${ITEMS.map(([k, ic, n]) => `<button class="tg ${it[k] !== false && (it[k] || k === 'board') ? 'on' : ''}" data-it="${k}"><span>${ic}</span>${n}</button>`).join('')}</div>
        <h4>Masa rengi</h4>
        <div class="swatches">${Object.entries(DESK_STYLES).map(([k, d]) => `<button data-ds="${k}" class="${(s.deskStyle || 'oak') === k ? 'on' : ''}" style="background:linear-gradient(${d.top} 0 40%, ${d.wood[1]} 40%)"><span>${d.name}</span></button>`).join('')}</div>
        <h4>Sandalye minderi</h4>
        <div class="swatches">${Object.entries(CHAIR_STYLES).map(([k, c]) => `<button data-cs="${k}" class="${(s.chairStyle || 'blush') === k ? 'on' : ''}" style="background:linear-gradient(${c[1]} 0 60%, ${c[0]} 60%)"></button>`).join('')}</div>
        <h4>Fotoğraf çerçeven</h4>
        <div class="row2"><button class="big-btn sm" id="pickPhoto">📷 Galeriden fotoğraf seç</button>${localStorage.getItem('sakinsular.photo') ? '<button class="big-btn sm ghost" id="rmPhoto">Kaldır</button>' : ''}</div>
        <p class="sub">Fotoğraf yalnızca bu cihazda, küçültülerek saklanır. Hiçbir yere gönderilmez.</p>
        <h4>Post-it notlar</h4>
        <div class="row2"><button class="big-btn sm" id="addNote">📝 Yeni not</button>${(s.postits || []).length ? `<button class="big-btn sm ghost" id="clrNotes">Hepsini kaldır (${s.postits.length})</button>` : ''}</div>`;
    } else if (tab === 'room') {
      const D = s.design || {};
      const curWall = D.wall || ROOMITEMS[s.room.style.wall].color;
      body = `<p class="sub">Odanı istediğin gibi tasarla. Değişiklikler anında görünür.</p>
        <h4>Duvar rengi</h4>
        <div class="swatches">${WALL_COLORS.map((c) => `<button data-wc="${c}" class="${curWall === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
        <h4>Duvar deseni</h4>
        <div class="patchips">${Object.entries(WALL_PATTERNS).filter(([k]) => k !== 'stars' || this.unlocked('stars')).map(([k, n]) => `<button data-wp="${k}" class="${(D.pat || 'plain') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <h4>Zemin</h4>
        <div class="swatches">${Object.entries(FLOORS).filter(([k]) => k !== 'terrazzo' || this.unlocked('terrazzo')).map(([k, f]) => `<button data-fl="${k}" class="${(D.floor || 'oak') === k ? 'on' : ''}" style="background:linear-gradient(${f[1]}, ${f[2]})"><span>${f[0]}</span></button>`).join('')}</div>
        <h4>Kitaplık</h4>
        <div class="swatches">${Object.entries(SHELF_STYLES).map(([k, f]) => `<button data-sh="${k}" class="${(D.shelf || 'walnut') === k ? 'on' : ''}" style="background:linear-gradient(${f[1]} 0 30%, ${f[3]} 30%)"><span>${f[0]}</span></button>`).join('')}</div>
        <div class="patchips">${Object.entries(SHELF_SHAPES).map(([k, n]) => `<button data-ssh="${k}" class="${(D.shelfShape || 'classic') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <h4>Perde, halı, akvaryum dolabı ve eşyalar</h4><button class="big-btn" id="goRoomShop">🛋 Oda eşyalarını aç</button>
        <h4>Hızlı ışık</h4>
        <div class="toggles">${[['floorlamp', '🛋', 'Ayaklı abajur', s.room.lampOn], ['pendant', '💡', 'Tavan lambası', s.room.pendantOn !== false], ['candles', '🕯', 'Mumlar', s.room.candlesOn !== false], ['desklamp', '🔆', 'Masa lambası', s.desk && s.desk.lamp]].map(([k, ic, n, on]) => `<button class="tg ${on ? 'on' : ''}" data-light="${k}"><span>${ic}</span>${n}</button>`).join('')}</div>`;
    } else if (tab === 'rew') {
      const D = s.design || {}, tot = (s.focus && s.focus.total) || 0;
      const nx = REWARDS.find((rw) => tot < rw.min);
      body = `<p class="sub">Odaklandıkça köşen güzelleşir. Toplam odak: <b>${Math.floor(tot / 60)} sa ${tot % 60} dk</b>${nx && !TEST ? ` · sıradaki ödüle ${nx.min - tot} dk` : ''}</p>
        <div class="rw-list">${REWARDS.map((rw) => { const ok = this.unlocked(rw.id); return `<div class="rw ${ok ? 'ok' : ''}"><span class="rw-i">${ok ? rw.ico : '🔒'}</span><div><b>${rw.name}</b><small>${rw.desc}</small>${ok ? '' : `<em><i style="width:${Math.min(100, (tot / rw.min) * 100)}%"></i></em><small>${Math.floor(rw.min / 60)} saat odak</small>`}</div></div>`; }).join('')}</div>
        ${this.unlocked('coats') ? `<h4>Kedinin rengi</h4><div class="swatches">${Object.entries(CAT_COATS).map(([k, c]) => `<button data-coat="${k}" class="${(D.catCoat || 'tabby') === k ? 'on' : ''}" style="background:linear-gradient(135deg, ${c[1]} 0 55%, ${c[3]} 55%)"><span>${c[0]}</span></button>`).join('')}</div>` : ''}
        ${this.unlocked('collar') ? `<h4>Tasma</h4><div class="swatches">${COLLARS.map((c, i) => `<button data-collar="${i}" class="${D.collar === i ? 'on' : ''}" style="background:${c}"></button>`).join('')}<button data-collar="-1" class="${D.collar == null ? 'on' : ''}"><span>Yok</span></button></div>` : ''}
        ${this.unlocked('moon') ? `<div class="toggles"><button class="tg ${D.moon ? 'on' : ''}" data-moon="1"><span>🌕</span>Ay lambası</button></div>` : ''}
        ${this.unlocked('stars') || this.unlocked('terrazzo') ? '<p class="sub">Yıldızlı duvar ve terrazzo zemin: Oda sekmesinde.</p>' : ''}`;
    }
    $('sheetBody').innerHTML = `<h3>Odam</h3>
      <div class="tabs">${[['desk', '🖥 Masa'], ['room', '🎨 Oda'], ['win', '🏙 Manzara'], ['rew', '🏆 Ödüller']].map(([k, n]) => `<button data-et="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>${body}`;
    $('sheetBody').querySelectorAll('[data-et]').forEach((b) => (b.onclick = () => { if (b.dataset.et === 'win') return this.openSheet('city'); this.editTab = b.dataset.et; this.renderEdit(); }));
    $('sheetBody').querySelectorAll('[data-it]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.it;
      const on = it[k] !== false && (it[k] || k === 'board');
      it[k] = !on;
      s.deskItems = it;
      this.game.sfx.click();
      this.game.save();
      this.renderEdit();
    }));
    $('sheetBody').querySelectorAll('[data-ds]').forEach((b) => (b.onclick = () => { s.deskStyle = b.dataset.ds; this.game.sfx.click(); this.game.save(); this.renderEdit(); }));
    $('sheetBody').querySelectorAll('[data-cs]').forEach((b) => (b.onclick = () => { s.chairStyle = b.dataset.cs; this.game.sfx.click(); this.game.save(); this.renderEdit(); }));
    const des = (k, v) => { s.design = { ...(s.design || {}), [k]: v }; this.game.sfx.click(); this.game.save(); this.renderEdit(); };
    $('sheetBody').querySelectorAll('[data-wc]').forEach((b) => (b.onclick = () => des('wall', b.dataset.wc)));
    $('sheetBody').querySelectorAll('[data-wp]').forEach((b) => (b.onclick = () => des('pat', b.dataset.wp)));
    $('sheetBody').querySelectorAll('[data-fl]').forEach((b) => (b.onclick = () => des('floor', b.dataset.fl)));
    $('sheetBody').querySelectorAll('[data-sh]').forEach((b) => (b.onclick = () => des('shelf', b.dataset.sh)));
    $('sheetBody').querySelectorAll('[data-ssh]').forEach((b) => (b.onclick = () => des('shelfShape', b.dataset.ssh)));
    $('sheetBody').querySelectorAll('[data-coat]').forEach((b) => (b.onclick = () => des('catCoat', b.dataset.coat)));
    $('sheetBody').querySelectorAll('[data-collar]').forEach((b) => (b.onclick = () => des('collar', +b.dataset.collar < 0 ? null : +b.dataset.collar)));
    $('sheetBody').querySelectorAll('[data-moon]').forEach((b) => (b.onclick = () => des('moon', !(s.design || {}).moon)));
    $('sheetBody').querySelectorAll('[data-light]').forEach((b) => (b.onclick = () => { this.a.light(b.dataset.light); this.renderEdit(); }));
    const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    on('pickPhoto', () => this.a.pickPhoto());
    on('rmPhoto', () => { this.a.removePhoto(); this.renderEdit(); });
    on('addNote', () => { this.closeSheet(); this.a.newNote(); });
    on('clrNotes', () => { if (confirm('Tüm post-it notlar kaldırılsın mı?')) { s.postits = []; this.game.save(); this.renderEdit(); } });
    on('goRoomShop', () => { this.shopTab = 'room'; this.openSheet('shop'); });
  }

  // ---------- Bildirimler ----------
  toast(text, ms = 2800) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    $('toasts').appendChild(el);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 600);
  }

  banner(step, title, text) {
    $('bannerStep').textContent = step;
    $('bannerTitle').textContent = title;
    $('bannerText').textContent = text;
    const b = $('banner');
    b.classList.add('on');
    clearTimeout(this._bn);
    this._bn = setTimeout(() => b.classList.remove('on'), 4000);
  }

  fishCard(f) {
    const el = $('fishCard');
    const pct = (v) => Math.round(v * 100) + '%';
    const [lo, hi] = f.sp.temp;
    let mood = f.happy > 0.75 ? 'Çok mutlu' : f.happy > 0.5 ? 'Keyfi yerinde' : f.happy > 0.3 ? 'Biraz huzursuz' : 'Mutsuz';
    if (f.sick > 0.08) mood = 'Hasta · beyaz benek';
    else if (f.gasp) mood = 'Hava yutuyor!';
    else if (f.tempFit < 0.6) mood = this.game.s.water.T < lo ? 'Üşüyor' : 'Çok sıcak';
    else if (f.hunger > 0.7) mood = 'Acıkmış';
    el.innerHTML = `<b>${f.name}</b><small>${f.sp.name} · ${f.stageName} · ${lo}–${hi}°C</small>
      <div class="row"><span>Tokluk ${pct(1 - f.hunger)}</span><span>Mutluluk ${pct(f.happy)}</span></div><div class="mood">${mood}</div>`;
    el.classList.add('on');
    clearTimeout(this._fc);
    this._fc = setTimeout(() => el.classList.remove('on'), 3000);
  }
}

// ---------- Küçük resimler ----------
export function drawSpeciesThumb(ctx, it, w, h) {
  if (it.kind === 'jelly') { ctx.translate(w / 2, h * 0.4); drawJelly(ctx, it, Math.min(44, h * 0.6), 1.2, 0, 0, false); return; }
  if (it.kind === 'snail') { ctx.translate(w / 2, h / 2 + 4); drawSnail(ctx, it, h * 0.6, 0); return; }
  if (it.kind === 'shrimp') { ctx.translate(w / 2 - 6, h / 2 + 6); drawShrimp(ctx, it, h * 0.7, 0); return; }
  const tall = it.longFins || it.tail === 'veil' ? 2.4 : 1.35;
  const L = Math.min(w * 0.5, (h * 0.62) / (it.bodyH * tall));
  ctx.translate(w / 2 + L * 0.12, h / 2);
  drawFishShape(ctx, it, L, 0.6, 0.3, 0, 0, false);
  if (it.glow) drawFishShape(ctx, it, L, 0.6, 0.3, 0, 0.5, true);
}

function drawStyleThumb(ctx, key, it, w, h) {
  if (it.cat === 'substrate') {
    const g = ctx.createLinearGradient(0, h * 0.4, 0, h);
    g.addColorStop(0, it.c[0]);
    g.addColorStop(1, it.c[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.35, w, h);
    const cols = it.pebbles ? ['#d98c6a', '#7fa8c9', '#e6d58a', '#9bc49a', '#f1efe8'] : ['rgba(255,255,255,0.3)', 'rgba(0,0,0,0.2)'];
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.ellipse((i * 37) % w, h * 0.45 + ((i * 13) % (h * 0.5)), it.pebbles ? 4 : 1.5, it.pebbles ? 3 : 1, 0, 0, 6.3);
      ctx.fill();
    }
  } else {
    const c = { bg_clear: ['rgba(150,230,225,0.3)', 'rgba(20,90,110,0.4)'], bg_black: ['#1a2a2e', '#030607'], bg_blue: ['#5fc6f0', '#0b3a78'], bg_plants: ['#2f6b55', '#0d2e2a'] }[key];
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, c[0]);
    g.addColorStop(1, c[1]);
    ctx.fillStyle = g;
    ctx.fillRect(w * 0.15, 6, w * 0.7, h - 12);
    if (key === 'bg_plants') {
      ctx.strokeStyle = 'rgba(120,200,140,0.5)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.2 + i * w * 0.09, h - 6);
        ctx.quadraticCurveTo(w * 0.22 + i * w * 0.09, h * 0.5, w * 0.2 + i * w * 0.09 + 6, h * 0.2);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.strokeRect(w * 0.15, 6, w * 0.7, h - 12);
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawEquipThumb(ctx, key, w, h) {
  const cx = w / 2, cy = h / 2;
  ctx.lineCap = 'round';
  switch (key) {
    case 'air':
      ctx.fillStyle = '#e8e6e0'; rr(ctx, cx - 26, cy, 52, 22, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,240,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 20, cy + 4); ctx.quadraticCurveTo(cx + 40, cy - 30, cx + 10, cy - 28); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx - 10 + i * 4, cy - 10 - i * 7, 3, 0, 6.3); ctx.stroke(); }
      break;
    case 'sponge':
      ctx.fillStyle = '#3f4448'; rr(ctx, cx - 16, cy - 20, 32, 40, 8); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(cx - 18, cy + 18, 36, 7);
      ctx.fillStyle = 'rgba(220,240,240,0.6)'; ctx.fillRect(cx - 3, cy - 34, 6, 16);
      break;
    case 'hob':
      ctx.fillStyle = '#2c3136'; rr(ctx, cx - 30, cy - 24, 60, 36, 6); ctx.fill();
      ctx.fillStyle = 'rgba(200,240,255,0.6)'; ctx.beginPath(); ctx.moveTo(cx - 30, cy - 10); ctx.quadraticCurveTo(cx - 42, cy, cx - 44, cy + 28); ctx.lineTo(cx - 36, cy + 28); ctx.fill();
      ctx.fillStyle = '#7dff9a'; ctx.beginPath(); ctx.arc(cx + 20, cy - 14, 3, 0, 6.3); ctx.fill();
      break;
    case 'canister':
      ctx.fillStyle = '#34383f'; rr(ctx, cx - 20, cy - 22, 40, 50, 8); ctx.fill();
      ctx.fillStyle = '#5c86b8'; rr(ctx, cx - 22, cy - 28, 44, 10, 4); ctx.fill();
      ctx.strokeStyle = '#3a5a55'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 8, cy - 28); ctx.lineTo(cx - 8, cy - 36); ctx.moveTo(cx + 8, cy - 28); ctx.lineTo(cx + 8, cy - 36); ctx.stroke();
      break;
    case 'sump':
      ctx.fillStyle = 'rgba(180,220,230,0.35)'; ctx.fillRect(cx - 40, cy - 14, 80, 36);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.strokeRect(cx - 40, cy - 14, 80, 36);
      ctx.beginPath(); ctx.moveTo(cx - 14, cy - 14); ctx.lineTo(cx - 14, cy + 22); ctx.moveTo(cx + 12, cy - 14); ctx.lineTo(cx + 12, cy + 22); ctx.stroke();
      ctx.fillStyle = '#2c3136'; ctx.fillRect(cx - 34, cy - 30, 14, 26);
      break;
    case 'heater':
      ctx.strokeStyle = 'rgba(220,240,240,0.8)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(cx - 20, cy - 22); ctx.lineTo(cx + 18, cy + 22); ctx.stroke();
      ctx.strokeStyle = '#555'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 14, cy - 14); ctx.lineTo(cx + 14, cy + 18); ctx.stroke();
      ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.arc(cx - 22, cy - 26, 4, 0, 6.3); ctx.fill();
      break;
    case 'hanglight':
      ctx.strokeStyle = '#666'; ctx.lineWidth = 1;
      for (const mx of [cx - 28, cx + 28]) {
        ctx.beginPath(); ctx.moveTo(mx - 10, cy - 8); ctx.lineTo(mx, 2); ctx.lineTo(mx + 10, cy - 8); ctx.stroke();
        const g = ctx.createLinearGradient(0, cy, 0, h);
        g.addColorStop(0, 'rgba(225,238,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mx - 20, cy - 2); ctx.lineTo(mx + 20, cy - 2); ctx.lineTo(mx + 30, h); ctx.lineTo(mx - 30, h); ctx.fill();
        ctx.fillStyle = '#26292d'; rr(ctx, mx - 22, cy - 10, 44, 9, 4); ctx.fill();
      }
      break;
    case 'optiwhite':
      ctx.fillStyle = 'rgba(160,225,230,0.35)'; ctx.fillRect(cx - 40, cy - 22, 80, 46);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2; ctx.strokeRect(cx - 40, cy - 22, 80, 46);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(cx - 30, cy - 22); ctx.lineTo(cx - 18, cy - 22); ctx.lineTo(cx - 34, cy + 24); ctx.lineTo(cx - 40, cy + 24); ctx.fill();
      break;
    case 'moonlight':
      ctx.fillStyle = '#20314f'; rr(ctx, cx - 40, cy - 22, 80, 46, 6); ctx.fill();
      ctx.fillStyle = 'rgba(140,170,255,0.35)'; ctx.fillRect(cx - 40, cy - 12, 80, 36);
      ctx.fillStyle = '#e8eeff'; ctx.beginPath(); ctx.arc(cx + 18, cy - 4, 9, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#20314f'; ctx.beginPath(); ctx.arc(cx + 22, cy - 7, 8, 0, 6.3); ctx.fill();
      break;
    case 'smart':
      ctx.fillStyle = '#15191d'; rr(ctx, cx - 34, cy - 22, 68, 44, 6); ctx.fill();
      ctx.fillStyle = '#0c2a33'; rr(ctx, cx - 30, cy - 18, 60, 36, 4); ctx.fill();
      ctx.strokeStyle = '#8ff0dc'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i <= 10; i++) { const x = cx - 24 + i * 4.8, y = cy + 6 - Math.sin(i * 0.8) * 6; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.fillStyle = '#ffd08a'; ctx.fillRect(cx - 24, cy - 12, 18, 3);
      break;
    case 'light':
    case 'prolight': {
      const g = ctx.createLinearGradient(0, cy - 4, 0, h);
      g.addColorStop(0, key === 'prolight' ? 'rgba(230,240,255,0.7)' : 'rgba(255,240,200,0.6)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 46, cy - 6); ctx.lineTo(cx + 46, cy - 6); ctx.lineTo(cx + 60, h); ctx.lineTo(cx - 60, h); ctx.fill();
      ctx.fillStyle = '#2b2f33'; rr(ctx, cx - 50, cy - 16, 100, 12, 5); ctx.fill();
      break;
    }
    case 'feeder':
      ctx.fillStyle = '#e9e6de'; rr(ctx, cx - 22, cy - 22, 44, 40, 8); ctx.fill();
      ctx.fillStyle = 'rgba(200,140,80,0.85)'; ctx.beginPath(); ctx.arc(cx, cy - 2, 12, 0, 6.3); ctx.fill();
      break;
    case 'wave':
      ctx.fillStyle = '#1e2226'; ctx.beginPath(); ctx.arc(cx - 10, cy, 18, 0, 6.3); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const a = i * 2.1; ctx.beginPath(); ctx.moveTo(cx - 10, cy); ctx.lineTo(cx - 10 + Math.cos(a) * 13, cy + Math.sin(a) * 13); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(200,240,255,0.6)';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx + 14, cy - 10 + i * 10); ctx.quadraticCurveTo(cx + 28, cy - 16 + i * 10, cx + 42, cy - 10 + i * 10); ctx.stroke(); }
      break;
  }
}
