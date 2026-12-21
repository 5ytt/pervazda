import { ROOM, ROOMITEMS, LAYOUT } from './data.js';
import { occasion } from './seasonal.js';
import { Power } from './power.js';
import { Tour } from './tour.js';
import { persist } from './settings.js';
import { Room, roundRect, REWARDS } from './room.js';
import { Tank } from './tank.js';
import { Game, TEST } from './game.js';
import { UI } from './ui.js';
import { Sound } from './audio.js';
import { Radio, CHANNELS, NET_STATIONS } from './music.js';
import { Ambience, AMBIENCES } from './ambience.js';
import { drawDecor } from './decor.js';
import { Focus } from './focus.js';
import { Weather, CITIES, wxIcon } from './weather.js';
import * as NR from './netradio.js';
import { Games } from './games.js';
import { clamp, lerp, TAU } from './util.js';

const F = ROOM.FLOOR;
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: false });
const room = new Room();
const tank = new Tank();
const ui = new UI();
const snd = new Sound();
const radio = new Radio(snd);
const amb = new Ambience(snd);
// internet radyosu: ayrı bir audio öğesi (CORS gerektirmez)
const netAudio = new Audio();
netAudio.preload = 'none';
let netUrl = '', netState = 'idle', netQueue = [], netFails = 0;
const sleepT = { end: 0 };
const game = new Game(tank, ui, snd);
const params = new URLSearchParams(location.search);
const eco = () => !(game.s.power && game.s.power.eco === false);
const wx = new Weather();

const returning = game.load();
const S = () => game.s;
tank.layout(S().stage, S().water.L);

let W = 0, H = 0, dpr = 1;
function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  // çok büyük ekranlarda (tablet, 4K) piksel sayısını sınırla: ısınmanın önemli kaynağı
  dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(3.2e6 / (W * H))));
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize);
resize();

// ---------- Kamera ----------
let view = 'room';
let roomX = 1110, tankX = null;
// base: sahnenin kendi kamerası, cam: parmakla yakınlaştırma eklenmiş hâli
const base = { x: ROOM.CX, y: 500, s: 0.5 };
const cam = { x: ROOM.CX, y: 500, s: 0.5 };
const zenOn = () => document.body.classList.contains('zen');

function camTarget() {
  if (view === 'shelf') {
    const s = Math.min(W / 410, (H * 0.86) / 520);
    return { x: LAYOUT.SHELF_X + 182, y: 560 + 40 / s, s };
  }
  if (view === 'desk') {
    const s = Math.min(W / 760, (H * 0.86) / 420);
    return { x: LAYOUT.DESK.x + LAYOUT.DESK.w / 2, y: 560 + 30 / s, s };
  }
  if (view === 'window') {
    // pencere çerçevesi ekran kenarına tam otursun: cam alanı ekranı kaplar
    const L = LAYOUT.WIN, iw = L.w - 8, ih = L.h - 8, s = Math.max(W / iw, H / ih);
    const vh = H / s, cy = clamp(L.y + L.h * 0.56, L.y + 4 + vh / 2, L.y + L.h - 4 - vh / 2);
    return { x: L.x + L.w / 2, y: cy, s };
  }
  if (view === 'room') {
    const s = H > W * 1.1 ? Math.min(H / 1100, W / 600) : Math.min(Math.max(W / 2150, H / 1180), W / 1500);
    const half = W / 2 / s, vh = H / s;
    const minX = -40 + half, maxX = ROOM.W + 40 - half;
    roomX = minX > maxX ? ROOM.CX : clamp(roomX, minX, maxX);
    return { x: roomX, y: Math.max(vh / 2 - 40, F + 90 - vh / 2), s };
  }
  const T = tank.T;
  const hTot = T.h + (T.bowl ? 40 : 70);
  const z = zenOn();
  const fit = Math.min((W * (z ? 1 : 0.94)) / T.w, (H * (z ? 0.86 : 0.6)) / hTot);
  const minS = Math.min(W / 430, (H * 0.6) / hTot);
  const s = Math.max(fit, minS);
  const half = W / 2 / s;
  let x = T.x + T.w / 2;
  if (T.w > half * 2) {
    if (tankX === null) tankX = x;
    tankX = clamp(tankX, T.x + half - 20, T.x + T.w - half + 20);
    x = tankX;
  }
  return { x, y: T.y + T.h / 2 - (T.bowl ? 0 : 10), s };
}
const toWorld = (sx, sy) => ({ x: (sx - W / 2) / cam.s + cam.x, y: (sy - H / 2) / cam.s + cam.y });
const toScreen = (x, y) => ({ x: (x - cam.x) * cam.s + W / 2, y: (y - cam.y) * cam.s + H / 2 });
game.toScreen = toScreen;

function setView(v) {
  if (v === view) return;
  view = v;
  tankX = null;
  ui.setView(v);
  ui.setShelf(v);
  if (v === 'desk') game.hint('desk', 'Çalışma köşen! Laptopta Odak uygulaması var, takvimde günlere not bırakabilirsin. Bardağa dokun: taze çay ya da kahve.', 900);
  if (v === 'shelf') game.hint('shelf', 'Kitaplığa yaklaştın. Bir kitaba dokun ve oku. Sayfaları kaydırarak da çevirebilirsin.', 900);
  if (v === 'room' && ui.toolsOpen) actions.care(false);
  if (v === 'tank') game.hint('tankview', S().stage === 0 ? 'Suya dokun: yem at. Bakım ile suyu değiştir ve camı sil. Dışarı dokunursan odaya dönersin.' : 'Suya dokun: yem at. Lambaya dokunursan ışığı açıp kapatırsın.', 600);
}

// ---------- Saat / gece ----------
function timeInfo() {
  const d = params.has('date') ? new Date(params.get('date') + 'T12:00') : new Date(), s = S();
  const cityT = s.city && s.city.cityTime && wx.fresh(s, 3 * 3600000);
  const h = params.has('hour') ? +params.get('hour') : cityT ? wx.cityHour(d) : d.getHours() + d.getMinutes() / 60;
  let night;
  if (h >= 7.5 && h <= 17.5) night = 0;
  else if (h >= 19.5 || h <= 5.5) night = 1;
  else if (h > 17.5) night = (h - 17.5) / 2;
  else night = 1 - (h - 5.5) / 2;
  const real = !params.has('weather') && !params.has('winter') && s.city && s.city.real !== false ? wx.current(s) : null;
  return { d, h, night, fog: 0, wind: 0, ...(real || weather(d, h)) };
}

// Hava durumu: gün ve 3 saatlik dilime göre sabit; herkes için aynı gün aynı hava.
function hash(n) { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }
function blockWeather(d, b) {
  const day = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  const r = hash(day * 8 + b + 0.5);
  if (r < 0.06) return { rain: 1, cloud: 1, storm: 1 };
  if (r < 0.24) return { rain: 0.65, cloud: 0.9, storm: 0 };
  if (r < 0.5) return { rain: 0, cloud: 0.55, storm: 0 };
  return { rain: 0, cloud: 0, storm: 0 };
}
const WOVR = { rain: { rain: 0.7, cloud: 0.9, storm: 0 }, storm: { rain: 1, cloud: 1, storm: 1 }, cloudy: { rain: 0, cloud: 0.55, storm: 0 }, clear: { rain: 0, cloud: 0, storm: 0 } };
const isWinter = (d) => (params.has('winter') ? params.get('winter') !== '0' : [11, 0, 1].includes(d.getMonth()));
function weather(d, h) {
  const winter = isWinter(d);
  let w = weatherRaw(d, h);
  if (params.get('weather') === 'snow') w = { rain: 0.8, cloud: 0.85, storm: 0 };
  const forced = params.get('weather');
  if ((winter && forced !== 'rain' && forced !== 'storm') || forced === 'snow') return { rain: 0, snow: w.rain, cloud: w.cloud, storm: 0, winter: 1 };
  return { ...w, snow: 0, winter: 0 };
}
function weatherRaw(d, h) {
  if (WOVR[params.get('weather')]) return WOVR[params.get('weather')];
  const b = Math.floor(h / 3), f = h / 3 - b;
  const a = blockWeather(d, b);
  if (f < 0.85) return a;
  const n = blockWeather(d, b + 1), k = (f - 0.85) / 0.15;
  return { rain: lerp(a.rain, n.rain, k), cloud: lerp(a.cloud, n.cloud, k), storm: k < 0.5 ? a.storm : n.storm };
}
let flash = 0;
const WNAME = (e) => (e.storm ? 'Fırtınalı' : e.snow > 0.3 ? 'Karlı' : e.rain > 0.3 ? 'Yağmurlu' : e.cloud > 0.3 ? 'Bulutlu' : 'Açık');

// ---------- Eylemler ----------
let power = null;
const focus = new Focus(game, (msg) => {
  snd.chime(0.9); ui.toast(msg, 4500); ui.updateLaptop();
  if (power) power.completed(msg, focus.st.phase === 'work' ? 'break' : 'work');
  // yeni ödül açıldı mı?
  const s = S(), seen = s.rewardsSeen || (s.rewardsSeen = []), tot = (s.focus && s.focus.total) || 0;
  for (const rw of REWARDS) if (tot >= rw.min && !seen.includes(rw.id)) { seen.push(rw.id); setTimeout(() => ui.banner('Yeni ödül', rw.ico + ' ' + rw.name, rw.desc + ' Odam → Ödüller'), 1500); }
});
const actions = {
  focus,
  toggleView() { setView(view === 'room' ? 'tank' : 'room'); },
  shelf: () => setView('shelf'),
  care(on) {
    if (on) {
      setView('tank');
      game.setTool('feed');
      ui.showTools(true, 'feed');
    } else {
      if (game.drained > 0.01) game.finishChange();
      if (S().water.L < 0.9) ui.toast(`Su seviyesi %${Math.round(S().water.L * 100)}. ${game.stage.bowl ? 'Sürahi' : 'Kova'} ile tamamlamayı unutma.`, 3800);
      game.setTool('feed');
      ui.showTools(false);
    }
  },
  tool(t) { game.setTool(t); ui.refreshTools(t); snd.click(); },
  zen(on) {
    ui.closeSheet();
    if (on && view !== 'tank') return actions.watch(true);
    if (on) { actions.care(false); setView('tank'); }
    document.body.classList.toggle('zen', on);
    const el = document.documentElement;
    try {
      if (on && !document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (e) {}
    if (on) pokeZen();
  },
  radio(o) {
    const r = S().radio;
    if (o.ch !== undefined) {
      const changed = o.ch !== r.ch || r.src !== 'local';
      r.ch = o.ch;
      r.src = 'local';
      radio.setChannel(r.ch);
      if (changed) ui.toast(`${CHANNELS[r.ch].freq} · ${CHANNELS[r.ch].name}`);
    }
    if (o.net) {
      r.src = 'net';
      r.net = { name: o.net.name, url: o.net.url, tag: o.net.tag || '', id: o.net.id || '', cc: o.net.cc || '' };
      if (o.queue) netQueue = o.queue;
      else if (!netQueue.some((q) => q.url === o.net.url)) netQueue = [];
      if (!o.auto) netFails = 0;
      NR.registerClick(o.net.id);
      ui.toast(`${o.auto ? 'Açılmadı, sıradakine geçtim · ' : ''}${o.net.name}`);
    }
    if (o.vol !== undefined) { r.vol = o.vol; radio.setVolume(r.vol); }
    if (o.on !== undefined) r.on = o.on;
    applyRadio();
    game.save();
  },
  netState: () => netState,
  netQueue: () => netQueue,
  netStep(dir) {
    const r = S().radio;
    if (r.src !== 'net') { return actions.radio({ ch: (r.ch + dir + CHANNELS.length) % CHANNELS.length, on: true }); }
    const q = netQueue.length ? netQueue : [...(r.favs || []), ...NET_STATIONS];
    const i = q.findIndex((x) => x.url === (r.net && r.net.url));
    const nx = q[(i + dir + q.length) % q.length];
    if (nx) actions.radio({ net: nx, queue: q, on: true });
  },
  toggleFav() {
    const r = S().radio;
    if (r.src !== 'net' || !r.net) return false;
    r.favs = r.favs || [];
    const i = r.favs.findIndex((f) => f.url === r.net.url);
    if (i >= 0) r.favs.splice(i, 1); else r.favs.unshift({ ...r.net });
    game.save();
    return i < 0;
  },
  sleep(min) {
    sleepT.end = min ? Date.now() + min * 60000 : 0;
    ui.toast(min ? `Uyku zamanlayıcısı: ${min} dakika sonra müzik yavaşça kısılıp kapanacak.` : 'Uyku zamanlayıcısı kapandı.');
    applyRadio();
  },
  sleepLeft: () => (sleepT.end ? Math.max(0, sleepT.end - Date.now()) : 0),
  mix(id, v) {
    const m = S().mix || (S().mix = {});
    m[id] = v;
    amb.set(id, v);
    game.save();
  },
  addStation(st) {
    const r = S().radio;
    r.custom = r.custom || [];
    if (!r.custom.some((c) => c.url === st.url)) r.custom.push({ name: st.name.slice(0, 40), url: st.url, tag: st.tag || 'eklediğin' });
    game.save();
  },
  removeStation(url) {
    const r = S().radio;
    r.custom = (r.custom || []).filter((c) => c.url !== url);
    game.save();
  },
  sfx(on) { S().sfx = on; snd.setSfx(on); game.save(); },
  pageSound() { snd.page(); },
  onUpgrade() { actions.care(false); setView('room'); },
  roomThumb,
  wx,
  watch(on) {
    document.body.classList.toggle('watch', on);
    if (on) {
      ui.closeSheet();
      if (!S().room.curtainOpen) toggleCurtain(S());
      setView('window');
      window.__pokeWatch();
      setTimeout(updateWatchHud, 0);
      if (power) power.poke();
      game.hint('watch', 'Pencereyi izliyorsun. Sayaç altta. Bir süre dokunmazsan ekran sadeleşir; boş yere dokununca odaya dönersin.', 900);
    } else if (view === 'window') setView('room');
  },
  newNote() {
    const s = S();
    s.postits = s.postits || [];
    if (view === 'tank' || view === 'window' || view === 'shelf') setView('desk');
    const D = LAYOUT.DESK;
    const p = { id: Date.now(), x: D.x + 120 + Math.random() * 80, y: D.top - 150 + Math.random() * 20, c: s.postits.length % 6, text: '', r: (Math.random() - 0.5) * 0.16 };
    s.postits.push(p);
    ui.openNote(p, true);
  },
  deleteNote(p) { S().postits = (S().postits || []).filter((q) => q !== p); game.save(); snd.click(); },
  openBoard() { snd.click(); ui.openBoard(); },
  boardChanged() { loadBoard(); game.save(); },
  pickPhoto() { document.getElementById('photoIn').click(); },
  removePhoto() { localStorage.removeItem('sakinsular.photo'); room.photoImg = null; },
  light(k) {
    const s = S();
    if (k === 'floorlamp') s.room.lampOn = !s.room.lampOn;
    if (k === 'pendant') s.room.pendantOn = s.room.pendantOn === false;
    if (k === 'candles') s.room.candlesOn = s.room.candlesOn === false;
    if (k === 'desklamp') { s.desk = s.desk || {}; s.desk.lamp = !s.desk.lamp; }
    snd.click();
    game.save();
  },
  setCity(id) {
    const s = S();
    s.city = s.city || { real: true, cityTime: false };
    s.city.id = id;
    game.save();
    wx.refresh(s, true).then(() => { updateWx(); if (ui.sheetMode === 'city') ui.renderCity(); });
    updateWx();
  },
  cityThumb(cv, id) {
    const c = cv.getContext('2d'), L = LAYOUT.WIN, ti = timeInfo();
    const sc = Math.max(cv.width / L.w, cv.height / L.h);
    c.save();
    c.scale(sc, sc);
    c.translate(-L.x - (L.w - cv.width / sc) / 2, -L.y - (L.h - cv.height / sc) / 2);
    const cc = CITIES.find((x) => x.id === id);
    const env = { t: tNow, night: ti.night, hour: ti.h, s: S(), cloud: 0.15, rain: 0, snow: 0, winter: ti.winter, view: cc.view, recipe: cc.recipe, seed: cityHash(cc.id), flash: 0, date: new Date() };
    c.beginPath(); c.rect(L.x, L.y, L.w, L.h); c.clip();
    const [top, bot] = room.sky(env);
    const g = c.createLinearGradient(0, L.y, 0, L.y + L.h);
    g.addColorStop(0, `rgb(${top.map(Math.round).join(',')})`);
    g.addColorStop(1, `rgb(${bot.map(Math.round).join(',')})`);
    c.fillStyle = g;
    c.fillRect(L.x, L.y, L.w, L.h);
    room.drawScenery(c, env, L.x, L.y, L.w, L.h, bot);
    c.restore();
  },
};
window.__amb = amb;
window.__net = netAudio;
window.__wx = wx;

const DRINKS = [
  ['tea', 'İnce belli bardağa taze, tavşan kanı bir çay koydun.'],
  ['coffee', 'Mis kokulu, sıcak bir kahve koydun.'],
  ['latte', 'Köpüğünde küçük bir kalp olan bir latte.'],
  ['cocoa', 'Üstü marshmallowlu sıcak çikolata. Kış akşamı gibi.'],
  ['herbal', 'Ihlamur demledin, içine bir dilim limon.'],
  ['lemonade', 'Buz gibi ev yapımı limonata.'],
  ['water', 'Bir bardak buzlu su. Su içmeyi unutma!'],
];
const DESK_CLOCKS = [['cat', 'Kedi saat'], ['bear', 'Ayıcık saat'], ['frog', 'Kurbağa saat'], ['bunny', 'Tavşan saat'], ['chick', 'Civciv saat'], ['alarm', 'Klasik çalar saat'], ['flip', 'Retro kart saat']];
const WALL_CLOCKS = [['classic', 'Klasik duvar saati'], ['wood', 'Ahşap duvar saati'], ['sun', 'Güneş ayna saat'], ['cat', 'Kedi duvar saati'], ['minimal', 'Sade beyaz saat']];

function cityHash(id) { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 997; return h; }

// ---------- Fotoğraf ve tahta görselleri ----------
function loadImg(key) {
  const d = localStorage.getItem(key);
  if (!d) return null;
  const im = new Image();
  im.src = d;
  return im;
}
function loadBoard() { room.boardImg = loadImg('sakinsular.board'); }
room.photoImg = loadImg('sakinsular.photo');
loadBoard();
document.getElementById('photoIn').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => {
    const max = 900, k = Math.min(1, max / Math.max(im.width, im.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(im.width * k);
    cv.height = Math.round(im.height * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url);
    try {
      localStorage.setItem('sakinsular.photo', cv.toDataURL('image/jpeg', 0.8));
      room.photoImg = loadImg('sakinsular.photo');
      ui.toast('Fotoğraf çerçeveye yerleşti ♥');
      if (ui.sheetMode === 'edit') ui.renderEdit();
    } catch (err) { ui.toast('Fotoğraf kaydedilemedi.'); }
  };
  im.onerror = () => ui.toast('Bu dosya açılamadı. Başka bir fotoğraf dene.');
  im.src = url;
});

// ---------- Hava göstergesi ----------
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'], MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
let whIdle = 0;
function updateWatchHud() {
  if (!document.body.classList.contains('watch')) return;
  const $ = (id) => document.getElementById(id), s = S(), d = new Date();
  $('whTime').textContent = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  $('whDate').textContent = `${d.getDate()} ${MONTHS[d.getMonth()]} · ${DAYS[d.getDay()]}`;
  $('whWxIco').textContent = document.getElementById('wxIco').textContent;
  $('whTemp').textContent = document.getElementById('wxTemp').textContent || WNAME(timeInfo());
  $('whCity').textContent = document.getElementById('wxCity').textContent + (document.getElementById('wxTemp').textContent ? ' · ' + WNAME(timeInfo()).toLowerCase() : '');
  const i = focus.info(), f = focus.st, t = focus.tech;
  const tm = $('whTimer');
  tm.classList.toggle('brk', i.phase !== 'work');
  $('whLeft').textContent = `${String(Math.floor(i.left / 60)).padStart(2, '0')}:${String(Math.floor(i.left) % 60).padStart(2, '0')}`;
  $('whPhase').textContent = (i.phase === 'work' ? 'odak' : i.phase === 'long' ? 'uzun mola' : 'mola') + (i.running ? '' : (i.left < i.total - 0.5 ? ' · durdu' : ' · hazır'));
  $('whTask').textContent = i.phase === 'work' ? (f.task || 'Bir işe odaklan, gerisi bekleyebilir.') : 'Gözlerini dinlendir, pencereden uzağa bak.';
  $('whBar').style.width = (100 * (1 - i.left / i.total)).toFixed(1) + '%';
  $('whPlay').textContent = i.running ? '❚❚' : '▶';
  const every = t.every || 4, done = (f.cycles || 0) % every;
  const dots = Array.from({ length: every }, (_, k) => `<i class="${k < done ? 'on' : ''}"></i>`).join('');
  if ($('whDots').innerHTML !== dots) $('whDots').innerHTML = dots;
  $('whToday').textContent = `${Math.round(f.todayMin || 0)} dk`;
  $('whTech').textContent = t.name;
  const r = s.radio, name = !r.on ? 'Kapalı' : r.src === 'net' && r.net ? r.net.name : CHANNELS[r.ch] ? CHANNELS[r.ch].name : 'Radyo';
  $('whRadioName').textContent = name;
  $('whRadio').textContent = r.on ? '❚❚' : '▶';
  $('whRadio').classList.toggle('on', !!r.on);
  $('whAmb').classList.toggle('on', Object.values(S().mix || {}).some((v) => v > 0));
  document.body.classList.toggle('whdim', performance.now() - whIdle > 7000);
}
{
  const $ = (id) => document.getElementById(id);
  const poke = () => { whIdle = performance.now(); document.body.classList.remove('whdim'); if (power) power.poke(); };
  $('watchHud').addEventListener('pointerdown', poke);
  $('whExit').onclick = () => { snd.click(); actions.watch(false); };
  $('whMoon').onclick = (e) => { e.stopPropagation(); snd.click(); power.enter(); };
  $('whPlay').onclick = () => { focus.toggle(); snd.click(); updateWatchHud(); };
  $('whSkip').onclick = () => { focus.skip(); snd.click(); updateWatchHud(); };
  $('whRadio').onclick = () => { actions.radio({ on: !S().radio.on }); updateWatchHud(); };
  $('whRadioNext').onclick = () => { actions.netStep(1); updateWatchHud(); };
  // ortam sesleri: tek dokunuşla duraklat / kaldığın karışımla devam et
  $('whAmb').onclick = () => {
    const s = S(), cur = s.mix || {}, on = Object.values(cur).some((v) => v > 0);
    if (on) { s.mixPaused = { ...cur }; Object.keys(cur).forEach((k) => actions.mix(k, 0)); ui.toast('Ortam sesleri duraklatıldı', 1600); }
    else {
      const p = s.mixPaused && Object.values(s.mixPaused).some((v) => v > 0) ? s.mixPaused : { rain: 0.5, fire: 0.3 };
      Object.entries(p).forEach(([k, v]) => actions.mix(k, v));
      ui.toast('Ortam sesleri açıldı', 1600);
    }
    updateWatchHud();
  };
  window.__pokeWatch = poke;
}
setInterval(updateWatchHud, 1000);

function updateWx() {
  const s = S(), c = wx.city(s), ti = timeInfo();
  const real = s.city && s.city.real === false ? null : wx.current(s);
  document.getElementById('wxIco').textContent = real ? wxIcon(real.code, ti.night > 0.5) : ti.storm ? '⛈' : ti.snow > 0.3 ? '❄' : ti.rain > 0.3 ? '🌧' : ti.cloud > 0.4 ? '☁' : ti.night > 0.5 ? '🌙' : '☀';
  document.getElementById('wxTemp').textContent = real && real.temp != null ? Math.round(real.temp) + '°' : '';
  document.getElementById('wxCity').textContent = c.name;
  const hh = Math.floor(ti.h), mm = Math.floor((ti.h - hh) * 60);
  document.getElementById('wxTime').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
setInterval(updateWx, 1000);
setInterval(() => ui.updateMini(), 500);
wx.refresh(S()).then(updateWx);
setInterval(() => wx.refresh(S()).then(updateWx), 10 * 60000);
updateWx();
window.__amb = amb;
window.__net = netAudio;
ui.bind(game, actions);
ui.games = new Games(ui, { get s() { return game.s; }, save: () => game.save(), sfx: snd });
ui.setView(view);

function applyRadio() {
  const r = S().radio;
  const net = r.src === 'net' && r.net && r.net.url;
  radio.setOn(!!(r.on && !net));
  if (r.on && net) {
    if (netUrl !== r.net.url) {
      netUrl = r.net.url;
      netAudio.src = netUrl;
      netState = 'loading';
    }
    netAudio.volume = Math.min(1, Math.pow(r.vol, 1.3));
    const p = netAudio.play();
    if (p) p.catch(() => {});
  } else {
    netAudio.pause();
    if (netState !== 'error') netState = 'idle';
  }
  mediaMeta();
  ui.radioState && ui.radioState();
}
netAudio.addEventListener('playing', () => {
  netState = 'playing';
  netFails = 0;
  const r = S().radio;
  if (r.net) {
    r.recent = [{ ...r.net }, ...(r.recent || []).filter((x) => x.url !== r.net.url)].slice(0, 12);
    game.save();
  }
  mediaMeta();
  ui.radioState && ui.radioState();
});
function mediaMeta() {
  if (!('mediaSession' in navigator)) return;
  const r = S().radio, net = r.src === 'net' && r.net;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: net ? r.net.name : CHANNELS[r.ch].name, artist: net ? (r.net.tag || 'İnternet radyosu') : CHANNELS[r.ch].freq + ' · yerel', album: 'Pervazda · Çalışma Köşesi', artwork: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }] });
    navigator.mediaSession.playbackState = r.on ? 'playing' : 'paused';
  } catch (e) {}
  if (power) power.media();
}
if ('mediaSession' in navigator) {
  const set = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch (e) {} };
  set('play', () => actions.radio({ on: true }));
  set('pause', () => actions.radio({ on: false }));
  set('stop', () => actions.radio({ on: false }));
  set('nexttrack', () => actions.netStep(1));
  set('previoustrack', () => actions.netStep(-1));
}
// uyku zamanlayıcısı: son 20 sn sesi yavaşça kıs
setInterval(() => {
  if (!sleepT.end) return;
  const left = sleepT.end - Date.now(), r = S().radio;
  const k = Math.max(0, Math.min(1, left / 20000));
  netAudio.volume = Math.min(1, Math.pow(r.vol, 1.3)) * k;
  if (snd.music && snd.ctx) snd.music.gain.setTargetAtTime(r.on && r.src !== 'net' ? Math.pow(r.vol, 1.6) * 0.95 * k : 0, snd.ctx.currentTime, 0.3);
  if (left <= 0) {
    sleepT.end = 0;
    actions.radio({ on: false });
    for (const a of AMBIENCES) if ((S().mix || {})[a.id] > 0) amb.set(a.id, 0);
    ui.toast('İyi uykular. Müzik kapandı 🌙', 4000);
  }
  if (ui.sheetMode === 'radio') ui.radioState();
}, 500);
netAudio.addEventListener('waiting', () => { netState = 'loading'; ui.radioState && ui.radioState(); });
netAudio.addEventListener('error', () => {
  if (!netUrl) return;
  netState = 'error';
  netUrl = '';
  ui.radioState && ui.radioState();
  const r = S().radio;
  if (!(r.on && r.src === 'net')) return;
  if (netQueue.length > 1 && netFails < 4 && navigator.onLine !== false) {
    netFails++;
    const i = netQueue.findIndex((x) => x.url === (r.net && r.net.url));
    const nx = netQueue[(i + 1) % netQueue.length];
    return setTimeout(() => actions.radio({ net: nx, auto: true, on: true }), 400);
  }
  ui.toast(navigator.onLine === false ? 'İnternet yok gibi. Yerel kanallar internetsiz çalar.' : 'Bu yayına şu an ulaşılamıyor. Başka kanal dene.', 4200);
});

// ---------- Dokunma ----------
let down = null;
// İki parmakla geçici yakınlaştırma: parmaklar kalkınca kendiliğinden eski hâline döner.
const ZOOM_MAX = 5;
const zoom = { k: 1, x: 0, y: 0, hold: false, idle: 0, a: null };
const fingers = new Map();
const zoomClamp = () => {
  zoom.x = clamp(zoom.x, W * (1 - zoom.k), 0);
  zoom.y = clamp(zoom.y, H * (1 - zoom.k), 0);
};
function zoomGrab() {
  // o an ekrandaki parmaklara göre tutma noktasını yenile
  const p = [...fingers.values()];
  if (!p.length) { zoom.a = null; zoom.hold = false; return; }
  const mx = p.reduce((a, q) => a + q.x, 0) / p.length, my = p.reduce((a, q) => a + q.y, 0) / p.length;
  const d = p.length > 1 ? Math.max(20, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) : 0;
  zoom.a = { d, k: zoom.k, cx: (mx - zoom.x) / zoom.k, cy: (my - zoom.y) / zoom.k };
}
function zoomMove() {
  const p = [...fingers.values()], a = zoom.a;
  if (!a || !p.length) return;
  const mx = p.reduce((s, q) => s + q.x, 0) / p.length, my = p.reduce((s, q) => s + q.y, 0) / p.length;
  if (a.d && p.length > 1) zoom.k = clamp((a.k * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) / a.d, 1, ZOOM_MAX);
  zoom.x = mx - a.cx * zoom.k;
  zoom.y = my - a.cy * zoom.k;
  zoomClamp();
}
// Bir eşyaya kendiliğinden yaklaş, birkaç saniye sonra geri dön (ör. masadaki fotoğraf)
function lookAt(id) {
  const r = room.regions.find((q) => q.id === id);
  if (!r) return;
  const a = toScreen(r.x, r.y), b = toScreen(r.x + r.w, r.y + r.h);
  const k = clamp(Math.min((W * 0.8) / (b.x - a.x), (H * 0.8) / (b.y - a.y)), 1, 8);
  zoom.aim = { k, x: W / 2 - ((a.x + b.x) / 2) * k, y: H / 2 - ((a.y + b.y) / 2) * k };
  zoom.idle = performance.now() + 5000;
}
function zoomStart() {
  zoom.aim = null;
  if (down) {
    if (down.note) down.note.lift = false;
    if (down.tool) game.pointer(0, 0, false);
    down = null;
  }
  zoom.hold = true;
  zoomGrab();
}
// bilgisayarda: fare tekerleği ya da dokunmatik yüzeyde iki parmak
canvas.addEventListener('wheel', (e) => {
  if (document.body.classList.contains('intro')) return;
  e.preventDefault();
  const cx = (e.clientX - zoom.x) / zoom.k, cy = (e.clientY - zoom.y) / zoom.k;
  zoom.k = clamp(zoom.k * Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? 0.012 : 0.0025)), 1, ZOOM_MAX);
  zoom.x = e.clientX - cx * zoom.k;
  zoom.y = e.clientY - cy * zoom.k;
  zoomClamp();
  zoom.idle = performance.now() + 1400;
}, { passive: false });

canvas.addEventListener('pointerdown', (e) => {
  if (document.body.classList.contains('intro')) return;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  pokeZen();
  if (e.pointerType !== 'mouse') {
    if (e.isPrimary) fingers.clear(); // kaybolmuş parmak kalmasın
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1 || zoom.hold) return zoomStart();
  }
  if (zoom.k > 1.001) { zoom.aim = null; zoom.idle = 0; return; } // yakınken dokunmak uzaklaştırır
  const w = toWorld(e.clientX, e.clientY);
  down = { sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false, tool: false };
  if (view === 'room' || view === 'desk') {
    const p = room.hitPostit({ s: S() }, w.x, w.y);
    if (p) { down.note = p; down.ox = p.x - w.x; down.oy = p.y - w.y; }
  }
  if (view === 'tank' && ui.toolsOpen && game.tool !== 'feed') {
    down.tool = true;
    game.pointer(w.x, w.y, true);
  }
});
canvas.addEventListener('pointermove', (e) => {
  const fg = fingers.get(e.pointerId);
  if (fg) { fg.x = e.clientX; fg.y = e.clientY; if (zoom.hold) return zoomMove(); }
  if (!down) return;
  const dx = e.clientX - down.lx;
  down.lx = e.clientX;
  down.ly = e.clientY;
  if (Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 9) down.moved = true;
  if (down.note && down.moved) {
    const w = toWorld(e.clientX, e.clientY), p = down.note;
    p.lift = true;
    p.x = clamp(w.x + down.ox, 20, ROOM.W - 20);
    p.y = clamp(w.y + down.oy, 20, F + 120);
  } else if (down.tool) {
    const w = toWorld(e.clientX, e.clientY);
    game.pointer(w.x, w.y, true);
  } else if (down.moved) {
    if (view === 'room') roomX -= dx / cam.s;
    else if (tankX !== null) tankX -= dx / cam.s;
  }
});
const up = (e) => {
  fingers.delete(e.pointerId);
  if (zoom.hold) return zoomGrab();
  if (!down) return;
  if (e.type === 'pointercancel') { // sistem hareketi böldü: dokunma sayma
    if (down.note) down.note.lift = false;
    if (down.tool) game.pointer(0, 0, false);
    down = null;
    return;
  }
  if (down.note) {
    const p = down.note;
    if (down.moved) { p.lift = false; p.r = (Math.random() - 0.5) * 0.16; snd.click(); game.save(); }
    else ui.openNote(p, false);
    down = null;
    return;
  }
  if (down.tool) game.pointer(0, 0, false);
  else if (!down.moved && performance.now() - down.t < 600) {
    const w = toWorld(down.sx, down.sy);
    tap(w.x, w.y);
  }
  down = null;
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);

let lastFeed = 0;
const DESK_IDS = ['desk', 'laptop', 'calendar', 'mug', 'desklamp', 'dclock', 'frame'];
function tap(x, y) {
  const s = S();
  if (view === 'window') {
    if (document.body.classList.contains('whdim')) return window.__pokeWatch();
    return actions.watch(false);
  }
  if (view === 'room') {
    {
      const id = room.hit(x, y);
      if (id === 'cat' && room.has(s, 'cat')) return petCat();
      if (id === 'bird' && room.scareBird()) { try { snd.bird(false); } catch (e) {} return ui.toast(room.cat.mode === 'sit' ? 'Serçe pırr diye uçtu. Kedi çok üzüldü 🐦' : 'Serçe pırr diye uçup gitti 🐦', 2400); }
    }
    if (tank.hitStand(x, y)) return setView('tank');
    const id = room.hit(x, y);
    if (!id) return;
    if (id === 'board') return actions.openBoard();
    if (id === 'games' || id === 'dice' || id.startsWith('game:')) { snd.page(); return setView('shelf'); }
    if (DESK_IDS.includes(id) || id.startsWith('drawer:')) { snd.click(); return setView('desk'); }
    if (id === 'radio') { ui.radioTab = s.radio.src === 'net' ? 'net' : 'local'; return ui.openSheet('radio'); }
    if (id.startsWith('book:') || id === 'shelf') { snd.page(); return setView('shelf'); }
    if (id === 'window' && !s.room.curtainOpen) return toggleCurtain(s);
    if (id === 'window') {
      s.room.windowOpen = !s.room.windowOpen;
      snd.creak();
      return ui.toast(s.room.windowOpen ? outsideText(timeInfo()) : 'Pencereyi kapattın. Oda sessizleşti.', 3600);
    }
    if (id === 'curtain') return toggleCurtain(s);
    if (id === 'lamp') { s.room.lampOn = !s.room.lampOn; snd.click(); return; }
    if (id === 'moonlamp') { s.room.moonOn = s.room.moonOn === false; snd.click(); return; }
    if (id === 'pendant') { s.room.pendantOn = s.room.pendantOn === false; snd.click(); return; }
    if (id === 'candles') {
      s.room.candlesOn = s.room.candlesOn === false;
      snd.click();
      return ui.toast(s.room.candlesOn ? 'Mumları yaktın. Odaya vanilya kokusu yayıldı.' : 'Mumları üfledin. İnce bir duman yükseldi.');
    }
    if (id === 'macrame') return ui.toast('Sarmaşığın yeni bir filiz verdi. Pencereye doğru uzanıyor.');
    if (id === 'armchair') { ui.toast('Koltuğa kuruldun. Battaniye, sessizlik, pencere.'); return actions.watch(true); }
    if (id === 'clock') {
      const C = WALL_CLOCKS, i = C.findIndex((q) => q[0] === (s.room.wallClock || 'classic'));
      s.room.wallClock = C[(i + 1) % C.length][0];
      snd.click();
      game.save();
      const d = new Date();
      return ui.toast(`🕰 ${C[(i + 1) % C.length][1]} · saat ${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`, 2200);
    }
    if (id === 'painting') return ui.toast('Gün batımında bir kıyı. Ufukta küçük bir yelkenli.');
    if (id === 'frames') return ui.toast(['İlk fanusun günü çekilmiş bir fotoğraf. Ne kadar küçükmüş!', 'Kıyıda bir gün batımı. Tuzlu rüzgârı hâlâ hatırlıyorsun.', '"evim, denizim" yazan not. Kendi el yazın.'][Math.floor(Math.random() * 3)]);
    if (id === 'wallshelf') return ui.toast(timeInfo().h < 11 ? 'Kupadan buhar yükseliyor. Güne balıklarla başlamak güzel.' : 'Rafta en sevdiğin kupalar ve sarkan küçük bir sukulent.');
    if (id === 'pouf') return ui.toast('Puf yumuşacık. Battaniyeye sarılıp akvaryumu izlemek için birebir.');
    if (id === 'plant') return ui.toast('Deve tabanı yapraklarını pencereye doğru çevirmiş.');
    return;
  }
  if (view === 'desk') {
    const id = room.hit(x, y);
    if (id === 'laptop') { snd.click(); return ui.openLaptop(); }
    if (id === 'calendar') { snd.page(); return ui.openCalendar(); }
    if (id === 'mug') {
      const d = s.desk;
      const DR = DRINKS, i = DR.findIndex((q) => q[0] === d.drink);
      d.drink = DR[(i + 1) % DR.length][0];
      d.at = Date.now();
      snd.plop();
      game.save();
      return ui.toast(DR.find((q) => q[0] === d.drink)[1]);
    }
    if (id === 'desklamp') { s.desk.lamp = !s.desk.lamp; snd.click(); game.save(); return; }
    if (id === 'dclock') {
      const C = DESK_CLOCKS, i = C.findIndex((q) => q[0] === (s.desk.clock || 'cat'));
      s.desk.clock = C[(i + 1) % C.length][0];
      snd.click();
      game.save();
      return ui.toast(`⏰ ${C[(i + 1) % C.length][1]}`, 1800);
    }
    if (id === 'frame') { snd.click(); return room.photoImg ? lookAt('frame') : actions.pickPhoto(); }
    if (id && id.startsWith('drawer:')) {
      const i = +id.slice(7), d = s.desk;
      const was = d.drawer === i;
      d.drawer = was ? -1 : i;
      snd.creak ? snd.creak() : snd.click();
      game.save();
      if (was) return;
      if (i === 0) return ui.toast('Üst çekmece: renkli yapışkan notlar ve kalemler. Masaya bir not iliştirmek ister misin? Alttan Not\'a dokun.', 3600);
      if (i === 1) {
        const L = ['Eski bir mektup: "Kendine iyi bak, ara sıra pencereden dışarı bak."', 'Bir kartpostal: arkasında "Buradan sevgiler" yazıyor.', 'Küçük bir defter: ilk sayfada yarım kalmış bir liste.'];
        return ui.toast(L[Math.floor(Math.random() * L.length)], 4200);
      }
      const T = ['Bir kare bitter çikolata buldun. Mola hak edildi 🍫', 'Şekerlemeler! Bir tane al, gerisi sonraya 🍬', 'Kuruyemiş paketi. Beyne iyi gelir 🥜'];
      return ui.toast(T[Math.floor(Math.random() * T.length)], 3200);
    }
    if (id === 'board') return actions.openBoard();
    // boş bir yere (masanın kendisi, duvar, pencere) dokununca odaya dön
    snd.click();
    return setView('room');
  }
  if (view === 'shelf') {
    const id = room.hit(x, y);
    if (id && id.startsWith('game:')) { snd.click(); return ui.openGames(id.slice(5)); }
    if (id === 'dice') { snd.plop(); room.rollDice().then(([a, b]) => { snd.click(); ui.toast(`🎲 ${a} + ${b} = ${a + b}${a === b ? ' · çift geldi!' : ''}`, 2200); }); return; }
    if (id && id.startsWith('book:')) return ui.openBook(+id.slice(5));
    if (id === 'radio') { ui.radioTab = s.radio.src === 'net' ? 'net' : 'local'; return ui.openSheet('radio'); }
    snd.click();
    return setView('room');
  }
  // akvaryum görünümü
  if (game.tapPearl(x, y)) return;
  if (game.tapChest(x, y, tNow)) return;
  if (tank.hitHood(x, y) && s.equip.on.light) {
    s.tankLight = !s.tankLight;
    snd.click();
    return ui.toast(s.tankLight ? 'Akvaryum ışığı açıldı.' : 'Akvaryum ışığı kapandı. Balıklar dinleniyor.');
  }
  if (!zenOn()) {
    const f = game.fish.find((f) => f.hit(x, y, game.k));
    if (f && !(ui.toolsOpen && game.tool !== 'feed')) return ui.fishCard(f);
  }
  if (tank.inWater(x, y) || (tank.contains(x, y) && y < tank.surfY)) {
    const now = performance.now();
    if (now - lastFeed < 140) return;
    lastFeed = now;
    game.dropFood(x, y);
    return;
  }
  if (!tank.hitStand(x, y) && !zenOn()) setView('room');
}

function toggleCurtain(s) {
  s.room.curtainOpen = !s.room.curtainOpen;
  snd.click();
  const wi = timeInfo();
  game.hint('window', 'Perdeye dokun: perdeyi açıp kapat. Cama dokun: pencereyi aç, dışarının sesi gelsin.', 2600);
  return ui.toast(s.room.curtainOpen ? (wi.snow > 0.3 ? 'Perdeler açıldı. Dışarıda lapa lapa kar yağıyor.' : wi.rain > 0.3 ? 'Perdeler açıldı. Dışarıda yağmur var, camlar buğulu.' : 'Perdeler açıldı. Gün ışığı yosunu biraz besler.') : 'Perdeler kapandı.');
}

function outsideText(w) {
  if (w.storm) return 'Pencereyi açtın. Rüzgâr perdeleri savuruyor, uzaklarda gök gürlüyor.';
  if (w.snow > 0.3) return 'Pencereyi açtın. Soğuk hava doldu odaya, kar sessizce yağıyor. Akvaryum suyu soğuyabilir.';
  if (w.rain > 0.3) return 'Pencereyi açtın. Yağmurun sesi odaya doldu, toprak kokusu geliyor.';
  if (w.night > 0.6) return w.winter ? 'Pencereyi açtın. Ayaz bir gece, uzaktan şehrin uğultusu geliyor.' : 'Pencereyi açtın. Gece serinliği ve cırcır böcekleri.';
  if (w.winter) return 'Pencereyi açtın. Soğuk ama berrak bir hava, birkaç serçe ötüşüyor. Oda soğuyabilir.';
  return 'Pencereyi açtın. Kuş sesleri ve uzaktan şehrin uğultusu geliyor.';
}

function petCat() {
  const wasAsleep = room.cat.mode === 'sleep';
  room.wakeCat(16);
  room.petCat();
  if (wasAsleep) ui.toast('Kedi uyandı, gerindi. Mırr…', 2200);
  snd.purr();
  game.tally('catPets', 1);
  game.hint('cat', 'Kedi mırlıyor. Balıkları izlemeyi çok seviyor ama camın ardında kalmaları iyi.');
}

// ---------- Zen ----------
let zenTimer;
function pokeZen() {
  const btn = document.getElementById('zenExit');
  btn.classList.remove('hide');
  clearTimeout(zenTimer);
  zenTimer = setTimeout(() => btn.classList.add('hide'), 2800);
}
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && zenOn()) document.body.classList.remove('zen');
});

// ---------- Açılış ----------
const startBtn = document.getElementById('btnStart');
{
  // duruma göre karşılama: günün saati, tarih, odak özeti
  const d = new Date(), hr = d.getHours(), f = S().focus || {};
  const [ico, hi] = hr < 5 ? ['🌙', 'Gece kuşu'] : hr < 11 ? ['☀️', 'Günaydın'] : hr < 17 ? ['🌤', 'İyi günler'] : hr < 21 ? ['🌇', 'İyi akşamlar'] : ['🌙', 'İyi geceler'];
  document.getElementById('introIco').textContent = ico;
  document.getElementById('introHi').textContent = hi;
  const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'], mons = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const today = f.day === game.today() && f.todayMin ? ` · bugün ${Math.round(f.todayMin)} dk odaklandın` : '';
  document.getElementById('introSub').textContent = `${d.getDate()} ${mons[d.getMonth()]} ${days[d.getDay()]}${today}`;
  const tips = hr < 11 ? ['Güne bir çayla başla, ilk işin tek bir şey olsun.', 'Pencereyi aç, sabah havası içeri dolsun.'] : hr < 17 ? ['Kısa bir odak turu, sonra bir mola.', 'Su içmeyi unutma.'] : ['Lambayı yak, radyoyu aç, yavaşla.', 'Günü kapatmadan yarına bir not bırak.'];
  document.getElementById('introTip').textContent = tips[d.getDate() % tips.length];
  startBtn.textContent = returning ? 'Köşeme dön' : 'Köşeme geç';
  document.getElementById('intro').addEventListener('click', (e) => { if (e.target !== startBtn && document.body.classList.contains('intro')) startBtn.click(); });
}
startBtn.onclick = () => {
  document.body.classList.remove('intro');
  if (!S().catGift) { S().catGift = 1; S().room.objs.cat = true; game.save(); }
  snd.init();
  snd.resume();
  snd.setSfx(S().sfx);
  radio.ch = S().radio.ch;
  radio.vol = S().radio.vol;
  applyRadio();
  amb.apply(S().mix);
  if (game.pendingWelcome) { ui.toast(game.pendingWelcome, 4500); game.pendingWelcome = null; }
  ui.updateTodayBadge();
  // özel gün mesajı (günde bir kez)
  {
    const oc = occasion(new Date(timeInfo().d), S());
    if (oc && oc.msg && S().occSeen !== game.today() + oc.key) { S().occSeen = game.today() + oc.key; setTimeout(() => ui.toast(oc.msg, 5000), 1800); }
  }
  persist();
  // ilk açılışta kısa kullanım turu (bitince "Bugün" paneli açılır)
  if (!S().tourDone) {
    S().todaySeen = game.today();
    setTimeout(() => actions.tour.start(), 700);
    return;
  }
  // günün ilk açılışında (ve liste boşsa) "Bugün" panelini nazikçe aç
  if (returning && S().todaySeen !== game.today()) {
    S().todaySeen = game.today();
    const L = (S().today3 || {})[game.today()];
    if (!L || !L.some((x) => x.t)) setTimeout(() => { if (!document.querySelector('.ov.open')) ui.openToday(); }, 900);
  }
  if (!returning) {
    setTimeout(() => ui.banner('Hoş geldin', 'Çalışma Köşen', 'Odaklan, not al, müziğini aç. Pencereden dünya akıp gitsin.'), 500);
    setTimeout(() => game.hint('start', 'Alttaki menüden Odak, Takvim, Sesler ve Not\'a ulaşırsın. İki parmakla yakınlaştırıp bakabilirsin. Masaya dokun: yaklaş. Odada sağa sola kaydırarak kitaplığa ve akvaryuma bakabilirsin.'), 4500);
  }
};

// ---------- Ekran açık kalsın (yalnızca odak/pencere izleme sırasında) ----------
let wakeLock = null;
async function syncWake() {
  const want = !document.hidden && (document.body.classList.contains('watch') || focus.info().running || (power && power.on));
  try {
    if (want && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!want && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
  } catch (e) { wakeLock = null; }
}
setInterval(syncWake, 3000);
document.addEventListener('visibilitychange', syncWake);

document.addEventListener('visibilitychange', () => {
  // müzik arka planda da çalsın: yalnızca radyo ve ortam sesi kapalıysa sustur
  const keep = S().radio.on || Object.values(S().mix || {}).some((v) => v > 0);
  if (document.hidden) { game.save(); if (!keep && snd.ctx) snd.ctx.suspend(); }
  else snd.touch();
});
// Hiç ses yokken ses motorunu uyut: açık kalan motor telefonun ses donanımını sürekli çalıştırır.
setInterval(() => {
  const s = S(), ti = timeInfo();
  snd.setHum(view === 'tank');
  const need = (s.radio.on && s.radio.src !== 'net') || Object.values(s.mix || {}).some((v) => v > 0)
    || (!document.hidden && (s.room.windowOpen || ti.rain > 0.1 || (view === 'tank' && s.sfx)));
  snd.idle(need);
}, 1500);
window.addEventListener('pagehide', () => game.save());

// ---------- Oda eşyası küçük resimleri ----------
const THUMB_BOX = {
  armchair: [20, 520, 380, 320], floorlamp: [380, 280, 150, 550], monstera: [2100, 420, 360, 410],
  painting: [30, 180, 190, 230], fairy: [0, 20, 420, 140], cat: [660, 730, 200, 150],
  frames: [228, 280, 168, 180], wallshelf: [228, 166, 168, 120], pouf: [160, 740, 200, 150],
  pendant: [620, 10, 140, 230], macrame: [836, 10, 140, 420], candles: [1440, 405, 100, 85],
};
function roomThumb(c, key, it, w, h) {
  if (it.cat === 'wall') {
    c.fillStyle = it.color; c.fillRect(w * 0.1, 6, w * 0.8, h - 16);
    c.fillStyle = '#f3efe6'; c.fillRect(w * 0.1, h - 18, w * 0.8, 8);
    return;
  }
  if (it.cat === 'cabinet') {
    const sc = Math.min(w / 260, h / 170), wd = ROOMITEMS[S().room.style.stand].wood;
    c.save(); c.translate(w / 2, h - 4); c.scale(sc, sc); c.translate(-ROOM.CX, -F);
    tank.drawCabinet(c, { s: S(), t: 0, night: 0 }, wd, F - 150, key, ROOM.CX - 115, 230);
    c.restore();
    return;
  }
  if (it.cat === 'stand') {
    c.fillStyle = it.wood[0]; c.fillRect(w / 2 - 40, h - 46, 80, 40);
    c.fillStyle = it.wood[1]; c.fillRect(w / 2 - 44, h - 50, 88, 7);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.strokeRect(w / 2 - 34, h - 40, 32, 28); c.strokeRect(w / 2 + 2, h - 40, 32, 28);
    c.fillStyle = 'rgba(150,220,220,0.4)'; c.fillRect(w / 2 - 36, h - 70, 72, 20);
    return;
  }
  if (it.cat === 'curtain') {
    c.fillStyle = it.color;
    for (let i = 0; i < 5; i++) { c.globalAlpha = i % 2 ? 0.85 : 1; c.fillRect(w / 2 - 35 + i * 14, 8, 14, h - 16); }
    c.globalAlpha = 1;
    return;
  }
  if (it.cat === 'rug') {
    if (key === 'rug_none') { c.strokeStyle = 'rgba(255,255,255,0.4)'; c.setLineDash([4, 4]); c.strokeRect(w / 2 - 40, h / 2 - 14, 80, 28); return; }
    c.fillStyle = key === 'rug_kilim' ? '#9c2f2a' : '#ece4d4';
    c.beginPath(); c.ellipse(w / 2, h / 2, 50, 20, 0, 0, TAU); c.fill();
    if (key === 'rug_kilim') { c.fillStyle = '#e9b44c'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w / 2 - 30 + i * 20, h / 2 - 8); c.lineTo(w / 2 - 22 + i * 20, h / 2); c.lineTo(w / 2 - 30 + i * 20, h / 2 + 8); c.lineTo(w / 2 - 38 + i * 20, h / 2); c.fill(); } }
    return;
  }
  const [bx, by, bw, bh] = THUMB_BOX[key];
  const sc = Math.min(w / bw, h / bh) * 0.95;
  c.translate(w / 2 - (bx + bw / 2) * sc, h / 2 - (by + bh / 2) * sc);
  c.scale(sc, sc);
  const env = { t: 0, night: 0, hour: 12, tankTop: 300, s: { room: { objs: {}, style: S().room.style, lampOn: false }, equip: { on: {} } }, date: new Date() };
  const saved = room.regions, savedCat = room.catPos;
  ({ frames: () => room.drawFrames(c, env), wallshelf: () => room.drawWallShelf(c, env), pouf: () => room.drawPouf(c, env), pendant: () => room.drawPendant(c, env), macrame: () => room.drawMacrame(c, env), candles: () => { room.drawCandles(c, env, false); room.drawFlames(c, env); }, armchair: () => room.drawArmchair(c, env), floorlamp: () => room.drawLamp(c, env), monstera: () => room.drawMonstera(c, env), painting: () => room.drawPainting(c, env), fairy: () => room.drawFairy(c, env, false), cat: () => room.drawCat(c, { ...env, focus: null }, null) })[key]();
  room.regions = saved;
  room.catPos = savedCat;
}

// ---------- Bakım aletlerinin çizimi ----------
function drawTool(c, t) {
  if (view !== 'tank' || !ui.toolsOpen) return;
  const T = tank.T, p = game.ptr, tool = game.tool;
  if (tool === 'drain') {
    if (!T.bowl) drawBucket(c, T.x + T.w + 90, F, Math.min(1, game.drained * 3), true);
    if (!p) return;
    if (T.bowl) {
      // bardak
      c.save();
      c.translate(p.x, p.y);
      c.fillStyle = 'rgba(230,248,250,0.35)';
      roundRect(c, -20, -30, 40, 52, 6);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.8)';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = `rgba(110,140,90,${0.35 + S().water.P * 0.4})`;
      roundRect(c, -18, -4, 36, 24, 5);
      c.fill();
      c.restore();
    } else {
      const bx = T.x + T.w + 90;
      c.strokeStyle = 'rgba(200,235,235,0.75)';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(bx - 10, F - 60);
      c.bezierCurveTo(bx, T.y - 80, T.x + T.w - 20, T.y - 70, p.x, p.y - 90);
      c.stroke();
      c.fillStyle = 'rgba(220,245,250,0.4)';
      roundRect(c, p.x - 11, p.y - 92, 22, 92, 5);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.85)';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = 'rgba(120,100,60,0.5)';
      for (let i = 0; i < 4; i++) c.fillRect(p.x - 4 + ((i * 7) % 8), p.y - ((t * 120 + i * 22) % 88), 3, 3);
    }
  } else if (tool === 'refill' && p) {
    const sx = clamp(p.x, T.x + 20, T.x + T.w - 20);
    const sy = T.y - (T.bowl ? 40 : 60);
    const pour = S().water.L < 1;
    if (pour) {
      const g = c.createLinearGradient(sx, sy, sx, tank.surfY);
      g.addColorStop(0, 'rgba(220,245,255,0.8)');
      g.addColorStop(1, 'rgba(220,245,255,0.35)');
      c.fillStyle = g;
      c.fillRect(sx - 3 + Math.sin(t * 20) * 0.6, sy, 6, tank.surfY - sy);
    }
    c.save();
    c.translate(sx + 26, sy - 10);
    c.rotate(pour ? -0.7 : -0.2);
    if (T.bowl) {
      c.fillStyle = 'rgba(230,248,250,0.4)';
      c.beginPath(); c.moveTo(-26, -40); c.lineTo(22, -40); c.lineTo(18, 30); c.lineTo(-22, 30); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(160,220,240,0.5)'; c.fillRect(-21, -6, 38, 34);
      c.beginPath(); c.moveTo(22, -30); c.quadraticCurveTo(40, -20, 20, 16); c.stroke();
    } else {
      drawBucket(c, 0, 30, 0.8, false);
    }
    c.restore();
  } else if (tool === 'wipe' && p) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(Math.sin(t * 12) * 0.08);
    c.fillStyle = '#f1d65a';
    roundRect(c, -26, -16, 52, 22, 6);
    c.fill();
    c.fillStyle = '#4f9a52';
    roundRect(c, -26, 4, 52, 10, 4);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-18 + i * 7, -8 + (i % 2) * 6, 2, 0, TAU); c.fill(); }
    c.restore();
  } else if (tool === 'filter' && p) {
    c.strokeStyle = 'rgba(255,255,255,0.25)';
    c.lineWidth = 6;
    c.beginPath(); c.arc(p.x, p.y, 30, 0, TAU); c.stroke();
    c.strokeStyle = '#8ff0dc';
    c.beginPath(); c.arc(p.x, p.y, 30, -Math.PI / 2, -Math.PI / 2 + game.filterProg * TAU); c.stroke();
    c.fillStyle = '#3f4448';
    roundRect(c, p.x - 12, p.y - 16, 24, 32, 6);
    c.fill();
  }
}

function drawBucket(c, x, y, fill, floor) {
  c.save();
  c.translate(x, y);
  c.fillStyle = '#5b8fb0';
  c.beginPath(); c.moveTo(-36, -70); c.lineTo(36, -70); c.lineTo(28, 0); c.lineTo(-28, 0); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(-30, -66, 8, 60);
  if (fill > 0.02) {
    c.fillStyle = floor ? `rgba(110,130,80,0.85)` : 'rgba(160,220,240,0.9)';
    c.beginPath(); c.ellipse(0, -70 + 4, 34, 6, 0, 0, TAU); c.fill();
  }
  c.strokeStyle = '#3e6c88'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, -70, 36, 7, 0, 0, TAU); c.stroke();
  c.strokeStyle = '#999'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, -70, 34, Math.PI, TAU); c.stroke();
  c.restore();
}

// ---------- Döngü ----------
let last = performance.now(), t = 0, tNow = 0;
// ---------- Pil dostu kare hızı ----------
// Telefon ısınmasın diye: parmakla kaydırırken 60, dokunmanın hemen ardından 24, akvaryuma bakarken 15,
// oda sakinken 10 kare. 20 sn dokunulmazsa (kullanıcı çalışıyor) bir kademe daha iner: 10 ve 6.
// Yağmur, kar ve uçan kuş hızlı hareket ettiği için biraz daha sık çizilir. Tam ekran pencerede oda durur.
let lastInput = performance.now(), pendT = 0, pendR = 0, sceneDirty = true;
const covers = document.getElementsByClassName('ov open');
const sheetWrap = document.getElementById('sheetWrap');
for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'keydown', 'resize']) window.addEventListener(ev, (e) => {
  if (ev === 'pointermove' && !e.buttons) return; // fareyi gezdirmek dokunma sayılmaz
  lastInput = performance.now();
  sceneDirty = true;
  if (pendT) { clearTimeout(pendT); pendT = 0; pendR = requestAnimationFrame(frame); }
}, { passive: true, capture: true });

let weatherFast = false; // yağmur ya da kar yağıyor mu
const camMoving = (tg) => Math.abs(tg.x - base.x) * base.s > 0.4 || Math.abs(tg.y - base.y) * base.s > 0.4 || Math.abs(tg.s - base.s) / tg.s > 0.0008;
const zooming = () => zoom.hold || zoom.k > 1.001 || !!zoom.aim;
const isCovered = () => covers.length > 0 && !game.trans;
function frameBudget(now) {
  const recent = now - lastInput < 600;
  if (isCovered()) return recent ? 100 : 500;
  if (camMoving(camTarget()) || game.trans) return 1000 / 60;
  if (zooming()) return zoom.hold && now - lastInput > 150 ? 1000 / 30 : 1000 / 60;
  if (down && down.moved) return 1000 / 60;
  if (sheetWrap.classList.contains('open')) return recent ? 1000 / 15 : 1000 / 5;
  if (!eco()) return 1000 / 30;
  if (recent) return 1000 / 24;
  const away = now - lastInput > 20000, fast = weatherFast || room.bird.st === 'in' || room.bird.st === 'out';
  if (view === 'tank') return 1000 / (ui.toolsOpen ? 24 : away ? 10 : 15);
  if (view === 'window') return 1000 / (fast ? (away ? 10 : 12) : away ? 6 : 10);
  return 1000 / (away ? (fast ? 8 : 6) : 10);
}
function schedule() {
  if (pendR || pendT) return;
  const wait = frameBudget(performance.now()) - (performance.now() - last) - 6;
  // uzun aralıkta ekranı 60-120 kez uyandırmak yerine zamanlayıcıyla bekle
  if (wait > 12) pendT = setTimeout(() => { pendT = 0; pendR = requestAnimationFrame(frame); }, wait);
  else pendR = requestAnimationFrame(frame);
}

// ---------- Durağan katmanlar ----------
// Duvar, zemin ve eşyalar bir kez çizilip saklanır; her karede yalnızca hareketli yerler yenilenir.
const LY = { key: '', bkey: '', regB: [], regM: [], covered: false };
const STILL_T = 7; // durağan eşyaların donmuş zamanı (yapraklar vb.)
function layer(n) {
  let c = LY[n];
  if (!c) { c = LY[n] = document.createElement('canvas'); c.g = c.getContext('2d'); }
  if (c.width !== canvas.width || c.height !== canvas.height) { c.width = canvas.width; c.height = canvas.height; }
  return c;
}
const camTf = (g) => g.setTransform(dpr * cam.s, 0, 0, dpr * cam.s, dpr * (W / 2 - cam.x * cam.s), dpr * (H / 2 - cam.y * cam.s));
function onScreen(x, y, w, h) {
  const a = toScreen(x, y), b = toScreen(x + w, y + h);
  return b.x > 0 && b.y > 0 && a.x < W && a.y < H;
}
const winBox = () => { const L = LAYOUT.WIN; return [L.x - 70, L.y - 60, L.w + 140, L.h + 190]; };
const tankBox = () => { const T = tank.T; return [T.x - 60, T.y - 90, T.w + 120, T.h + 130]; };
function clear(c) {
  c.g.setTransform(1, 0, 0, 1, 0, 0);
  c.g.globalAlpha = 1;
  c.g.globalCompositeOperation = 'source-over';
  c.g.clearRect(0, 0, c.width, c.height);
  camTf(c.g);
}
// Gerekirse katmanları yeniler; yenilendiyse true döner.
function buildLayers(env, envS) {
  const s = env.s, camKey = [canvas.width, canvas.height, cam.x, cam.y, cam.s].join();
  // masadaki saat ve sayaç saniyede bir değişir; masa görünmüyorsa seyrek yenile
  const beat = Math.floor(Date.now() / (view === 'tank' || view === 'window' ? 5000 : 1000));
  const key = [camKey, beat, env.watch, view].join('|');
  if (key === LY.key) return false;
  const bkey = camKey + JSON.stringify([s.design, s.room, env.wall, Math.round(env.night * 40)]);
  if (bkey !== LY.bkey && !env.watch) {
    const c = layer('back');
    clear(c);
    room.regions = [];
    room.drawBase(c.g, envS);
    LY.regB = room.regions;
    LY.bkey = bkey;
  }
  const m = layer('mid');
  clear(m);
  room.regions = [];
  room.drawMid(m.g, envS);
  tank.drawStand(m.g, envS);
  LY.regM = room.regions;
  const l = layer('light');
  clear(l);
  room.drawLights(l.g, envS);
  tank.drawLights(l.g, envS);
  LY.key = key;
  return true;
}
const blit = (c, op) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (op) ctx.globalCompositeOperation = op;
  ctx.drawImage(c, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  camTf(ctx);
};
// yalnızca hareketli kutuları kapsayan kırpma (cihaz pikseline oturtulur, dikiş izi kalmaz)
function clipLive() {
  const boxes = [winBox(), tankBox()];
  if (S().room.objs.cat) boxes.push([LAYOUT.CAT_X - 100, F - 130, 210, 210]);
  if (room.steam) boxes.push([room.steam.x - 30, room.steam.top - 140, 60, 100]);
  if (room.notes.length) boxes.push([LAYOUT.SHELF_X + 10, 250, 120, 220]);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  for (const [x, y, w, h] of boxes) {
    const a = toScreen(x, y), b = toScreen(x + w, y + h);
    const x0 = Math.floor(clamp(a.x, 0, W) * dpr), y0 = Math.floor(clamp(a.y, 0, H) * dpr), x1 = Math.ceil(clamp(b.x, 0, W) * dpr), y1 = Math.ceil(clamp(b.y, 0, H) * dpr);
    if (x1 > x0 && y1 > y0) ctx.rect(x0, y0, x1 - x0, y1 - y0);
  }
  ctx.clip();
}

let looping = true, nextUi = 0;
function resumeLoop() { if (looping) return; looping = true; last = performance.now(); sceneDirty = true; LY.key = ''; if (!pendR && !pendT) pendR = requestAnimationFrame(frame); }
function frame(now) {
  pendR = 0;
  if (power && power.on) { looping = false; return; } // karanlık ekranda çizim tamamen durur
  if (now - last < frameBudget(now) - 5) return schedule();
  const el = clamp((now - last) / 1000, 0, 1);
  last = now;
  t += el;
  tNow = t;
  const s = S();
  const ti = timeInfo();
  const { d, h, night } = ti;
  weatherFast = ti.rain > 0.1 || ti.snow > 0.1;
  if (ti.storm && Math.random() < el / 22) { flash = 1; setTimeout(() => snd.thunder(), 700 + Math.random() * 1500); }
  flash = Math.max(0, flash - el * 2.2);
  snd.outsideTick(el, { open: !!S().room.windowOpen, rain: ti.rain, snow: ti.snow || 0, storm: ti.storm || 0, cloud: ti.cloud, night, winter: ti.winter || 0 });
  const env = {
    t, dt: el, night, hour: h, date: d, s, rain: ti.rain, snow: ti.snow, winter: ti.winter, windowOpen: !!s.room.windowOpen, cloud: ti.cloud, storm: ti.storm, flash: flash > 0.6 ? 1 : flash,
    radioOn: !!s.radio.on, radioCh: s.radio.ch, radioVol: s.radio.vol,
    view: wx.city(s).view, recipe: wx.city(s).recipe, seed: cityHash(wx.city(s).id), fog: ti.fog || 0, wind: ti.wind || 0,
    shelfView: view === 'shelf', focus: focus.info(), tankTop: tank.T.y, tankR: tank.T.x + tank.T.w, heating: game.heating, wall: ROOMITEMS[s.room.style.wall].color,
  };
  focus.tick();
  // seyrek karede zaman geri kalmasın: benzetimi küçük adımlara böl
  const steps = Math.max(1, Math.ceil(el / 0.05)), dt = el / steps;
  for (let i = 0; i < steps; i++) {
    tank.layout(s.stage, s.water.L);
    game.update(dt, env);
    tank.layout(s.stage, s.water.L);
    tank.update(dt, env);
    room.update(dt, env);
  }
  if (zenOn()) game.tally('zenSec', el);
  if (s.radio.on) game.tally('radioSec', el);

  // kamera: hedefe yumuşak yaklaş, çok yaklaşınca tam otur
  const tg = camTarget(), k = 1 - Math.exp(-Math.min(el, 0.05) * 5);
  if (camMoving(tg)) {
    base.x += (tg.x - base.x) * k;
    base.y += (tg.y - base.y) * k;
    base.s += (tg.s - base.s) * k;
  } else Object.assign(base, tg);
  env.watch = view === 'window' && Math.abs(base.s - tg.s) / tg.s < 0.04;
  if (zoom.aim) {
    const q = 1 - Math.exp(-Math.min(el, 0.05) * 7), a = zoom.aim;
    if (now > zoom.idle) zoom.aim = null;
    else { zoom.k += (a.k - zoom.k) * q; zoom.x += (a.x - zoom.x) * q; zoom.y += (a.y - zoom.y) * q; }
  }
  // parmaklar kalkınca yakınlaştırma geri döner
  if (!zoom.hold && zoom.k > 1 && now > zoom.idle) {
    const b = Math.exp(-Math.min(el, 0.05) * 9);
    zoom.k = 1 + (zoom.k - 1) * b;
    zoom.x *= b;
    zoom.y *= b;
    zoomClamp();
    if (zoom.k < 1.004) { zoom.k = 1; zoom.x = zoom.y = 0; sceneDirty = true; }
  }
  if (LY.zoomed !== zooming()) { LY.zoomed = zooming(); document.body.classList.toggle('zoomed', LY.zoomed); }
  cam.s = base.s * zoom.k;
  cam.x = base.x - (zoom.k * W / 2 + zoom.x - W / 2) / cam.s;
  cam.y = base.y - (zoom.k * H / 2 + zoom.y - H / 2) / cam.s;

  if (now >= nextUi) { nextUi = now + 480; ui.refresh(); }
  // tam ekran bir pencere açıkken arkadaki oda olduğu gibi kalır
  const covered = isCovered();
  if (covered && LY.covered && !sceneDirty) return schedule();
  LY.covered = covered;
  render(env, now, !covered && (camMoving(tg) || zooming() || !!game.trans || !eco() || now - lastInput < 600 || room.busy(env)));
  sceneDirty = false;
  schedule();
}

function render(env, now, live) {
  const s = env.s, night = env.night;
  const envS = eco() ? { ...env, t: STILL_T } : env;
  const seeWin = env.watch || onScreen(...winBox()), seeTank = !env.watch && onScreen(...tankBox());
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  let clipped = false;
  if (live) {
    // hareket var: her şeyi doğrudan çiz
    LY.key = LY.bkey = '';
    camTf(ctx);
    room.regions = [];
    if (!env.watch) room.drawBase(ctx, envS);
    if (seeWin) room.drawWindow(ctx, env);
    room.drawMid(ctx, envS);
    tank.drawStand(ctx, envS);
  } else {
    const fresh = buildLayers(env, envS);
    if (!fresh && !sceneDirty && !env.flash && !flash && !room.hearts.length && !game.flying.length && !ui.toolsOpen && (view === 'room' || view === 'desk' || view === 'shelf')) {
      ctx.save();
      clipLive();
      clipped = true;
    }
    camTf(ctx);
    room.regions = [...LY.regB];
    if (!env.watch) blit(LY.back);
    if (seeWin) room.drawWindow(ctx, env);
    blit(LY.mid);
    room.regions.push(...LY.regM);
  }
  room.drawFx(ctx, env);

  if (seeTank) {
    tank.begin(ctx);
    tank.drawWater(ctx, env);
    const fish = [...game.fish].sort((a, b) => a.z - b.z);
    const dD = (dd, glow) => { const p = tank.decorPos(dd); drawDecor(ctx, dd, p.x, p.y, p.k, t, glow ? night : 0, glow); };
    for (const dd of s.decor) if (dd.z < 0.5) dD(dd, false);
    for (const f of fish) if (f.z < 0.5 && f.sp.kind !== 'snail') f.draw(ctx, game.k, t, 0);
    for (const dd of s.decor) if (dd.z >= 0.5) dD(dd, false);
    for (const f of fish) if (f.z >= 0.5 && f.sp.kind !== 'snail') f.draw(ctx, game.k, t, 0);
    game.drawItems(ctx, t);
    tank.drawInteriorFront(ctx, env);
    for (const dd of s.decor) dD(dd, true);
    for (const f of fish) if (f.sp.glow || f.jelly) f.draw(ctx, game.k, t, night, true);
    tank.drawAlgae(ctx, env);
    for (const f of fish) if (f.sp.kind === 'snail') f.draw(ctx, game.k, t, 0);
    tank.drawThermo(ctx, env);
    if (s.medT > 0) {
      ctx.fillStyle = `rgba(70,150,210,${0.12 * Math.min(1, s.medT / 20)})`;
      ctx.fillRect(tank.T.x, tank.surfY, tank.T.w, tank.T.h);
    }
    tank.end(ctx);
    tank.drawGlass(ctx, env);
  }
  if (!env.watch) {
    room.drawFront(ctx, env, tank);
    room.drawPostits(ctx, env);
  }
  drawTool(ctx, t);

  // gece / kapalı perde karartması (akvaryum içi hariç)
  const dark = Math.max(0, night * ((s.room.objs.floorlamp && s.room.lampOn) || (s.room.objs.pendant && s.room.pendantOn !== false) || (s.desk && s.desk.lamp) ? 0.5 : 0.62) + (1 - night) * ((s.room.curtainOpen ? 0 : 0.22) + env.cloud * 0.12) - env.flash * 0.25);
  if (dark > 0.01) {
    const a = toWorld(0, 0), b = toWorld(W, H);
    ctx.beginPath();
    ctx.rect(a.x - 10, a.y - 10, b.x - a.x + 20, b.y - a.y + 20);
    tank.pathInto(ctx);
    ctx.fillStyle = `rgba(8,14,32,${dark})`;
    ctx.fill('evenodd');
  }
  if (live) {
    room.drawLights(ctx, envS);
    tank.drawLights(ctx, envS);
  } else blit(LY.light, 'lighter');
  room.drawNotes(ctx);
  if (clipped) ctx.restore();

  // ekran katmanı
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (game.trans) {
    const a = Math.sin(Math.PI * clamp(game.trans.p, 0, 1));
    ctx.fillStyle = `rgba(13,47,60,${a})`;
    ctx.fillRect(0, 0, W, H);
    if (a > 0.5) {
      ctx.fillStyle = `rgba(244,251,251,${(a - 0.5) * 2})`;
      ctx.font = '700 18px Nunito, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Yeni akvaryum kuruluyor…', W / 2, H / 2);
    }
  }
  game.drawFlying(ctx, t);
}
pendR = requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
power = new Power({ focus, game, ui, snd, onResume: resumeLoop });
actions.power = power;
actions.tour = new Tour((finished) => {
  S().tourDone = 1; game.save();
  if (finished) setTimeout(() => ui.openToday(), 250);
});
window.__power = power;
window.__game = game;
window.__view = (v) => setView(v);
window.__room = room;
window.__dbg = () => ({ cam: { ...cam }, tg: camTarget(), view, W, H, regions: room.regions });

// Bugüne ait bir not varsa hatırlat
setTimeout(() => {
  const d = new Date(), n = (S().notes || {})[`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`];
  if (n) ui.toast('Takviminde bugün için bir notun var: ' + (n.length > 70 ? n.slice(0, 70) + '…' : n), 6000);
}, 5000);
