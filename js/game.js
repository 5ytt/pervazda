// Oyun durumu ve simülasyon: su kimyası, sıcaklık, oksijen, yosun, kir, bakım, ekonomi.
import { TANKS, SPECIES, DECOR, EQUIP, STYLES, ROOMITEMS, NAMES } from './data.js';
import { Fish } from './fish.js';
import { ALG_W, ALG_H } from './tank.js';
import { TAU, clamp, rand, pick, lerp, seeded } from './util.js';

const DAILY = [
  { id: 'feed', text: 'Balıklarını 10 kez besle', key: 'feeds', target: 10, reward: 15 },
  { id: 'pearls', text: '40 inci topla', key: 'pearls', target: 40, reward: 15 },
  { id: 'wipe', text: 'Camdaki yosunu sil', key: 'wiped', target: 6, reward: 12 },
  { id: 'water', text: 'Bir su değişimi yap', key: 'waterChanges', target: 1, reward: 20 },
  { id: 'read', text: 'Kitaplıktan 3 sayfa oku', key: 'pages', target: 3, reward: 10 },
  { id: 'zen', text: 'İzleme modunda 1 dakika dinlen', key: 'zenSec', target: 60, reward: 12 },
  { id: 'radio', text: 'Radyo açıkken 3 dakika geçir', key: 'radioSec', target: 180, reward: 10 },
  { id: 'cat', text: 'Kediyi 3 kez sev', key: 'catPets', target: 3, reward: 10, need: (s) => s.room.objs.cat },
  { id: 'happy', text: 'Mutluluğu %80 üstüne çıkar', key: 'happyNow', target: 80, reward: 15 },
  { id: 'filter', text: 'Filtre süngerini durula', key: 'filterCleans', target: 1, reward: 15, need: (s) => s.equip.on.filter },
];

export const TEST = new URLSearchParams(location.search).has('test');
const SAVE_KEY = TEST ? 'sakinsular.test2' : 'sakinsular.v2';
const TAP_TEMP = 19;

export class Game {
  constructor(tank, ui, sfx) {
    this.tank = tank;
    this.ui = ui;
    this.sfx = sfx;
    this.food = [];
    this.pearlsLive = [];
    this.flying = [];
    this.schools = {};
    this.trans = null;
    this.happyAvg = 0.7;
    this.saveT = 0;
    this.tool = 'feed';
    this.ptr = null;
    this.drained = 0;
    this.filterProg = 0;
    this.feederT = 60;
    this.dirtT = 0;
    this.toScreen = (x, y) => ({ x, y });
    const r = seeded(5);
    this.algNoise = Array.from({ length: ALG_W * ALG_H }, (_, i) => {
      const j = (i / ALG_W) | 0;
      return (0.3 + r() * 1.2) * (0.6 + (j / ALG_H) * 0.8);
    });
  }

  // ---------- Kayıt ----------
  fresh() {
    this.s = {
      v: 2, pearls: 20, stage: 0,
      fish: [], decor: [],
      equip: { owned: [], on: {} },
      style: { substrate: 'sub_sand', backdrop: 'bg_clear' }, styleOwned: ['sub_sand', 'bg_clear'],
      room: {
        owned: ['wall_sage', 'stand_oak', 'cab_classic', 'curtain_linen', 'rug_none'],
        style: { wall: 'wall_sage', stand: 'stand_oak', cabinet: 'cab_classic', curtain: 'curtain_linen', rug: 'rug_none' },
        objs: {}, curtainOpen: true, lampOn: false,
      },
      tankLight: true,
      water: { P: 0.08, L: 1, T: 21, O: 0.7, filterH: 1 },
      algae: new Array(ALG_W * ALG_H).fill(0),
      dirt: [],
      stats: { feeds: 0, pearls: 0, waterChanges: 0, wiped: 0, filterCleans: 0, done: [] },
      totals: { pearls: 0, feeds: 0, waterChanges: 0, babies: 0 },
      discovered: [], journal: [], hints: {}, read: {},
      radio: { on: true, ch: 0, vol: 0.55 }, sfx: true,
      lastSeen: Date.now(),
    };
    this.fish = [];
    this.addFish('goldfish', true);
    this.journal('Yeni bir başlangıç: küçük bir fanus ve ' + this.fish[0].name + ' adında bir Japon balığı.');
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return this.fresh(), false;
      this.s = JSON.parse(raw);
      if (this.s.v !== 2) return this.fresh(), false;
      const rm = this.s.room;
      if (!rm.style.cabinet) { rm.style.cabinet = 'cab_classic'; rm.owned.push('cab_classic'); }
      this.fish = this.s.fish.map((d) => new Fish({ ...d, born: 1 }));
      this.offline();
      return true;
    } catch (e) {
      console.warn('Kayıt okunamadı', e);
      this.fresh();
      return false;
    }
  }

  save() {
    this.s.fish = this.fish.map((f) => f.serialize());
    this.s.lastSeen = Date.now();
    if (this.noSave) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch (e) {}
  }

  offline() {
    const sec = clamp((Date.now() - (this.s.lastSeen || Date.now())) / 1000, 0, 8 * 3600);
    if (sec < 60) return;
    const s = this.s;
    let earn = 0;
    for (const f of this.fish) earn += (f.sp.value / 20) * sec * 1.0 * (0.5 + f.happy * 0.5);
    earn = Math.floor(earn);
    const fed = s.equip.on.feeder;
    for (const f of this.fish) f.hunger = clamp(f.hunger + sec * (fed ? 0.0008 : 0.0035), 0, 0.85);
    s.water.P = clamp(s.water.P + sec * 0.0001, 0, Math.max(s.water.P, 0.4));
    s.water.filterH = clamp(s.water.filterH - sec * 0.00012, 0.35, 1);
    for (let i = 0; i < s.algae.length; i++) s.algae[i] = Math.min(Math.max(s.algae[i], 0.3), s.algae[i] + sec * 0.00008 * this.algNoise[i]);
    if (earn > 0) {
      s.pearls += earn;
      s.totals.pearls += earn;
      this.pendingWelcome = `Sen yokken balıkların ${earn} inci biriktirdi.`;
    }
  }

  journal(text) {
    const d = new Date();
    this.s.journal.push({ d: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), text });
    if (this.s.journal.length > 120) this.s.journal.shift();
  }

  // ---------- Yardımcılar ----------
  get stage() { return TANKS[this.s.stage]; }
  get bounds() { return this.tank.bounds; }
  get k() { return 1; }
  get oxygen() { return this.s.water.O; }
  isFinal() { return this.s.stage >= TANKS.length - 1; }

  speciesCount() { return new Set(this.fish.map((f) => f.type)).size; }
  decorTag(tag) { return this.s.decor.filter((d) => DECOR[d.type].tag === tag).length; }
  bioload() {
    const cap = this.stage.capFish * 0.8;
    return this.fish.reduce((a, f) => a + (f.sp.load || 1) * f.size, 0) / cap;
  }
  algaeAvg() { let a = 0; for (const v of this.s.algae) a += v; return a / this.s.algae.length; }
  lightOn() { return !!(this.s.equip.on.light && this.s.tankLight); }
  lightPower() { return this.lightOn() ? EQUIP[this.s.equip.on.light].power : 0; }

  metric(name) {
    const st = this.s.stats, on = this.s.equip.on;
    switch (name) {
      case 'feeds': return st.feeds;
      case 'pearls': return st.pearls;
      case 'waterChanges': return st.waterChanges;
      case 'wiped': return Math.floor(st.wiped);
      case 'filterCleans': return st.filterCleans;
      case 'fish': return this.fish.length;
      case 'decor': return this.s.decor.length;
      case 'plants': return on.light ? this.decorTag('plant') : 0;
      case 'species': return this.speciesCount();
      case 'happy': return Math.round(this.happyAvg * 100);
      case 'coral': return this.decorTag('coral');
      case 'jelly': return this.fish.filter((f) => f.jelly).length;
      case 'discovered': return this.s.discovered.length;
      case 'filter': return on.filter ? 1 : 0;
      case 'heater': return on.heater ? 1 : 0;
      case 'wave': return on.wave ? 1 : 0;
    }
    return 0;
  }

  goals() {
    const done = this.s.stats.done;
    return this.stage.goals.map((g, i) => {
      const target = g.metric === 'discovered' ? Object.keys(SPECIES).length : g.target;
      const cur = this.metric(g.metric);
      if (cur >= target && !done[i]) { done[i] = true; this.sfx.chime(0.6); }
      return { text: g.text, cur: Math.min(cur, target), target, done: !!done[i] };
    });
  }
  goalsDone() { return this.goals().every((g) => g.done); }
  canUpgrade() { return !this.isFinal() && (TEST || this.goalsDone()) && this.s.pearls >= this.stage.cost && !this.trans; }

  hint(key, text, delay = 0) {
    if (this.s.hints[key]) return;
    this.s.hints[key] = 1;
    setTimeout(() => this.ui.toast(text, 5200), delay);
  }

  // ---------- Satın alma ----------
  addFish(type, silent = false) {
    const f = new Fish({ sp: type, name: pick(NAMES), u: rand(0.25, 0.75), v: silent ? rand(0.3, 0.6) : 0.02, hunger: 0.25, happy: 0.7, born: silent ? 1 : 0, grow: silent ? 0.85 : rand(0.6, 0.75) });
    if (SPECIES[type].kind === 'shrimp') f.v = 1;
    this.fish.push(f);
    if (!this.s.discovered.includes(type)) this.s.discovered.push(type);
    return f;
  }

  pay(price) {
    if (TEST) return true;
    if (this.s.pearls < price) return false;
    this.s.pearls -= price;
    return true;
  }

  buyFish(type) {
    const sp = SPECIES[type];
    if (!TEST && sp.stage > this.s.stage) return `${TANKS[sp.stage].name} ile açılır.`;
    if (this.fish.length >= this.stage.capFish) return 'Akvaryum dolu. Daha büyüğüne geçmen gerek.';
    if (!this.pay(sp.price)) return 'Yeterli incin yok.';
    const f = this.addFish(type);
    this.sfx.plop();
    for (let i = 0; i < 6; i++) this.tank.addBubble(this.tank.T.x + this.tank.T.w * f.u + rand(-10, 10), this.tank.surfY + 6, rand(1.5, 3.5));
    this.ui.toast(`${f.name} aramıza katıldı · ${sp.name}`);
    this.journal(`${f.name} (${sp.name}) akvaryuma katıldı.`);
    const [lo, hi] = sp.temp;
    if (this.s.water.T < lo - 1) this.hint('cold_' + type, `${sp.name} için su biraz soğuk (${lo}–${hi}°C). Bir ısıtıcı iyi gelir.`, 1500);
    this.save();
    return null;
  }

  buyDecor(type) {
    const d = DECOR[type];
    if (!TEST && d.stage > this.s.stage) return `${TANKS[d.stage].name} ile açılır.`;
    if (this.s.decor.length >= this.stage.capDecor) return 'Süs alanı dolu.';
    if (!this.pay(d.price)) return 'Yeterli incin yok.';
    let best = 0.5, bestD = -1;
    for (let i = 0; i < 16; i++) {
      const u = rand(0.04, 0.96);
      const m = this.s.decor.reduce((a, o) => Math.min(a, Math.abs(o.u - u)), 1);
      if (m > bestD) { bestD = m; best = u; }
    }
    this.s.decor.push({ type, u: best, z: rand(0.05, 1), s: rand(0.85, 1.15), seed: (Math.random() * 1e9) | 0, g: d.tag === 'plant' ? 0.7 : 1 });
    this.s.decor.sort((a, b) => a.z - b.z);
    this.sfx.chime(0.5);
    this.ui.toast(`${d.name} yerleştirildi`);
    if (d.tag === 'plant' && !this.lightOn() && this.s.stage > 0) this.hint('plantlight', 'Bitkiler ışıkla büyür. LED aydınlatma takmayı düşün.', 1500);
    this.save();
    return null;
  }

  removeDecor(type) {
    const i = this.s.decor.findIndex((d) => d.type === type);
    if (i >= 0) this.s.decor.splice(i, 1);
  }

  buyStyle(id) {
    const st = STYLES[id];
    if (!TEST && st.stage > this.s.stage) return `${TANKS[st.stage].name} ile açılır.`;
    if (this.s.stage === 0 && st.cat === 'backdrop') return 'Fanusa arka fon takılmaz.';
    if (!this.s.styleOwned.includes(id)) {
      if (!this.pay(st.price)) return 'Yeterli incin yok.';
      this.s.styleOwned.push(id);
    }
    this.s.style[st.cat] = id;
    this.sfx.chime(0.4);
    this.save();
    return null;
  }

  buyEquip(id) {
    const e = EQUIP[id];
    const on = this.s.equip.on;
    if (!this.stage.slots.includes(e.slot)) return this.s.stage === 0 ? 'Fanusa bu ekipman takılmaz. Akvaryuma geçince açılır.' : 'Bu akvaryuma takılamaz.';
    if (!TEST && e.stage > this.s.stage) return `${TANKS[e.stage].name} ile açılır.`;
    if (!this.s.equip.owned.includes(id)) {
      if (!this.pay(e.price)) return 'Yeterli incin yok.';
      this.s.equip.owned.push(id);
      on[e.slot] = id;
      this.ui.toast(`${e.name} takıldı`);
      this.journal(`${e.name} takıldı.`);
      if (e.slot === 'filter') this.s.water.filterH = 1;
    } else {
      on[e.slot] = on[e.slot] === id ? null : id;
      this.ui.toast(on[e.slot] ? `${e.name} takıldı` : `${e.name} çıkarıldı`);
    }
    this.sfx.plop();
    this.save();
    return null;
  }

  buyRoom(id) {
    const it = ROOMITEMS[id], r = this.s.room;
    if (!TEST && it.stage > this.s.stage) return `${TANKS[it.stage].name} ile açılır.`;
    if (!r.owned.includes(id)) {
      if (!this.pay(it.price)) return 'Yeterli incin yok.';
      r.owned.push(id);
      if (it.cat === 'obj') this.journal(`Odaya yeni bir eşya: ${it.name}.`);
      if (it.cat === 'obj') r.objs[id] = true;
    } else if (it.cat === 'obj') {
      r.objs[id] = !r.objs[id];
    }
    if (it.cat !== 'obj') { r.style[it.cat] = id; if (it.cat === 'wall' && this.s.design) delete this.s.design.wall; }
    this.sfx.chime(0.4);
    this.save();
    return null;
  }

  tally(key, n) { this.s.totals[key] = (this.s.totals[key] || 0) + n; }

  // ---------- Günlük görevler ----------
  today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  ensureDaily() {
    const s = this.s, day = this.today();
    if (s.daily && s.daily.day === day) return;
    const r = seeded([...day].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
    const pool = DAILY.filter((d) => !d.need || d.need(s));
    const picked = [];
    while (picked.length < 3 && pool.length) picked.push(pool.splice((r() * pool.length) | 0, 1)[0].id);
    const base = {};
    for (const id of picked) { const d = DAILY.find((x) => x.id === id); base[d.key] = s.totals[d.key] || 0; }
    s.daily = { day, base, tasks: picked.map((id) => ({ id, claimed: false, hit: false })) };
  }
  dailies() {
    this.ensureDaily();
    const s = this.s, mult = 1 + s.stage * 0.6;
    return s.daily.tasks.map((t, i) => {
      const d = DAILY.find((x) => x.id === t.id);
      let cur = d.key === 'happyNow' ? Math.round(this.happyAvg * 100) : Math.floor((s.totals[d.key] || 0) - (s.daily.base[d.key] || 0));
      if (cur >= d.target) t.hit = true;
      if (t.hit) cur = d.target;
      return { i, text: d.text, cur: Math.max(0, Math.min(cur, d.target)), target: d.target, done: t.hit, claimed: t.claimed, reward: Math.round(d.reward * mult) };
    });
  }
  claimDaily(i) {
    const d = this.dailies()[i];
    if (!d || !d.done || d.claimed) return false;
    this.s.daily.tasks[i].claimed = true;
    this.s.pearls += d.reward;
    this.s.totals.pearls += d.reward;
    this.sfx.chime(1.1);
    this.ui.bump();
    this.ui.toast(`Günlük görev tamam · +${d.reward} inci`);
    if (this.s.daily.tasks.every((t) => t.claimed)) this.journal('Bugünün bütün görevleri tamamlandı.');
    this.save();
    return true;
  }

  // ---------- Hastalık ----------
  stressOf(f) {
    const w = this.s.water;
    return (w.P > 0.45 ? 1 : 0) + (f.tempFit < 0.6 ? 1 : 0) + (w.O < 0.35 ? 1 : 0) + (this.bioload() > 1 ? 1 : 0) + (f.hunger > 0.9 ? 0.5 : 0);
  }
  sickCheck() {
    const sickN = this.fish.filter((f) => f.sick > 0.1).length;
    for (const f of this.fish) {
      if (f.sp.kind || f.sick > 0) continue;
      const chance = 0.05 * this.stressOf(f) * (1.2 - f.happy) + (sickN ? 0.025 : 0);
      if (Math.random() < chance) {
        f.sick = 0.15;
        this.ui.toast(`${f.name} hasta görünüyor: pullarında beyaz benekler var.`, 4200);
        this.journal(`${f.name} (${f.sp.name}) beyaz benek hastalığına yakalandı.`);
        this.hint('sick', 'Beyaz benek bulaşıcıdır. Bakım → İlaç ile tedavi et. Temiz ve ılık su (27°C üstü) de iyileşmeyi hızlandırır.', 1200);
      }
    }
  }
  useMed() {
    const s = this.s;
    if (s.medT > 20) { this.ui.toast(`İlaç hâlâ etkili · ${Math.ceil(s.medT)} sn`); return; }
    if (!this.pay(15)) { this.ui.toast('İlaç için 15 inci gerekli.'); return; }
    s.medT = 150;
    this.sfx.bubbles();
    this.ui.toast('Birkaç damla ilaç eklendi. Su hafifçe maviye döndü.');
    if (this.fish.some((f) => f.sp.kind === 'shrimp' || f.sp.kind === 'snail')) this.hint('medinv', 'Karides ve salyangozlar ilaca hassastır. Tedavi sürerken biraz huzursuz olurlar.', 900);
    this.journal('Akvaryuma hastalık ilacı eklendi.');
  }

  // ---------- Üreme ----------
  tryBreed() {
    const s = this.s, w = s.water;
    if (this.trans || this.fish.length >= this.stage.capFish) return;
    if (w.P > 0.35 || w.O < 0.45 || this.bioload() > 0.9) return;
    const byType = {};
    for (const f of this.fish) if (f.sp.breed && f.grow >= 0.9 && f.happy > 0.72 && f.hunger < 0.6 && f.tempFit > 0.8 && !(f.sick > 0)) (byType[f.type] ||= []).push(f);
    const ready = Object.entries(byType).filter(([, l]) => l.length >= 2);
    if (!ready.length || Math.random() > 0.35) return;
    const [type, parents] = pick(ready);
    const sp = SPECIES[type];
    const room = this.stage.capFish - this.fish.length;
    const n = Math.min(room, type === 'shrimp' || type === 'guppy' ? 1 + ((Math.random() * 3) | 0) : 1 + ((Math.random() * 2) | 0));
    const mom = parents[0];
    const names = [];
    for (let i = 0; i < n; i++) {
      const f = new Fish({ sp: type, name: pick(NAMES), u: clamp(mom.u + rand(-0.05, 0.05), 0.05, 0.95), v: sp.kind === 'shrimp' ? 1 : clamp(mom.v + rand(-0.05, 0.05), 0.05, 0.95), hunger: 0.3, happy: 0.8, born: 0, grow: 0.08, size: rand(0.9, 1.1) });
      this.fish.push(f);
      names.push(f.name);
    }
    s.totals.babies = (s.totals.babies || 0) + n;
    this.sfx.chime(1);
    this.ui.toast(`Yavrular! ${mom.name} ailesine ${n} küçük ${sp.name} katıldı.`, 4200);
    this.journal(`${n} ${sp.name} yavrusu doğdu: ${names.join(', ')}. Su temiz, herkes mutluydu.`);
    this.hint('babies', 'Yavrular tok ve mutlu kaldıkça büyür. Büyüyünce onlar da inci verir.', 4500);
    this.save();
  }

  // ---------- Etkileşim ----------
  dropFood(x, y, auto = false) {
    if (this.food.length >= 16) return;
    const b = this.bounds;
    const n = auto ? 3 : 1 + (Math.random() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      this.food.push({ x: clamp(x + rand(-8, 8), b.left, b.right), y: this.tank.surfY + 2, settled: false, life: 18, ph: rand(TAU), c: rand() });
    }
    this.tank.addRipple(x, this.tank.surfY + 2);
    if (!auto) this.sfx.plop();
  }
  foodXY(f) { return [f.x + Math.sin(f.ph) * 2, f.y]; }

  eat(fish, food) {
    const i = this.food.indexOf(food);
    if (i < 0) return;
    this.food.splice(i, 1);
    fish.hunger = clamp(fish.hunger - 0.32, 0, 1);
    fish.happy = clamp(fish.happy + 0.03, 0, 1);
    this.s.stats.feeds++;
    this.s.totals.feeds++;
    this.tank.addBubble(fish.x, fish.y - 4, 1.6);
    this.sfx.blip();
    if (this.s.totals.feeds === 1) this.hint('pearl', 'Mutlu balıklar inci bırakır. Yükselen incilere dokunursan değeri iki katı!', 600);
  }

  eatAlgae(x, y, amount) {
    const i = this.tank.algaeIndex(x, y);
    if (i >= 0) this.s.algae[i] = Math.max(0, this.s.algae[i] - amount);
  }
  dirtXY(d) {
    const T = this.tank.T;
    return [T.x + T.w * (0.04 + d.u * 0.92), this.tank.sandTop + this.tank.sandH * (0.15 + 0.6 * d.d)];
  }
  eatDirt(x, r, dt) {
    for (const d of this.s.dirt) {
      const [dx] = this.dirtXY(d);
      if (Math.abs(dx - x) < r) d.a -= dt * 0.25;
    }
  }

  spawnPearl(x, y, value) { this.pearlsLive.push({ x, y, value: Math.max(1, Math.round(value * 2)), ph: rand(TAU), age: 0 }); }
  pearlXY(p) { return [p.x + Math.sin(p.ph) * 4, p.y]; }

  tapPearl(x, y) {
    let hit = null, bd = 34 * 34;
    for (const p of this.pearlsLive) {
      const [px, py] = this.pearlXY(p);
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < bd) { bd = d; hit = p; }
    }
    if (!hit) return false;
    this.collect(hit, 2);
    return true;
  }

  tapChest(x, y, t) {
    for (const d of this.s.decor) {
      if (d.type !== 'chest' || !(d.open > 0.5)) continue;
      const p = this.tank.decorPos(d);
      if (Math.abs(x - p.x) < 40 && y > p.y - 60 && y < p.y + 10) {
        const cyc = Math.floor((t * 0.12 + d.seed % 7) / TAU);
        if (d.claimed === cyc) return false;
        d.claimed = cyc;
        const v = 4 + this.s.stage * 4;
        for (let i = 0; i < 4; i++) this.spawnPearl(p.x + rand(-10, 10), p.y - 30, Math.ceil(v / 4));
        this.sfx.chime(1.2);
        return true;
      }
    }
    return false;
  }

  collect(p, mult) {
    const i = this.pearlsLive.indexOf(p);
    if (i >= 0) this.pearlsLive.splice(i, 1);
    const [x, y] = this.pearlXY(p);
    const sc = this.toScreen(x, y);
    this.flying.push({ x: sc.x, y: sc.y, sx: sc.x, sy: sc.y, t: 0, value: p.value * mult, big: mult > 1 });
    this.sfx.chime(mult > 1 ? 1 : 0.2);
  }

  // ---------- Bakım araçları ----------
  setTool(t) {
    this.tool = t;
    this.filterProg = 0;
  }

  pointer(x, y, down) {
    if (down && this.tool === 'med' && !(this.ptr && this.ptr.down)) {
      if (this.tank.contains(x, y)) this.useMed();
    }
    const prev = this.ptr;
    this.ptr = down ? { x, y, px: prev && prev.down ? prev.x : x, py: prev && prev.down ? prev.y : y, down: true } : null;
  }

  runTool(dt) {
    const p = this.ptr, s = this.s, w = s.water, tank = this.tank;
    if (!p || this.trans) { this.filterProg = Math.max(0, this.filterProg - dt); return; }
    const moved = Math.hypot(p.x - p.px, p.y - p.py);
    p.px = p.x; p.py = p.y;
    if (this.tool === 'drain') {
      if (!tank.inWater(p.x, p.y)) return;
      if (w.L <= 0.4) {
        if (!this._lowWarn) { this._lowWarn = true; this.ui.toast('Bu kadar yeter. Fazla su çekmek balıkları strese sokar.'); }
        return;
      }
      const amt = Math.min(w.L - 0.4, dt * 0.045 + moved * 0.0004);
      w.L -= amt;
      this.drained += amt;
      // sifon zemine yakınsa kiri çeker
      if (p.y > tank.sandTop - 30) {
        let n = 0;
        for (const d of s.dirt) {
          const [dx, dy] = this.dirtXY(d);
          if (Math.hypot(dx - p.x, dy - p.y) < 34) { d.a -= dt * 3; n++; }
        }
        if (n && Math.random() < 0.3) tank.addBubble(p.x + rand(-6, 6), p.y - 6, 1.5);
      }
      if (Math.random() < 0.15) this.sfx.blip(0.3, 160);
    } else if (this.tool === 'refill') {
      if (!tank.contains(p.x, p.y) && !(p.y < tank.T.y && Math.abs(p.x - tank.T.x - tank.T.w / 2) < tank.T.w / 2)) return;
      if (w.L >= 1) {
        this.finishChange();
        return;
      }
      const L0 = w.L, add = Math.min(1 - L0, dt * 0.1);
      w.L = L0 + add;
      w.P = (w.P * L0) / w.L;
      w.T = (w.T * L0 + TAP_TEMP * add) / w.L;
      if (Math.random() < 0.5) tank.addBubble(clamp(p.x, tank.bounds.left, tank.bounds.right) + rand(-8, 8), tank.surfY + rand(4, 30), rand(1, 3));
      if (Math.random() < 0.1) this.sfx.blip(0.3, 240);
      if (w.L >= 0.995) this.finishChange();
    } else if (this.tool === 'wipe') {
      if (!tank.contains(p.x, p.y)) return;
      const R = 30;
      let removed = 0;
      const T = tank.T;
      const cw = T.w / ALG_W, ch = T.h / ALG_H;
      const i0 = Math.floor((p.x - R - T.x) / cw), i1 = Math.floor((p.x + R - T.x) / cw);
      const j0 = Math.floor((p.y - R - T.y) / ch), j1 = Math.floor((p.y + R - T.y) / ch);
      for (let j = Math.max(0, j0); j <= Math.min(ALG_H - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(ALG_W - 1, i1); i++) {
        const idx = j * ALG_W + i;
        const a = Math.min(s.algae[idx], dt * 1.6 + moved * 0.006);
        s.algae[idx] -= a;
        removed += a;
      }
      s.stats.wiped += (removed / s.algae.length) * 100;
      this.tally('wiped', (removed / s.algae.length) * 100);
      if (removed > 0.02 && Math.random() < 0.08) this.sfx.squeak();
    } else if (this.tool === 'filter') {
      if (!s.equip.on.filter) { if (!this._nf) { this._nf = 1; this.ui.toast('Takılı bir filtre yok.'); } return; }
      this.filterProg += dt / 1.8;
      if (this.filterProg >= 1) {
        this.filterProg = 0;
        this.ptr = null;
        w.filterH = 1;
        s.stats.filterCleans++;
        this.tally('filterCleans', 1);
        this.sfx.bubbles();
        this.ui.toast('Filtre süngeri akvaryum suyunda durulandı. Akış tazelendi.');
        this.journal('Filtre temizlendi.');
      }
    }
  }

  finishChange() {
    const w = this.s.water;
    if (this.drained >= 0.12) {
      const pct = Math.round(this.drained * 100);
      this.s.stats.waterChanges++;
      this.s.totals.waterChanges++;
      this.ui.toast(`Su değişimi tamamlandı: %${pct} yenilendi.`);
      this.journal(`%${pct} su değişimi yapıldı. Su temizliği %${Math.round((1 - w.P) * 100)}.`);
      if (w.T < 20 && this.s.equip.on.heater) this.hint('cold_change', 'Taze su biraz soğuk geldi. Isıtıcı suyu yavaşça ısıtacak.');
      this.sfx.chime(0.8);
    }
    this.drained = 0;
    this._lowWarn = false;
  }

  upgrade() {
    if (!this.canUpgrade()) return false;
    if (!TEST) this.s.pearls -= this.stage.cost;
    this.trans = { from: this.s.stage, to: this.s.stage + 1, p: 0, switched: false };
    this.sfx.upgrade();
    return true;
  }

  applyUpgrade() {
    const s = this.s;
    s.stage = this.trans.to;
    s.stats = { feeds: 0, pearls: 0, waterChanges: 0, wiped: 0, filterCleans: 0, done: [] };
    s.water.P = 0.05;
    s.water.L = 1;
    s.water.filterH = 1;
    s.algae.fill(0);
    s.dirt = [];
    this.food = [];
    this.pearlsLive = [];
    const st = this.stage;
    this.journal(`Yeni akvaryum: ${st.name} (${st.liters} litre). Balıklar yeni evlerine taşındı.`);
    setTimeout(() => this.ui.banner(`Kademe ${s.stage + 1}`, st.name, st.text), 600);
    const unlocked = [...Object.values(SPECIES), ...Object.values(DECOR), ...Object.values(EQUIP)].filter((x) => x.stage === s.stage).map((x) => x.name);
    if (unlocked.length) setTimeout(() => this.ui.toast('Mağazada yeni: ' + unlocked.slice(0, 5).join(', ') + (unlocked.length > 5 ? '…' : ''), 5500), 4200);
    if (s.stage === 1) setTimeout(() => this.ui.toast('Artık filtre, ısıtıcı ve ışık takabilirsin: Mağaza → Ekipman.', 5500), 9000);
    this.save();
  }

  // ---------- Simülasyon ----------
  // odak turu bitince: balıklar sevinir, su biraz tazelenir
  focusBoost() {
    const s = this.s;
    for (const f of this.fish) f.happy = clamp(f.happy + 0.15, 0, 1);
    s.water.P = clamp(s.water.P - 0.05, 0, 1);
    for (let i = 0; i < s.algae.length; i++) s.algae[i] *= 0.92;
    return this.fish.length;
  }

  update(dt, env) {
    const s = this.s, w = s.water, tank = this.tank, on = s.equip.on;
    if (TEST) s.pearls = Math.max(s.pearls, 999999);
    this.night = env.night;

    if (this.trans) {
      this.trans.p += dt / 2.6;
      if (this.trans.p >= 0.5 && !this.trans.switched) { this.trans.switched = true; this.applyUpgrade(); }
      if (this.trans.p >= 1) this.trans = null;
    }

    this.runTool(dt);
    // akıllı kontrol: ışığı gün ışığına göre aç/kapa
    if (on.ctrl === 'smart' && on.light) {
      const day = (env.hour ?? 12) >= 8 && (env.hour ?? 12) < 22;
      if (this._autoDay !== day) {
        if (this._autoDay !== undefined) { s.tankLight = day; this.ui.toast(day ? 'Akıllı kontrol: günaydın, akvaryum ışığı açıldı.' : 'Akıllı kontrol: iyi geceler, ışık kapandı.'); }
        this._autoDay = day;
      }
    } else this._autoDay = undefined;

    const load = this.bioload();
    const light = this.lightOn();
    // sen odaklanırken akvaryum da sakinleşir: kirlenme ve yosun yarı hızda
    const calm = env.focus && env.focus.running && env.focus.phase === 'work' ? 0.5 : 1;
    this.calm = calm < 1;
    const daylight = (1 - env.night) * (s.room.curtainOpen ? 1 : 0.4) * (1 - (env.cloud || 0) * 0.6);
    const filter = on.filter ? EQUIP[on.filter] : null;

    // sıcaklık
    const room = 19.5 + 3 * (1 - env.night) - (env.winter ? 1.5 : 0) - (env.windowOpen ? (env.winter ? 3.5 : 1) : 0) + (s.room.objs.floorlamp && s.room.lampOn ? 0.4 : 0);
    const target = on.heater ? Math.max(25, room) : room + (light ? 0.6 : 0);
    this.heating = !!on.heater && w.T < 24.9;
    w.T += (target - w.T) * clamp(dt * (on.heater ? 0.02 : 0.006), 0, 1);

    // kirlilik
    let plantClean = 0;
    for (const d of s.decor) {
      const def = DECOR[d.type];
      if (def.tag === 'plant') {
        const grow = light ? this.lightPower() : daylight * 0.25;
        d.g = Math.min(1.15, (d.g ?? 1) + dt * 0.0012 * grow);
      }
      plantClean += (def.clean || 0) * (d.g ?? 1);
      if (d.type === 'chest') d.open = clamp(Math.sin(env.t * 0.12 + (d.seed % 7)) * 3 - 2, 0, 1);
    }
    const dP = load * 0.00035 + s.dirt.length * 0.000006 + this.algaeAvg() * 0.00005
      - (filter ? filter.power * w.filterH * 0.001 : 0) - plantClean * 0.00006 * (light ? 1 : 0.4);
    w.P = clamp(w.P + (dP > 0 ? dP * calm : dP) * dt, 0, 1);
    if (filter) w.filterH = clamp(w.filterH - dt * 0.00018 * (0.6 + load), 0, 1);
    w.L = Math.max(0.35, w.L - dt * 0.00003);

    // oksijen
    const plants = this.decorTag('plant');
    const Ot = (this.s.stage === 0 ? 0.66 : 0.62) + (on.air ? 0.28 : 0) + (filter ? 0.12 * w.filterH : 0) + (on.wave ? 0.08 : 0)
      + plants * 0.015 * (light ? 1 : 0.3) - load * 0.32 - Math.max(0, w.T - 24) * 0.02 - w.P * 0.1;
    w.O += (clamp(Ot, 0.05, 1) - w.O) * clamp(dt * 0.03, 0, 1);

    // yosun
    const algRate = 0.0004 * (light ? this.lightPower() : 0.2 + daylight * 0.6) * (0.4 + w.P);
    const surfRow = Math.floor(((tank.surfFull - tank.T.y) / tank.T.h) * ALG_H);
    for (let i = 0; i < s.algae.length; i++) {
      if (((i / ALG_W) | 0) < surfRow) continue;
      s.algae[i] = Math.min(1, s.algae[i] + algRate * calm * this.algNoise[i] * dt);
    }

    // kir
    this.dirtT += dt * load * 0.03;
    while (this.dirtT > 1) {
      this.dirtT -= 1;
      if (s.dirt.length < 140) s.dirt.push({ u: rand(), d: rand(), s: rand(0.7, 1.4), a: 1 });
    }
    s.dirt = s.dirt.filter((d) => d.a > 0.05);

    // uyarılar
    if (w.P > 0.45) this.hint('dirty', s.stage === 0 ? 'Su kirleniyor. Bakım → Bardak ile kirli suyu al, Sürahi ile taze su ekle.' : 'Su kirleniyor. Bakım → Sifon ile zemini çek, sonra Kova ile taze su ekle.');
    if (w.O < 0.38) this.hint('oxygen', 'Oksijen azalıyor: balıklar yüzeyde hava yutuyor. Hava motoru iyi gelir (Mağaza → Ekipman).');
    if (this.algaeAvg() > 0.18) this.hint('algae', 'Camda yosun birikiyor. Bakım → Sünger ile parmağınla silebilirsin.');
    if (filter && w.filterH < 0.3) this.hint('filter_' + s.stage, 'Filtre tıkanıyor. Bakım → Filtre ile süngeri durula.');

    // sürüler
    for (const f of this.fish) if (f.sp.school && !this.schools[f.type]) this.schools[f.type] = { u: rand(0.2, 0.8), v: rand(0.2, 0.7), tu: 0.5, tv: 0.5, tm: 0 };
    for (const key in this.schools) {
      const sc = this.schools[key];
      sc.tm -= dt;
      if (sc.tm <= 0) { sc.tm = rand(4, 9); sc.tu = rand(0.1, 0.9); sc.tv = rand(0.1, 0.85); }
      sc.u += (sc.tu - sc.u) * dt * 0.18;
      sc.v += (sc.tv - sc.v) * dt * 0.18;
    }

    // mutluluk
    const decorScore = Math.min(1, s.decor.length / Math.max(1, this.stage.capDecor * 0.5));
    const Ofit = clamp((w.O - 0.2) / 0.35, 0, 1);
    const levelFit = clamp((w.L - 0.35) / 0.3, 0, 1);
    const crowd = Math.max(0, load - 1);
    const alg = this.algaeAvg();
    let sum = 0;
    for (const f of this.fish) {
      const [lo, hi] = f.sp.temp;
      const off = w.T < lo ? lo - w.T : w.T > hi ? w.T - hi : 0;
      f.tempFit = clamp(1 - off / 4, 0, 1);
      let tgt = 0.1 + 0.26 * (1 - f.hunger) + 0.2 * (1 - w.P) + 0.16 * f.tempFit + 0.14 * Ofit + 0.08 * decorScore + 0.06 * (1 - alg) - crowd * 0.3 - (1 - levelFit) * 0.3;
      if (calm < 1) tgt += 0.06;
      if (f.hunger > 0.85) tgt -= 0.1;
      if (f.sick > 0) tgt -= f.sick * 0.45;
      if (s.medT > 0 && (f.sp.kind === 'shrimp' || f.sp.kind === 'snail')) tgt -= 0.2;
      f.happy += (clamp(tgt, 0, 1) - f.happy) * clamp(dt * 0.1, 0, 1);
      sum += f.happy;
    }
    this.happyAvg = this.fish.length ? sum / this.fish.length : 0;

    // otomatik yemlik
    if (on.feeder) {
      this.feederT -= dt;
      if (this.feederT <= 0) {
        this.feederT = 90;
        const avgH = this.fish.reduce((a, f) => a + f.hunger, 0) / Math.max(1, this.fish.length);
        if (avgH > 0.35) this.dropFood(tank.T.x + tank.T.w * 0.32 + 22, 0, true);
      }
    }

    // hastalık
    this.sickT = (this.sickT ?? 30) - dt;
    if (this.sickT <= 0) { this.sickT = rand(20, 35); this.sickCheck(); }
    if (s.medT > 0) s.medT = Math.max(0, s.medT - dt);
    for (const f of this.fish) {
      if (!(f.sick > 0)) continue;
      const stress = this.stressOf(f);
      let d;
      if (s.medT > 0) d = -0.012;
      else if (w.T >= 27 && w.P < 0.3) d = -0.004;
      else if (stress > 0) d = 0.0025 * stress;
      else d = -0.0012;
      f.sick = clamp(f.sick + d * dt, 0, 1);
      if (f.sick === 0) {
        this.tally('cured', 1);
        this.ui.toast(`${f.name} iyileşti. Benekler kayboldu.`);
        this.journal(`${f.name} hastalığı atlattı.`);
        this.sfx.chime(0.7);
      }
    }
    this.dailyT = (this.dailyT ?? 0) - dt;
    if (this.dailyT <= 0) { this.dailyT = 1; this.dailies(); }

    // üreme
    this.breedT = (this.breedT ?? 40) - dt;
    if (this.breedT <= 0) { this.breedT = rand(50, 90); this.tryBreed(); }

    // canlılar
    for (const f of this.fish) f.update(dt, this);

    // yem
    for (const f of this.food) {
      f.ph += dt * 2;
      if (!f.settled) {
        f.y += dt * 22;
        if (f.y >= tank.sandTop + 4) { f.y = tank.sandTop + 4; f.settled = true; }
      } else f.life -= dt;
    }
    for (const f of this.food) if (f.life <= 0) {
      w.P = clamp(w.P + 0.012, 0, 1);
      s.dirt.push({ u: clamp((f.x - tank.T.x) / tank.T.w, 0, 1), d: rand(0, 0.4), s: 1.3, a: 1 });
    }
    this.food = this.food.filter((f) => f.life > 0);

    // inciler
    for (const p of this.pearlsLive) { p.age += dt; p.ph += dt * 1.8; p.y -= dt * 20; }
    for (const p of [...this.pearlsLive]) if (p.y <= tank.surfY + 2) this.collect(p, 1);

    const tgt = this.ui.pearlTarget();
    for (const f of this.flying) {
      f.t += dt / 0.8;
      const e = 1 - (1 - Math.min(1, f.t)) ** 3;
      f.x = lerp(f.sx, tgt.x, e);
      f.y = lerp(f.sy, tgt.y, e) - Math.sin(e * Math.PI) * 40;
      if (f.t >= 1 && !f.done) {
        f.done = true;
        s.pearls += f.value;
        s.stats.pearls += f.value;
        s.totals.pearls += f.value;
        this.ui.bump();
      }
    }
    this.flying = this.flying.filter((f) => f.t < 1);

    this.saveT += dt;
    if (this.saveT > 5) { this.saveT = 0; this.save(); }
  }

  drawItems(ctx, t) {
    for (const f of this.food) {
      const [x, y] = this.foodXY(f);
      const a = f.settled ? Math.min(1, f.life / 3) : 1;
      ctx.fillStyle = `rgba(${f.c > 0.5 ? '196,120,64' : '170,96,58'},${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, TAU);
      ctx.fill();
    }
    for (const p of this.pearlsLive) {
      const [x, y] = this.pearlXY(p);
      drawPearl(ctx, x, y, 6.5 * Math.min(1, p.age * 2.5) * (p.value > 2 ? 1.2 : 1), t + p.ph, true);
    }
  }

  drawFlying(ctx, t) {
    for (const f of this.flying) {
      const e = Math.min(1, f.t);
      drawPearl(ctx, f.x, f.y, 7 * (1 - e * 0.45), t, false, 1 - e * 0.3);
      if (f.big && e < 0.6) {
        ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - e / 0.6)})`;
        ctx.font = '800 14px Nunito, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`+${f.value}`, f.sx, f.sy - 18 - e * 30);
      }
    }
  }
}

export function drawPearl(ctx, x, y, r, t, bubble = true, alpha = 1) {
  if (r <= 0.1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (bubble) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(x, y, r * 1.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,240,250,0.35)');
  glow.addColorStop(1, 'rgba(255,240,250,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6, 0, TAU);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, '#fbeef3');
  g.addColorStop(1, '#c8a6c0');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 3))})`;
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.22, 0, TAU);
  ctx.fill();
  ctx.restore();
}
