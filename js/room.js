// Oda: duvar, pencere, kitaplık, radyo, saat ve yerleştirilebilir eşyalar.
import { ROOM, ROOMITEMS, LAYOUT } from './data.js';
import { BOOKS } from './books.js';
import { drawWindowSeason, drawSeasonDecor } from './seasonal.js';
import { quoteOfDay } from './quotes.js';
import { drawRecipe } from './scenes.js';
import { TAU, lerp, clamp, rand, seeded, mix, css } from './util.js';

const F = ROOM.FLOOR;
const SHELF = { x: LAYOUT.SHELF_X, y: 250, w: 360, h: F - 250 };
const WIN = LAYOUT.WIN;
export const WALL_COLORS = ['#cbd5c0', '#ece2cf', '#c4d8e2', '#d9ad94', '#e8c8c0', '#d6cce4', '#f1dcb4', '#b9cbb8', '#9fb3a6', '#33405a', '#4a3a3a', '#e9e6e0'];
export const WALL_PATTERNS = { plain: 'Düz', stripe: 'Çizgili', wainscot: 'Lambri', brick: 'Tuğla', flower: 'Çiçekli', dots: 'Puantiye', grid: 'Ekose', stars: '✦ Yıldızlı' };
// Odak saatiyle açılan ödüller (dakika cinsinden eşik)
export const REWARDS = [
  { id: 'coats', min: 60, ico: '🐈', name: 'Kedi renkleri', desc: 'Kedine yeni bir tüy rengi seç.' },
  { id: 'stars', min: 180, ico: '✦', name: 'Yıldızlı duvar', desc: 'Duvarına minik altın yıldızlar.' },
  { id: 'collar', min: 360, ico: '🔔', name: 'Çıngıraklı tasma', desc: 'Kedine renkli bir tasma tak.' },
  { id: 'terrazzo', min: 600, ico: '◐', name: 'Terrazzo zemin', desc: 'Renkli taş parçacıklı şık bir zemin.' },
  { id: 'moon', min: 1200, ico: '🌕', name: 'Ay lambası', desc: 'Kitaplığın üstünde parlayan bir ay.' },
];
export const CAT_COATS = { tabby: ['Tekir', '#e2a35e', '#b06d35', '#f7e6cc'], grey: ['Duman', '#9aa0a8', '#6c727a', '#e6e8ec'], black: ['Kömür', '#3a3a40', '#26262a', '#5a5a62'], cream: ['Süt', '#f3e6d2', '#d9c2a2', '#fffaf2'], ginger: ['Zencefil', '#d9773a', '#a8521f', '#f6d9b8'] };
export const COLLARS = ['#e8506a', '#3f8f98', '#f2c14e', '#7a5cc4', '#4f8a4a'];
export const FLOORS = { terrazzo: ['Terrazzo', '#e9e1d6', '#cfc4b4'], oak: ['Meşe', '#b88c62', '#8a6342'], light: ['Açık Ahşap', '#dcc39c', '#b89b72'], walnut: ['Ceviz', '#7a5236', '#4e321f'], herring: ['Balıksırtı', '#c49a6c', '#946c46'], tile: ['Karo', '#e6dccb', '#c9bba4'], grey: ['Gri Parke', '#a8a29a', '#7a746c'] };
export const SHELF_STYLES = { walnut: ['Ceviz', '#8a5e3c', '#6a4329', '#5a3a24'], oak: ['Meşe', '#c99a6b', '#9c7048', '#7a5636'], white: ['Beyaz', '#f2efe9', '#d6cfc3', '#c9c0b2'], sage: ['Adaçayı', '#9fb39a', '#7d9478', '#6a8066'], black: ['Siyah', '#3a3a3e', '#26262a', '#1c1c20'], pink: ['Pudra', '#e8c3bd', '#cfa39c', '#b88a84'] };
export const SHELF_SHAPES = { classic: 'Klasik', arch: 'Kemerli', crown: 'Taç Pervazlı', legs: 'Ayaklı' };
export const DESK_STYLES = {
  oak: { name: 'Meşe', wood: ['#c99a6b', '#9c7048'], top: '#d9ab7b' },
  walnut: { name: 'Ceviz', wood: ['#8a5d3b', '#5e3d25'], top: '#9a6a45' },
  white: { name: 'Beyaz', wood: ['#eeeae2', '#cfc8bb'], top: '#f7f4ee' },
  pine: { name: 'Çam', wood: ['#e3c391', '#c39a62'], top: '#ecd2a4' },
  sage: { name: 'Adaçayı', wood: ['#a9bba3', '#7f9479'], top: '#bccbb6' },
};
export const CHAIR_STYLES = { blush: ['#8c6440', '#d9b9a0'], sage: ['#6f7f62', '#b9c9a8'], navy: ['#3a4660', '#8a9bbf'], mustard: ['#8c6a2a', '#e6be6a'], cream: ['#a08c74', '#efe4d2'] };
export const POSTIT_COLORS = [['#fff3a3', '#f6e27a'], ['#ffd1dc', '#f7b3c4'], ['#c8f0d8', '#a8e2c0'], ['#cfe4ff', '#acd0fb'], ['#ffe0b8', '#f9c98d'], ['#e5d4ff', '#d1b8fb']];

export class Room {
  constructor() {
    const r = seeded(9);
    this.stars = Array.from({ length: 40 }, () => ({ x: r(), y: r(), s: 0.5 + r() * 1.5, p: r() * TAU }));
    this.clouds = Array.from({ length: 4 }, (_, i) => ({ x: i / 4 + r() * 0.2, y: 0.12 + r() * 0.35, s: 0.6 + r() * 0.6, sp: 0.004 + r() * 0.006 }));
    this.notes = [];
    this.noteT = 0;
    this.hearts = [];
    this.catBlink = 0;
    this.cat = { mode: 'sleep', t: 0, hold: 0 };
    this.bird = { st: 'none', t: 0, wait: 18 + Math.random() * 25, x: 0.6, hop: 0, look: 1 };
    this._prevPhase = null;
    this.regions = [];
    this.curtain = 1;
    this.win = 0;
  }

  style(s, cat) { return ROOMITEMS[s.room.style[cat]]; }
  has(s, id) { return !!s.room.objs[id]; }

  update(dt, env) {
    const target = env.s.room.curtainOpen ? 1 : 0;
    this.curtain += (target - this.curtain) * Math.min(1, dt * 3);
    this.win += ((env.s.room.windowOpen ? 1 : 0) - this.win) * Math.min(1, dt * 2.5);
    if (env.radioOn) {
      this.noteT -= dt;
      if (this.noteT <= 0) {
        this.noteT = rand(0.9, 1.8);
        this.notes.push({ x: SHELF.x + 60 + rand(-10, 10), y: 440, t: 0, ch: Math.random() < 0.5 ? '♪' : '♫', ph: rand(TAU) });
      }
    }
    for (const n of this.notes) n.t += dt;
    this.notes = this.notes.filter((n) => n.t < 3.2);
    // kedi: odak turu bitince uyanır, gerinir, bir süre oturup pencereyi izler
    const c = this.cat, ph = env.focus ? env.focus.phase : 'work';
    if (this._prevPhase === 'work' && ph !== 'work') this.wakeCat(28);
    this._prevPhase = ph;
    c.t += dt;
    if (c.mode === 'stretch' && c.t > 2.6) { c.mode = 'sit'; c.t = 0; }
    else if (c.mode === 'sit' && c.t > c.hold) { c.mode = 'sleep'; c.t = 0; }
    // kuş: gündüz, yağmursuz, perde açıkken ara sıra pervaza konar
    const b = this.bird, okB = env.night < 0.3 && (env.rain || 0) < 0.2 && !env.storm && this.curtain > 0.5;
    b.t += dt;
    if (b.st === 'none') {
      if (okB) b.wait -= dt;
      if (b.wait <= 0) { b.st = 'in'; b.t = 0; b.x = 0.1 + Math.random() * 0.3; b.from = Math.random() < 0.5 ? -1 : 1; }
    } else if (b.st === 'in' && b.t > 1.4) { b.st = 'perch'; b.t = 0; b.stay = 9 + Math.random() * 14; }
    else if (b.st === 'perch') {
      b.hop = Math.max(0, b.hop - dt * 4);
      if (Math.random() < dt * 0.5) { b.hop = 1; b.x = Math.min(0.42, Math.max(0.08, b.x + (Math.random() - 0.5) * 0.06)); }
      if (Math.random() < dt * 0.35) b.look = -b.look;
      if (b.t > b.stay || !okB) this.scareBird();
    } else if (b.st === 'out' && b.t > 1.4) { b.st = 'none'; b.wait = 35 + Math.random() * 60; }
    for (const h of this.hearts) h.t += dt;
    this.hearts = this.hearts.filter((h) => h.t < 1.6);
  }

  // ---------- Arka plan: duvar, tavan, zemin, pencere, kitaplık ----------
  // Üç parça: pencerenin arkası (drawBase), canlı pencere (drawWindow), önündeki durağan eşyalar (drawMid).
  // main.js durağan parçaları katmana çizip saklar; her karede yalnızca hareketli yerler yenilenir.
  drawBase(ctx, env) {
    const s = env.s;
    const D = s.design || {};
    const wall = D.wall || this.style(s, 'wall').color;
    const lum = (() => { const h = wall.replace('#', ''); const n = parseInt(h, 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; })();
    const dark = lum < 0.45;
    globalThis.__wallDark = dark;

    // tavan
    ctx.fillStyle = css(mix(wall, '#ffffff', 0.55));
    ctx.fillRect(-3000, -3000, ROOM.W + 6000, 3000);
    // duvar
    const g = ctx.createLinearGradient(0, 0, 0, F);
    g.addColorStop(0, css(mix(wall, '#ffffff', 0.12)));
    g.addColorStop(1, css(mix(wall, '#000000', 0.08)));
    ctx.fillStyle = g;
    ctx.fillRect(-3000, 0, ROOM.W + 6000, F);
    // duvar deseni
    this.drawWallPattern(ctx, D.pat || 'plain', wall, dark);
    // tavan pervazı
    ctx.fillStyle = '#f6f3ec';
    ctx.fillRect(-3000, 0, ROOM.W + 6000, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(-3000, 16, ROOM.W + 6000, 5);

    // zemin
    const FL = FLOORS[D.floor] || FLOORS.oak;
    const fg = ctx.createLinearGradient(0, F, 0, F + 500);
    fg.addColorStop(0, FL[1]);
    fg.addColorStop(1, FL[2]);
    ctx.fillStyle = fg;
    ctx.fillRect(-3000, F, ROOM.W + 6000, 3000);
    ctx.strokeStyle = D.floor === 'tile' ? 'rgba(120,100,80,0.25)' : 'rgba(70,45,25,0.22)';
    ctx.lineWidth = 2;
    if (D.floor === 'terrazzo') {
      const rr = seeded(77), cols = ['#c86f5a', '#5f8f86', '#d9b25a', '#8d8a86', '#f4f0ea'];
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 2600; i++) {
        const y = F + Math.pow(rr(), 1.2) * 700, k = 0.6 + (y - F) / 260, x = -400 + rr() * (ROOM.W + 800);
        ctx.fillStyle = cols[i % cols.length];
        const a = (1.2 + rr() * 2.2) * k;
        ctx.beginPath(); ctx.moveTo(x - a, y); ctx.lineTo(x - a * 0.2, y - a * 0.45); ctx.lineTo(x + a, y - a * 0.1); ctx.lineTo(x + a * 0.3, y + a * 0.4); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // büyük derzli karolar
      ctx.strokeStyle = 'rgba(120,100,80,0.14)'; ctx.lineWidth = 1.5;
      for (let i = 0, y = F + 60; y < F + 1400; i++, y += 60 + i * 14) { ctx.beginPath(); ctx.moveTo(-3000, y); ctx.lineTo(ROOM.W + 3000, y); ctx.stroke(); }
    } else if (D.floor === 'tile') {
      for (let i = 0, y = F + 26; y < F + 1400; i++, y += 26 + i * 6) { ctx.beginPath(); ctx.moveTo(-3000, y); ctx.lineTo(ROOM.W + 3000, y); ctx.stroke(); }
      for (let x = -3000; x < ROOM.W + 3000; x += 90) { ctx.beginPath(); ctx.moveTo(x, F); ctx.lineTo(ROOM.W / 2 + (x - ROOM.W / 2) * 3, F + 1400); ctx.stroke(); }
    } else if (D.floor === 'herring') {
      for (let i = 0, y = F; y < F + 1400; i++) {
        const hh = 20 + i * 5;
        for (let x = -1200; x < ROOM.W + 1200; x += hh * 2) {
          ctx.beginPath(); ctx.moveTo(x, y + hh); ctx.lineTo(x + hh, y); ctx.lineTo(x + hh * 2, y + hh); ctx.stroke();
        }
        y += hh;
      }
    } else for (let i = 0, y = F + 22; y < F + 1400; i++, y += 22 + i * 4) {
      ctx.beginPath();
      ctx.moveTo(-3000, y);
      ctx.lineTo(ROOM.W + 3000, y);
      ctx.stroke();
      const r = seeded(i * 7 + 3);
      for (let k = 0; k < 18; k++) {
        const x = -600 + r() * (ROOM.W + 1200);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 22 + i * 4);
        ctx.stroke();
      }
    }
    // süpürgelik
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(-3000, F - 30, ROOM.W + 6000, 30);
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(-3000, F - 30, ROOM.W + 6000, 3);

    if (this.has(s, 'fairy')) this.drawFairy(ctx, env, false);
    if (this.has(s, 'painting')) this.drawPainting(ctx, env);
  }

  drawMid(ctx, env) {
    const s = env.s;
    this.steam = null;
    drawSeasonDecor(ctx, env);
    if (this.has(s, 'candles')) this.drawCandles(ctx, env, false);
    this.drawClock(ctx, env);
    this.drawShelf(ctx, env);
    if ((s.design || {}).moon) this.drawMoonLamp(ctx, env);
    if (!env.watch) { this.drawDesk(ctx, env); this.drawBoard(ctx, env); }
    if (this.has(s, 'frames')) this.drawFrames(ctx, env);
    if (this.has(s, 'wallshelf')) this.drawWallShelf(ctx, env);
    if (this.has(s, 'macrame')) this.drawMacrame(ctx, env);
    if (this.has(s, 'pendant')) this.drawPendant(ctx, env);
    this.drawRug(ctx, env);
    if (this.has(s, 'pouf')) this.drawPouf(ctx, env);
    if (this.has(s, 'armchair')) this.drawArmchair(ctx, env);
    if (this.has(s, 'floorlamp')) this.drawLamp(ctx, env);
    if (this.has(s, 'monstera')) this.drawMonstera(ctx, env);
  }

  // Katmanın üstünde canlı kalan küçük ayrıntılar: mum alevi, bardağın buharı
  drawFx(ctx, env) {
    if (this.has(env.s, 'candles') && env.s.room.candlesOn !== false) this.drawFlames(ctx, env);
    if (this.steam && !env.watch) this.drawSteam(ctx, env, this.steam.x, this.steam.top);
  }

  // Akvaryumun önünde kalanlar
  drawFront(ctx, env, tank) {
    const s = env.s;
    if (this.has(s, 'cat')) this.drawCat(ctx, env, tank);
    // kalpler
    for (const h of this.hearts) {
      const a = 1 - h.t / 1.6;
      ctx.fillStyle = `rgba(255,120,150,${a})`;
      ctx.font = '700 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', h.x + Math.sin(h.t * 4) * 8, h.y - h.t * 60);
    }
  }

  // ---------- Pencere ----------
  sky(env) {
    const h = env.hour;
    const day = ['#8fc8ec', '#e3f2fb'], dusk = ['#6f8fc4', '#f7b58f'], night = ['#0b1730', '#22355a'];
    let top, bot;
    const duskAmt = clamp(1 - Math.min(Math.abs(h - 18.3), Math.abs(h - 6.8)) / 1.3, 0, 1);
    top = mix(mix(day[0], night[0], env.night), dusk[0], duskAmt * 0.8);
    bot = mix(mix(day[1], night[1], env.night), dusk[1], duskAmt * 0.9);
    const c = (env.cloud || 0) * (1 - env.night * 0.6);
    if (c > 0) { top = mix(top, '#7d8894', c * 0.75); bot = mix(bot, '#a9b2bb', c * 0.7); }
    if (env.flash) { top = mix(top, '#eef3ff', env.flash * 0.8); bot = mix(bot, '#eef3ff', env.flash * 0.8); }
    return [top, bot];
  }

  // ---------- Ayaklı beyaz tahta ----------
  drawBoard(ctx, env) {
    if (env.s.deskItems && env.s.deskItems.board === false) return;
    const { x, y, w, h } = LAYOUT.BOARD;
    // ayaklar (tekerlekli sehpa)
    ctx.strokeStyle = '#9aa1a8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + h);
    ctx.lineTo(x + 14, F - 8);
    ctx.moveTo(x + w - 22, y + h);
    ctx.lineTo(x + w - 14, F - 8);
    ctx.moveTo(x + 2, F - 8);
    ctx.lineTo(x + 40, F - 8);
    ctx.moveTo(x + w - 40, F - 8);
    ctx.lineTo(x + w - 2, F - 8);
    ctx.stroke();
    ctx.fillStyle = '#5a5f66';
    for (const wx of [x + 4, x + 38, x + w - 38, x + w - 4]) { ctx.beginPath(); ctx.arc(wx, F - 4, 4, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, F, w * 0.55, 7, 0, 0, TAU);
    ctx.fill();
    // gölge + çerçeve
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + 6, y + 8, w, h);
    ctx.fillStyle = '#cfd4d9';
    roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 6);
    ctx.fill();
    ctx.fillStyle = '#fdfdfb';
    ctx.fillRect(x, y, w, h);
    const img = this.boardImg;
    if (img && img.complete && img.naturalWidth) ctx.drawImage(img, x, y, w, h);
    else {
      ctx.fillStyle = 'rgba(120,130,140,0.35)';
      ctx.font = '700 14px "Segoe Print", "Comic Sans MS", cursive';
      ctx.textAlign = 'center';
      ctx.fillText('dokun ve', x + w / 2, y + h / 2 - 8);
      ctx.fillText('çiz ✎', x + w / 2, y + h / 2 + 14);
    }
    // parlama
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0.35)');
    g.addColorStop(0.35, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // kalem tepsisi
    ctx.fillStyle = '#b9c0c7';
    ctx.fillRect(x - 4, y + h + 4, w + 8, 8);
    [['#2b2b2b', 20], ['#d64545', 52], ['#3f7bd9', 84], ['#2f9f6a', 116]].forEach(([c, dx]) => {
      ctx.fillStyle = c;
      roundRect(ctx, x + dx, y + h - 1, 26, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + dx + 18, y + h, 6, 4);
    });
    ctx.fillStyle = '#6a7078';
    roundRect(ctx, x + w - 40, y + h - 4, 30, 9, 3);
    ctx.fill();
    this.regions.push({ id: 'board', x: x - 8, y: y - 8, w: w + 16, h: h + 24 });
  }

  // ---------- Post-it notlar ----------
  drawPostits(ctx, env) {
    const list = env.s.postits || [];
    const COLS = POSTIT_COLORS;
    for (const p of list) {
      const s = 62, c = COLS[p.c % COLS.length];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r || 0);
      if (p.lift) ctx.scale(1.08, 1.08);
      ctx.fillStyle = `rgba(0,0,0,${p.lift ? 0.25 : 0.14})`;
      ctx.fillRect(-s / 2 + 3, -s / 2 + (p.lift ? 8 : 4), s, s);
      ctx.fillStyle = c[0];
      ctx.beginPath();
      ctx.moveTo(-s / 2, -s / 2);
      ctx.lineTo(s / 2, -s / 2);
      ctx.lineTo(s / 2, s / 2 - 6);
      ctx.quadraticCurveTo(s / 2 - 2, s / 2 - 1, s / 2 - 10, s / 2);
      ctx.lineTo(-s / 2, s / 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c[1];
      ctx.fillRect(-s / 2, -s / 2, s, 9);
      ctx.fillStyle = '#4a3b2c';
      ctx.font = '700 9.5px "Segoe Print", "Comic Sans MS", "Chalkboard SE", cursive';
      ctx.textAlign = 'left';
      const words = (p.text || '').split(/\s+/), lines = [];
      let line = '';
      for (const wd of words) {
        const test = line ? line + ' ' + wd : wd;
        if (ctx.measureText(test).width > s - 10 && line) { lines.push(line); line = wd; } else line = test;
      }
      if (line) lines.push(line);
      lines.slice(0, 4).forEach((l, i) => ctx.fillText(l.length > 14 ? l.slice(0, 13) + '…' : l, -s / 2 + 5, -s / 2 + 22 + i * 11));
      if (!p.text) { ctx.fillStyle = 'rgba(74,59,44,0.35)'; ctx.fillText('yaz…', -s / 2 + 5, -s / 2 + 22); }
      ctx.restore();
    }
  }

  hitPostit(env, x, y) {
    const list = env.s.postits || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (Math.abs(x - p.x) < 34 && Math.abs(y - p.y) < 34) return p;
    }
    return null;
  }

  // ---------- Pencere manzaraları (şehre göre) ----------
  drawScenery(ctx, env, x, y, w, h, bot) {
    const v = env.view || 'dag', n = env.night, t = env.t;
    const far = css(mix(mix(bot, '#55697a', 0.4), '#141c28', n * 0.6));
    const mid = css(mix(mix(bot, '#3a4c5a', 0.55), '#0d131c', n * 0.72));
    const near = css(mix(mix(bot, '#26323c', 0.7), '#080b11', n * 0.82));
    const lit = (a = 1) => `rgba(255,${200 + ((Math.random() * 0) | 0)},120,${n * 0.95 * a})`;
    const rnd = (i) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };
    const winLights = (bx, by, bw, bh, seed, cols, rows, col = '255,214,140') => {
      if (n < 0.25) return;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (rnd(seed + r * 13 + c * 7) > 0.55) continue;
        ctx.fillStyle = `rgba(${col},${n * (0.55 + rnd(seed + r + c) * 0.45)})`;
        ctx.fillRect(bx + 4 + c * ((bw - 8) / cols), by + 6 + r * ((bh - 10) / rows), Math.max(2, (bw - 8) / cols - 3), Math.max(2, (bh - 10) / rows - 4));
      }
    };
    const sea = (top, col1, col2) => {
      const g = ctx.createLinearGradient(0, top, 0, y + h);
      g.addColorStop(0, css(mix(mix(bot, col1, 0.5), '#0d1a2a', n * 0.7)));
      g.addColorStop(1, css(mix(col2, '#07101c', n * 0.8)));
      ctx.fillStyle = g;
      ctx.fillRect(x, top, w, y + h - top);
      // ışıltılar
      ctx.fillStyle = n > 0.5 ? 'rgba(255,230,170,0.35)' : 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 26; i++) {
        const sx = x + rnd(i) * w, sy = top + 4 + rnd(i + 50) * (y + h - top - 6);
        const a = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1);
        ctx.globalAlpha = a * (0.4 + (sy - top) / (y + h - top) * 0.6);
        ctx.fillRect(sx + Math.sin(t * 0.5 + i) * 4, sy, 6 + rnd(i + 9) * 10, 1.5);
      }
      ctx.globalAlpha = 1;
    };
    const tree = (tx, ty, s, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 34 * s);
      ctx.lineTo(tx + 12 * s, ty);
      ctx.lineTo(tx - 12 * s, ty);
      ctx.fill();
    };

    if (v === 'gen') {
      drawRecipe(ctx, env, x, y, w, h, bot, env.recipe || 'hills|green', env.seed || 1);
    } else if (v === 'istanbul') {
      const shore = y + h * 0.62;
      // karşı kıyı tepeleri
      ctx.fillStyle = far;
      ctx.beginPath();
      ctx.moveTo(x, shore);
      for (let i = 0; i <= 12; i++) ctx.lineTo(x + (i / 12) * w, shore - 30 - Math.sin(i * 0.9) * 14 - (i % 2) * 5);
      ctx.lineTo(x + w, shore);
      ctx.fill();
      for (let i = 0; i < 26; i++) { // küçük evler
        const hx = x + rnd(i + 3) * w, hy = shore - 8 - rnd(i + 30) * 22;
        ctx.fillStyle = css(mix(bot, '#8a8f98', 0.3 + n * 0.5));
        ctx.fillRect(hx, hy, 7, 8);
        if (n > 0.3 && rnd(i + 70) < 0.7) { ctx.fillStyle = `rgba(255,214,140,${n})`; ctx.fillRect(hx + 2, hy + 3, 2, 2); }
      }
      // cami siluetleri
      const mosque = (mx, base, s) => {
        ctx.fillStyle = mid;
        ctx.fillRect(mx - 40 * s, base - 24 * s, 80 * s, 24 * s);
        ctx.beginPath(); ctx.arc(mx, base - 24 * s, 24 * s, Math.PI, 0); ctx.fill();
        ctx.beginPath(); ctx.arc(mx - 28 * s, base - 22 * s, 12 * s, Math.PI, 0); ctx.arc(mx + 28 * s, base - 22 * s, 12 * s, Math.PI, 0); ctx.fill();
        ctx.fillRect(mx - 1.2 * s, base - 58 * s, 2.4 * s, 10 * s);
        for (const dx of [-52, 52, -64, 64]) {
          if (Math.abs(dx) === 64 && s < 0.9) continue;
          ctx.fillRect(mx + dx * s - 2.5 * s, base - 78 * s, 5 * s, 78 * s);
          ctx.beginPath(); ctx.moveTo(mx + dx * s - 3 * s, base - 78 * s); ctx.lineTo(mx + dx * s, base - 94 * s); ctx.lineTo(mx + dx * s + 3 * s, base - 78 * s); ctx.fill();
          ctx.fillRect(mx + dx * s - 4 * s, base - 58 * s, 8 * s, 2.5 * s);
        }
        if (n > 0.3) { ctx.fillStyle = `rgba(255,220,150,${n * 0.5})`; ctx.fillRect(mx - 34 * s, base - 10 * s, 68 * s, 2); }
      };
      mosque(x + w * 0.27, shore - 6, 0.95);
      mosque(x + w * 0.72, shore - 10, 0.7);
      // kule
      const tx = x + w * 0.5;
      ctx.fillStyle = mid;
      ctx.fillRect(tx - 9, shore - 82, 18, 76);
      ctx.beginPath(); ctx.moveTo(tx - 12, shore - 82); ctx.lineTo(tx, shore - 112); ctx.lineTo(tx + 12, shore - 82); ctx.fill();
      if (n > 0.3) { ctx.fillStyle = `rgba(255,220,150,${n})`; ctx.fillRect(tx - 7, shore - 76, 14, 3); }
      sea(shore, '#6fa3c0', '#2d5f80');
      // köprü ışıkları (gece)
      if (n > 0.3) {
        ctx.strokeStyle = `rgba(180,140,255,${n * 0.6})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.84, shore - 2);
        ctx.quadraticCurveTo(x + w * 0.93, shore + 10, x + w * 1.02, shore - 2);
        ctx.stroke();
      }
      // vapur
      const fx = x + (((t * 0.012) % 1.3) - 0.15) * w, fy = shore + (y + h - shore) * 0.45;
      ctx.fillStyle = css(mix('#f3efe6', '#6a6f78', n * 0.6));
      ctx.beginPath(); ctx.moveTo(fx - 34, fy); ctx.lineTo(fx + 34, fy); ctx.lineTo(fx + 28, fy + 9); ctx.lineTo(fx - 28, fy + 9); ctx.fill();
      ctx.fillRect(fx - 22, fy - 9, 44, 9);
      ctx.fillStyle = css(mix('#2c2c2c', '#111', n));
      ctx.fillRect(fx - 26, fy + 4, 52, 2);
      ctx.fillStyle = css(mix('#c0392b', '#401010', n * 0.7));
      ctx.fillRect(fx - 3, fy - 17, 6, 8);
      if (n > 0.3) { ctx.fillStyle = `rgba(255,220,150,${n})`; for (let i = 0; i < 6; i++) ctx.fillRect(fx - 19 + i * 7, fy - 6, 3, 3); }
      ctx.fillStyle = 'rgba(220,220,220,0.35)';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(fx - 4 - i * 7, fy - 22 - i * 4 + Math.sin(t + i) * 2, 3 + i * 1.5, 0, TAU); ctx.fill(); }
      // martılar
      if (n < 0.5) {
        ctx.strokeStyle = 'rgba(60,60,70,0.7)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 3; i++) {
          const gx = x + ((rnd(i) + t * 0.02 * (1 + i * 0.3)) % 1) * w, gy = y + h * (0.2 + i * 0.08) + Math.sin(t + i) * 6, fl = Math.sin(t * 6 + i) * 3;
          ctx.beginPath(); ctx.moveTo(gx - 7, gy - fl); ctx.quadraticCurveTo(gx - 3, gy - 4, gx, gy); ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 7, gy - fl); ctx.stroke();
        }
      }
    } else if (v === 'kapadokya') {
      const g0 = y + h * 0.7;
      ctx.fillStyle = css(mix(mix(bot, '#d9b48a', 0.6), '#3a2c30', n * 0.7));
      ctx.beginPath();
      ctx.moveTo(x, g0);
      for (let i = 0; i <= 10; i++) ctx.lineTo(x + (i / 10) * w, g0 - 26 - Math.sin(i * 1.1) * 16);
      ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h);
      ctx.fill();
      const chim = (cx, base, hh, s) => {
        ctx.fillStyle = css(mix('#e2c49c', '#3b2e32', n * 0.75));
        ctx.beginPath();
        ctx.moveTo(cx - 20 * s, base);
        ctx.quadraticCurveTo(cx - 10 * s, base - hh * 0.6, cx - 7 * s, base - hh);
        ctx.lineTo(cx + 7 * s, base - hh);
        ctx.quadraticCurveTo(cx + 10 * s, base - hh * 0.6, cx + 20 * s, base);
        ctx.fill();
        ctx.fillStyle = css(mix('#8a6a54', '#241a1c', n * 0.75));
        ctx.beginPath(); ctx.ellipse(cx, base - hh, 12 * s, 7 * s, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = n > 0.3 ? `rgba(255,200,120,${n * 0.9})` : 'rgba(80,50,40,0.5)';
        ctx.beginPath(); ctx.arc(cx, base - hh * 0.45, 3 * s, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - 3 * s, base - hh * 0.45, 6 * s, 5 * s);
      };
      [[0.1, 70, 0.9], [0.22, 100, 1.1], [0.36, 60, 0.8], [0.62, 90, 1], [0.78, 120, 1.2], [0.9, 70, 0.85]].forEach(([u, hh, s]) => chim(x + u * w, y + h - 6, hh, s));
      // balonlar: gün doğumundan sonra birkaç saat, gündüz seyrek
      const hr = env.hour, show = hr > 5.5 && hr < 11 ? 1 : n < 0.3 ? 0.4 : 0;
      const cols = [['#e85d4a', '#f6c65b'], ['#4aa3df', '#ffffff'], ['#f08bb0', '#ffe08a'], ['#7bc67b', '#f6c65b'], ['#9b7fd1', '#ffd6a5']];
      for (let i = 0; i < 5; i++) {
        if (rnd(i + 40) > show + 0.05) continue;
        const bx = x + ((rnd(i) + t * 0.004 * (1 + i * 0.2)) % 1.1) * w, by = y + h * (0.15 + rnd(i + 5) * 0.35) + Math.sin(t * 0.3 + i) * 6, s = 0.6 + rnd(i + 8) * 0.6;
        const [c1, c2] = cols[i];
        ctx.fillStyle = c1;
        ctx.beginPath(); ctx.arc(bx, by, 16 * s, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(bx + 6 * s, by + 22 * s); ctx.lineTo(bx - 6 * s, by + 22 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath(); ctx.ellipse(bx, by, 6 * s, 16 * s, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#7a5a3a';
        ctx.fillRect(bx - 4 * s, by + 24 * s, 8 * s, 6 * s);
        ctx.strokeStyle = 'rgba(90,70,50,0.6)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(bx - 6 * s, by + 22 * s); ctx.lineTo(bx - 4 * s, by + 24 * s); ctx.moveTo(bx + 6 * s, by + 22 * s); ctx.lineTo(bx + 4 * s, by + 24 * s); ctx.stroke();
      }
    } else if (v === 'paris') {
      // uzak kule
      const tx = x + w * 0.62, tb = y + h * 0.78, th = h * 0.6;
      ctx.strokeStyle = mid;
      ctx.fillStyle = mid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx - th * 0.2, tb); ctx.quadraticCurveTo(tx - th * 0.06, tb - th * 0.45, tx - 2, tb - th);
      ctx.lineTo(tx + 2, tb - th); ctx.quadraticCurveTo(tx + th * 0.06, tb - th * 0.45, tx + th * 0.2, tb);
      ctx.lineTo(tx + th * 0.12, tb); ctx.quadraticCurveTo(tx, tb - th * 0.16, tx - th * 0.12, tb);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(tx - th * 0.13, tb - th * 0.3, th * 0.26, 3);
      ctx.fillRect(tx - th * 0.08, tb - th * 0.58, th * 0.16, 2.5);
      ctx.fillRect(tx - 1, tb - th - 12, 2, 12);
      if (n > 0.3) {
        // kule ışıkları ve her saat başı parıltı
        // altın ışıklarla çizilmiş kafes
        for (let k = 0; k < 26; k++) {
          const f = k / 26, yy = tb - f * th, half = th * 0.2 * Math.pow(1 - f, 1.7) + 2;
          ctx.fillStyle = `rgba(255,196,110,${n * 0.85})`;
          ctx.fillRect(tx - half, yy, 2, 2);
          ctx.fillRect(tx + half - 2, yy, 2, 2);
          if (k % 5 === 0) ctx.fillRect(tx - half, yy, half * 2, 1.2);
        }
        const sparkle = (new Date().getMinutes() < 5) || env.flashTower;
        if (sparkle) for (let i = 0; i < 40; i++) {
          if (Math.random() < 0.5) continue;
          const k = rnd(i), yy = tb - k * th, ww = th * 0.2 * (1 - k) ** 1.6;
          ctx.fillStyle = `rgba(255,255,255,${n})`;
          ctx.fillRect(tx + (rnd(i + 9) - 0.5) * 2 * ww, yy, 2, 2);
        }
        const bx = tx, by = tb - th - 10, a = t * 0.8;
        ctx.fillStyle = `rgba(255,240,200,${n * 0.12})`;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a) * 400, by + Math.sin(a) * 30 - 12); ctx.lineTo(bx + Math.cos(a) * 400, by + Math.sin(a) * 30 + 12); ctx.fill();
      }
      // çinko çatılar ve bacalar
      const roofs = [[0, 0.78, 0.3], [0.26, 0.82, 0.28], [0.5, 0.86, 0.26], [0.72, 0.8, 0.3]];
      roofs.forEach(([u, vv, ww], i) => {
        const rx = x + u * w, ry = y + vv * h, rw = ww * w;
        ctx.fillStyle = css(mix(mix(bot, '#6d7f93', 0.6), '#1c2530', n * 0.75));
        ctx.beginPath(); ctx.moveTo(rx, y + h); ctx.lineTo(rx, ry + 16); ctx.lineTo(rx + 12, ry); ctx.lineTo(rx + rw - 12, ry); ctx.lineTo(rx + rw, ry + 16); ctx.lineTo(rx + rw, y + h); ctx.fill();
        ctx.fillStyle = css(mix('#e9dccb', '#2a2a33', n * 0.75));
        ctx.fillRect(rx, ry + 16, rw, h);
        ctx.fillStyle = css(mix('#c46a4d', '#3a1d18', n * 0.7));
        for (let k = 0; k < 3; k++) { const cx = rx + 20 + k * (rw / 3); ctx.fillRect(cx, ry - 14, 10, 14); ctx.fillRect(cx - 2, ry - 16, 14, 3); }
        ctx.fillStyle = css(mix(mix(bot, '#6d7f93', 0.6), '#1c2530', n * 0.75));
        for (let k = 0; k < 3; k++) { const dx = rx + 16 + k * (rw / 3); ctx.fillRect(dx, ry + 2, 12, 12); }
        for (let k = 0; k < 4; k++) {
          const wx = rx + 10 + k * (rw / 4);
          ctx.fillStyle = n > 0.3 && rnd(i * 5 + k) < 0.6 ? `rgba(255,205,130,${n})` : css(mix('#9fb6c9', '#1a2028', n));
          ctx.fillRect(wx, ry + 26, 10, 16);
        }
      });
    } else if (v === 'tokyo') {
      // karlı dağ
      const mx = x + w * 0.3, mb = y + h * 0.72;
      ctx.fillStyle = far;
      ctx.beginPath(); ctx.moveTo(mx - w * 0.4, mb); ctx.lineTo(mx - 22, mb - h * 0.36); ctx.lineTo(mx + 22, mb - h * 0.36); ctx.lineTo(mx + w * 0.4, mb); ctx.fill();
      ctx.fillStyle = css(mix('#f4f7fb', '#8a96aa', n * 0.7));
      ctx.beginPath(); ctx.moveTo(mx - 22, mb - h * 0.36); ctx.lineTo(mx + 22, mb - h * 0.36); ctx.lineTo(mx + 52, mb - h * 0.25); ctx.lineTo(mx + 30, mb - h * 0.27); ctx.lineTo(mx + 12, mb - h * 0.23); ctx.lineTo(mx - 8, mb - h * 0.27); ctx.lineTo(mx - 28, mb - h * 0.24); ctx.lineTo(mx - 52, mb - h * 0.25); ctx.fill();
      // şehir
      for (let i = 0; i < 18; i++) {
        const bw = 16 + rnd(i) * 26, bh = 40 + rnd(i + 4) * 110, bx = x + (i / 18) * w - 6, by = y + h - bh;
        ctx.fillStyle = i % 2 ? mid : near;
        ctx.fillRect(bx, by, bw, bh);
        winLights(bx, by, bw, bh, i * 17, 3, Math.floor(bh / 14), rnd(i + 2) < 0.3 ? '200,240,255' : '255,220,160');
        if (n > 0.4 && rnd(i + 11) < 0.25) { ctx.fillStyle = `rgba(255,${rnd(i) < 0.5 ? 90 : 160},${rnd(i) < 0.5 ? 170 : 220},${n * (0.6 + 0.4 * Math.sin(t * 3 + i))})`; ctx.fillRect(bx + 2, by + 8, 4, 22); }
        if (n > 0.2 && rnd(i + 21) < 0.4) { ctx.fillStyle = `rgba(255,60,60,${n * (Math.sin(t * 2 + i) > 0 ? 1 : 0.2)})`; ctx.fillRect(bx + bw / 2 - 1, by - 3, 3, 3); }
      }
      // kırmızı kafes kule
      const tx = x + w * 0.74, tb = y + h, th = h * 0.62;
      ctx.strokeStyle = css(mix('#e2553f', '#6a1f18', n * 0.5));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx - 20, tb); ctx.lineTo(tx - 3, tb - th); ctx.lineTo(tx + 3, tb - th); ctx.lineTo(tx + 20, tb);
      for (let k = 1; k < 8; k++) { const yy = tb - (th * k) / 8, ww = 20 - (17 * k) / 8; ctx.moveTo(tx - ww, yy); ctx.lineTo(tx + ww, yy); }
      ctx.stroke();
      ctx.fillStyle = css(mix('#f2f2f2', '#555', n * 0.5));
      ctx.fillRect(tx - 10, tb - th * 0.45, 20, 6);
      ctx.fillRect(tx - 6, tb - th * 0.75, 12, 4);
      if (n > 0.3) { ctx.fillStyle = `rgba(255,150,70,${n * 0.35})`; ctx.fillRect(tx - 18, tb - th, 36, th); }
    } else if (v === 'newyork') {
      const blds = [[0.0, 0.08, 0.42], [0.07, 0.1, 0.6], [0.16, 0.07, 0.5], [0.22, 0.12, 0.7], [0.33, 0.08, 0.52], [0.4, 0.1, 0.78, 1], [0.5, 0.09, 0.58], [0.58, 0.12, 0.66], [0.69, 0.08, 0.48], [0.76, 0.1, 0.72], [0.86, 0.08, 0.54], [0.93, 0.08, 0.62]];
      blds.forEach(([u, ww, hh, spire], i) => {
        const bx = x + u * w, bw = ww * w, bh = hh * h, by = y + h - bh;
        ctx.fillStyle = i % 2 ? far : mid;
        ctx.fillRect(bx, by, bw, bh);
        if (spire) {
          ctx.fillRect(bx + bw * 0.2, by - 18, bw * 0.6, 18);
          ctx.fillRect(bx + bw * 0.35, by - 34, bw * 0.3, 16);
          ctx.beginPath(); ctx.moveTo(bx + bw * 0.4, by - 34); ctx.lineTo(bx + bw / 2, by - 70); ctx.lineTo(bx + bw * 0.6, by - 34); ctx.fill();
          if (n > 0.3) { ctx.fillStyle = `rgba(255,235,180,${n * 0.7})`; ctx.fillRect(bx + bw * 0.35, by - 30, bw * 0.3, 4); }
        }
        if (n < 0.5) {
          ctx.fillStyle = `rgba(200,225,240,${0.35 * (1 - n * 2)})`;
          const cols = Math.max(2, Math.floor(bw / 9)), rows = Math.floor(bh / 12);
          for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) ctx.fillRect(bx + 4 + c2 * ((bw - 8) / cols), by + 6 + r * ((bh - 10) / rows), Math.max(2, (bw - 8) / cols - 3), 4);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(bx, by, 3, bh);
        }
        winLights(bx, by, bw, bh, i * 23, Math.max(2, Math.floor(bw / 9)), Math.floor(bh / 12));
      });
      // ön plan çatı su tankı
      const wx = x + w * 0.12, wb = y + h * 0.94;
      ctx.fillStyle = near;
      ctx.fillRect(x, wb, w, h);
      ctx.fillRect(wx - 2, wb - 20, 2, 20); ctx.fillRect(wx + 30, wb - 20, 2, 20);
      ctx.fillStyle = css(mix('#8a6a4a', '#1b1512', n * 0.8));
      ctx.fillRect(wx - 6, wb - 52, 42, 34);
      ctx.beginPath(); ctx.moveTo(wx - 8, wb - 52); ctx.lineTo(wx + 15, wb - 66); ctx.lineTo(wx + 38, wb - 52); ctx.fill();
    } else if (v === 'reykjavik') {
      // kuzey ışıkları
      if (n > 0.3 && (env.cloud || 0) < 0.7) {
        for (let b = 0; b < 3; b++) {
          ctx.save();
          ctx.globalAlpha = n * (0.35 - b * 0.08) * (1 - (env.cloud || 0));
          const g = ctx.createLinearGradient(0, y, 0, y + h * 0.6);
          g.addColorStop(0, 'rgba(120,80,200,0)');
          g.addColorStop(0.4, b === 1 ? 'rgba(120,255,200,0.9)' : 'rgba(90,240,150,0.9)');
          g.addColorStop(1, 'rgba(90,240,150,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x, y + h * 0.5);
          for (let i = 0; i <= 20; i++) {
            const px = x + (i / 20) * w, py = y + h * (0.12 + b * 0.06) + Math.sin(i * 0.6 + t * 0.35 + b * 2) * 20 + Math.sin(i * 1.7 - t * 0.2) * 8;
            ctx.lineTo(px, py);
          }
          ctx.lineTo(x + w, y + h * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      // dağ
      ctx.fillStyle = far;
      ctx.beginPath(); ctx.moveTo(x, y + h * 0.66);
      for (let i = 0; i <= 10; i++) ctx.lineTo(x + (i / 10) * w, y + h * 0.52 - Math.sin(i * 0.7 + 1) * 22 - (i === 4 ? 10 : 0));
      ctx.lineTo(x + w, y + h * 0.66); ctx.fill();
      ctx.strokeStyle = css(mix('#f2f6fa', '#7d8aa0', n * 0.6));
      ctx.lineWidth = 2;
      for (let i = 1; i < 10; i += 2) { const px = x + (i / 10) * w, py = y + h * 0.52 - Math.sin(i * 0.7 + 1) * 22; ctx.beginPath(); ctx.moveTo(px - 8, py + 4); ctx.lineTo(px, py); ctx.lineTo(px + 10, py + 6); ctx.stroke(); }
      sea(y + h * 0.66, '#6e8fa6', '#2c4659');
      // renkli evler
      const hc = ['#c9483b', '#f2c14e', '#3f7bd9', '#f4f1ea', '#2f9f6a', '#e07a5f'];
      for (let i = 0; i < 7; i++) {
        const hx = x + i * (w / 7) + 4, hw = w / 7 - 10, hb = y + h, hh = 34 + rnd(i) * 22;
        ctx.fillStyle = css(mix(hc[i % hc.length], '#1a1c26', n * 0.7));
        ctx.fillRect(hx, hb - hh, hw, hh);
        ctx.fillStyle = css(mix('#3a3f4a', '#0d0f14', n * 0.6));
        ctx.beginPath(); ctx.moveTo(hx - 4, hb - hh); ctx.lineTo(hx + hw / 2, hb - hh - 20); ctx.lineTo(hx + hw + 4, hb - hh); ctx.fill();
        if (env.winter) { ctx.fillStyle = css(mix('#f4f8fc', '#8a98b0', n * 0.6)); ctx.beginPath(); ctx.moveTo(hx - 4, hb - hh); ctx.lineTo(hx + hw / 2, hb - hh - 20); ctx.lineTo(hx + hw + 4, hb - hh); ctx.lineTo(hx + hw / 2, hb - hh - 14); ctx.fill(); }
        ctx.fillStyle = n > 0.3 ? `rgba(255,210,140,${n})` : 'rgba(255,255,255,0.6)';
        ctx.fillRect(hx + 6, hb - hh + 8, 8, 9); ctx.fillRect(hx + hw - 14, hb - hh + 8, 8, 9);
      }
    } else if (v === 'sahil') {
      const hz = y + h * 0.55;
      sea(hz, '#4fa3c7', '#1d6f98');
      // ada
      ctx.fillStyle = far;
      ctx.beginPath(); ctx.ellipse(x + w * 0.35, hz, w * 0.16, 14, 0, Math.PI, 0); ctx.fill();
      // sol tepe ve beyaz evler
      ctx.fillStyle = css(mix('#b9a27a', '#2a2a2a', n * 0.75));
      ctx.beginPath(); ctx.moveTo(x, y + h * 0.5); ctx.quadraticCurveTo(x + w * 0.2, y + h * 0.62, x + w * 0.38, y + h); ctx.lineTo(x, y + h); ctx.fill();
      for (let i = 0; i < 9; i++) {
        const hx = x + 4 + (i % 3) * 32 + Math.floor(i / 3) * 18, hy = y + h * 0.6 + Math.floor(i / 3) * 36 + (i % 3) * 8;
        ctx.fillStyle = css(mix('#fbfbf7', '#555b66', n * 0.65));
        ctx.fillRect(hx, hy, 26, 22);
        ctx.fillStyle = css(mix('#2f6fb3', '#142236', n * 0.6));
        ctx.fillRect(hx + 9, hy + 10, 8, 12);
        if (n > 0.3) { ctx.fillStyle = `rgba(255,210,140,${n})`; ctx.fillRect(hx + 3, hy + 5, 4, 4); }
      }
      // fener
      const lx = x + w * 0.82, lb = y + h * 0.72;
      ctx.fillStyle = css(mix('#8b8170', '#222', n * 0.7));
      ctx.beginPath(); ctx.ellipse(lx, lb + 10, 50, 16, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = css(mix('#f4f1ea', '#5a5e68', n * 0.6));
      ctx.beginPath(); ctx.moveTo(lx - 11, lb); ctx.lineTo(lx - 7, lb - 80); ctx.lineTo(lx + 7, lb - 80); ctx.lineTo(lx + 11, lb); ctx.fill();
      ctx.fillStyle = css(mix('#c0392b', '#3a1010', n * 0.6));
      for (const k of [0.25, 0.6]) ctx.fillRect(lx - 10 + k * 2, lb - 80 * k - 8, 20 - k * 4, 8);
      ctx.fillStyle = '#333'; ctx.fillRect(lx - 9, lb - 92, 18, 12);
      ctx.fillStyle = n > 0.3 ? '#fff2b0' : '#e8e2cf'; ctx.fillRect(lx - 6, lb - 90, 12, 8);
      if (n > 0.3) {
        const a = Math.sin(t * 0.9);
        ctx.fillStyle = `rgba(255,245,190,${n * 0.25})`;
        ctx.beginPath(); ctx.moveTo(lx, lb - 86); ctx.lineTo(lx + a * 260, lb - 110); ctx.lineTo(lx + a * 260, lb - 60); ctx.fill();
      }
      // yelkenli
      const sx = x + (((t * 0.008) % 1.2) - 0.1) * w, sy = hz + 18;
      ctx.fillStyle = css(mix('#ffffff', '#6a6f78', n * 0.6));
      ctx.beginPath(); ctx.moveTo(sx, sy - 34); ctx.lineTo(sx, sy - 4); ctx.lineTo(sx + 20, sy - 4); ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx - 2, sy - 28); ctx.lineTo(sx - 2, sy - 4); ctx.lineTo(sx - 14, sy - 4); ctx.fill();
      ctx.fillStyle = css(mix('#8a5a3a', '#221', n * 0.6));
      ctx.beginPath(); ctx.moveTo(sx - 16, sy - 3); ctx.lineTo(sx + 22, sy - 3); ctx.lineTo(sx + 16, sy + 3); ctx.lineTo(sx - 12, sy + 3); ctx.fill();
    } else {
      // dağ evi (varsayılan): tepeler, çatılar, çam ağaçları
      ctx.fillStyle = far;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      for (let i = 0; i <= 10; i++) ctx.lineTo(x + (i / 10) * w, y + h * 0.6 - Math.sin(i * 1.3) * 26 - (i % 3) * 8);
      ctx.lineTo(x + w, y + h);
      ctx.fill();
      for (let i = 0; i < 16; i++) tree(x + rnd(i) * w, y + h * 0.74 + rnd(i + 3) * 20, 0.6 + rnd(i + 7) * 0.5, mid);
      ctx.fillStyle = near;
      const roofs = [[0.05, 0.8, 60], [0.28, 0.83, 50], [0.52, 0.78, 70], [0.76, 0.84, 55]];
      for (const [u, vv, rw] of roofs) {
        const rx = x + u * w, ry = y + vv * h;
        ctx.fillStyle = css(mix(mix(bot, '#7a5a48', 0.55), '#1d2228', n * 0.75));
        ctx.fillRect(rx, ry, rw, h);
        ctx.fillStyle = css(mix(mix(bot, '#9c4f3e', 0.6), '#1d1a1c', n * 0.75));
        ctx.beginPath(); ctx.moveTo(rx - 6, ry); ctx.lineTo(rx + rw / 2, ry - 22); ctx.lineTo(rx + rw + 6, ry); ctx.fill();
        ctx.fillRect(rx + rw * 0.7, ry - 26, 8, 16);
        if (env.winter) {
          ctx.fillStyle = css(mix('#f4f8fc', '#8a98b0', n * 0.6));
          ctx.beginPath(); ctx.moveTo(rx - 7, ry + 1); ctx.lineTo(rx + rw / 2, ry - 24); ctx.lineTo(rx + rw + 7, ry + 1); ctx.lineTo(rx + rw + 2, ry + 5); ctx.lineTo(rx + rw / 2, ry - 15); ctx.lineTo(rx - 2, ry + 5); ctx.fill();
        }
        ctx.fillStyle = n > 0.3 ? `rgba(255,210,130,${n * 0.9})` : css(mix('#b9d3e0', '#333', n));
        ctx.fillRect(rx + 12, ry + 14, 10, 12);
        ctx.fillRect(rx + rw - 22, ry + 14, 10, 12);
        // bacadan duman
        ctx.fillStyle = `rgba(220,220,225,${0.25 + n * 0.1})`;
        for (let k = 0; k < 3; k++) { const ph = (t * 0.15 + k / 3 + u) % 1; ctx.beginPath(); ctx.arc(rx + rw * 0.7 + 4 + ph * 14, ry - 30 - ph * 40, 4 + ph * 8, 0, TAU); ctx.fill(); }
      }
    }

    if (env.winter && v !== 'istanbul' && v !== 'sahil' && v !== 'reykjavik' && !(v === 'gen' && /sea|lake|canal/.test(env.recipe || ''))) {
      ctx.fillStyle = css(mix('#eef3f8', '#7f8ea8', n * 0.6));
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      for (let i = 0; i <= 12; i++) ctx.lineTo(x + (i / 12) * w, y + h * 0.95 - Math.sin(i * 1.7) * 4);
      ctx.lineTo(x + w, y + h);
      ctx.fill();
    }
    if (env.fog > 0.05) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, `rgba(220,225,230,${env.fog * 0.35})`);
      g.addColorStop(1, `rgba(220,225,230,${env.fog * 0.75})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }
    // pencere önünde sarkan dal (her manzarada, sağ üst köşe)
    ctx.fillStyle = css(mix('#3f6b45', '#0c1a14', n * 0.8));
    ctx.strokeStyle = css(mix('#4a3a2a', '#0c0c0c', n * 0.8));
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + w + 10, y + 30);
    ctx.quadraticCurveTo(x + w - 60, y + 56, x + w - 110, y + 48);
    ctx.stroke();
    const sway = Math.sin(t * 0.8) * 3 * (1 + (env.wind || 0) / 20);
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(x + w - 24 - i * 13 + sway, y + 42 + (i % 3) * 10, 13, 7, i, 0, TAU);
      ctx.fill();
    }
  }

  drawWindow(ctx, env) {
    const { x, y, w, h } = WIN;
    const [top, bot] = this.sky(env);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, css(top));
    g.addColorStop(1, css(bot));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // yıldızlar, güneş ve ay: pencere sabah doğuya (sol), akşam batıya (sağ) bakar.
    // Güneş sabah soldan ufuktan doğar, öğlen tepede, akşam sağda batar.
    const clear = 1 - (env.cloud || 0) * 0.9;
    const HZy = y + h * 0.63, SR = 6.2, SS = 18.8, hr = env.hour;
    env.sunX = null; env.sunUp = 0;
    if (env.night > 0.05) {
      for (const st of this.stars) {
        const a = env.night * clear * (0.5 + 0.5 * Math.sin(env.t * 1.5 + st.p));
        ctx.fillStyle = `rgba(255,255,240,${a})`;
        ctx.fillRect(x + st.x * w, y + st.y * h * 0.6, st.s * 1.6, st.s * 1.6);
      }
    }
    if (hr > SR - 0.4 && hr < SS + 0.4) {
      const p = (hr - SR) / (SS - SR), arc = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, p)))), low = 1 - arc;
      const sx = x + w * (0.08 + 0.84 * Math.min(1, Math.max(0, p))), sy = y + h * 0.44 - Math.pow(arc, 0.75) * h * 0.32;
      const warm = low * low;
      // ufuk ışıması (gün doğumu / batımı)
      if (warm > 0.05) {
        const hg = ctx.createRadialGradient(sx, sy + 20, 10, sx, sy + 20, w * 0.8);
        hg.addColorStop(0, `rgba(255,170,90,${0.55 * warm * clear})`);
        hg.addColorStop(0.4, `rgba(255,140,110,${0.22 * warm * clear})`);
        hg.addColorStop(1, 'rgba(255,140,110,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(x, y, w, h);
      }
      const R0 = 18 + low * 9;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 110 + low * 60);
      sg.addColorStop(0, `rgba(255,${Math.round(253 - warm * 70)},${Math.round(235 - warm * 150)},${0.95 * clear})`);
      sg.addColorStop(0.2, `rgba(255,${Math.round(245 - warm * 80)},${Math.round(210 - warm * 130)},${0.45 * clear})`);
      sg.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx - 180, sy - 180, 360, 360);
      ctx.fillStyle = `rgba(255,${Math.round(250 - warm * 90)},${Math.round(225 - warm * 160)},${clear})`;
      ctx.beginPath(); ctx.arc(sx, sy, R0, 0, TAU); ctx.fill();
      env.sunX = sx; env.sunUp = clear * (0.5 + warm * 0.5) * (1 - env.night);
    }
    if (env.night > 0.05) {
      // ay: akşam soldan doğar, gece boyunca sağa geçer
      const pm = ((hr - SS + 24) % 24) / (24 - (SS - SR));
      const mp = Math.min(1, Math.max(0, pm)), marc = Math.sin(Math.PI * mp);
      const mx = x + w * (0.1 + 0.8 * mp), my = y + h * 0.42 - Math.pow(marc, 0.8) * h * 0.28;
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 70);
      mg.addColorStop(0, `rgba(255,250,220,${0.35 * env.night * clear})`);
      mg.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(mx - 70, my - 70, 140, 140);
      ctx.fillStyle = `rgba(250,246,225,${env.night * clear})`;
      ctx.beginPath();
      ctx.arc(mx, my, 20, 0, TAU);
      ctx.fill();
      ctx.fillStyle = css(mix(top, bot, 0.2), env.night * clear);
      ctx.beginPath();
      ctx.arc(mx + 9, my - 5, 17, 0, TAU);
      ctx.fill();
      if (env.sunX == null) { env.sunX = mx; env.sunUp = env.night * clear * 0.6; }
    }
    // bulutlar
    const cl = env.cloud || 0;
    const ca = (1 - env.night * 0.8) * (0.75 + cl * 0.25) + cl * env.night * 0.3;
    const ccol = css(mix(mix('#ffffff', '#8e98a3', cl * 0.8), '#2a3342', env.night * 0.7));
    const cloudList = cl > 0.3 ? [...this.clouds, ...this.clouds.map((c) => ({ ...c, x: c.x + 0.35, y: c.y * 0.5, s: c.s * 1.3 }))] : this.clouds;
    for (const c of cloudList) {
      const cx = x + (((c.x + env.t * c.sp) % 1.4) - 0.2) * w, cy = y + c.y * h * 0.6;
      ctx.globalAlpha = Math.min(1, ca);
      ctx.fillStyle = ccol;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + i * 22 * c.s, cy - (i % 2) * 10 * c.s, 26 * c.s, 15 * c.s, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    this.drawScenery(ctx, env, x, y, w, h, bot);
    if (env.rain > 0.02) this.drawRain(ctx, env, x, y, w, h);
    if (env.snow > 0.02) this.drawSnow(ctx, env, x, y, w, h);
    drawWindowSeason(ctx, env, x, y, w, h);
    this.drawBird(ctx, env, x, y, w, h);
    ctx.restore();

    // çerçeve
    ctx.strokeStyle = '#f7f4ee';
    ctx.lineWidth = 16;
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h * 0.42);
    ctx.lineTo(x + w - (w / 2) * Math.min(1, this.win * 4), y + h * 0.42);
    ctx.stroke();
    // açılan kanat: sağ yarı menteşesinden içeri döner, çerçevenin içinde kalır
    if (this.win > 0.01) {
      const o = this.win, hx = x + w - 4;
      const sw = (w / 2 - 8) * (1 - 0.72 * o); // görünen genişlik daralır
      const ext = 6 * o; // yakın kenar hafifçe büyür (perspektif), çerçeve çizgisini aşmaz
      const top = y + 4 - ext, bot = y + h - 4 + ext, nx = hx - sw;
      // cam
      ctx.fillStyle = 'rgba(215,232,240,0.22)';
      ctx.beginPath();
      ctx.moveTo(hx, y + 4);
      ctx.lineTo(nx, top);
      ctx.lineTo(nx, bot);
      ctx.lineTo(hx, y + h - 4);
      ctx.closePath();
      ctx.fill();
      // camdaki parıltı
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(nx + sw * 0.2, bot);
      ctx.lineTo(nx + sw * 0.55, top);
      ctx.lineTo(nx + sw * 0.75, top);
      ctx.lineTo(nx + sw * 0.4, bot);
      ctx.fill();
      ctx.restore();
      // kanat kasası
      ctx.strokeStyle = '#f7f4ee';
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, y + 4);
      ctx.lineTo(nx, top);
      ctx.lineTo(nx, bot);
      ctx.lineTo(hx, y + h - 4);
      ctx.moveTo(hx, y + h * 0.42);
      ctx.lineTo(nx, top + (bot - top) * 0.42);
      ctx.stroke();
      // kanadın kalınlığı (yakın kenar)
      ctx.fillStyle = '#ddd6ca';
      ctx.fillRect(nx - 4 - 5 * o, top, 5 * o + 1, bot - top);
      // kol
      ctx.fillStyle = '#b8b2a6';
      roundRect(ctx, nx - 9, top + (bot - top) * 0.52, 6, 24, 3);
      ctx.fill();
    }
    // cam yansıması
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(x + 30, y + h);
    ctx.lineTo(x + 110, y);
    ctx.lineTo(x + 150, y);
    ctx.lineTo(x + 70, y + h);
    ctx.fill();
    // pencere pervazı ve kaktüs
    ctx.fillStyle = '#efeae0';
    ctx.fillRect(x - 24, y + h + 4, w + 48, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x - 24, y + h + 20, w + 48, 4);
    ctx.fillStyle = '#c56a43';
    ctx.beginPath();
    ctx.moveTo(x + 40, y + h + 4);
    ctx.lineTo(x + 76, y + h + 4);
    ctx.lineTo(x + 72, y + h - 26);
    ctx.lineTo(x + 44, y + h - 26);
    ctx.fill();
    ctx.fillStyle = '#5c8f5a';
    ctx.beginPath();
    ctx.ellipse(x + 58, y + h - 46, 11, 24, 0, 0, TAU);
    ctx.ellipse(x + 72, y + h - 50, 6, 12, 0.5, 0, TAU);
    ctx.fill();

    // perdeler
    const cur = this.style(env.s, 'curtain').color;
    const open = this.curtain;
    ctx.fillStyle = '#9a8f80';
    ctx.fillRect(x - 50, y - 26, w + 100, 6);
    for (const side of [0, 1]) {
      const pw = lerp(w / 2 + 34, 58, open);
      const px = side === 0 ? x - 40 : x + w + 40 - pw;
      const pg = ctx.createLinearGradient(px, 0, px + pw, 0);
      const folds = 6;
      for (let i = 0; i <= folds; i++) {
        pg.addColorStop(i / folds, css(mix(cur, '#000000', i % 2 ? 0.12 : 0)));
      }
      ctx.fillStyle = pg;
      const wind = 2 + this.win * (2.5 + (env.storm ? 5 : 0) + (env.snow || 0) * 2 + (env.rain || 0) * 1.5);
      const sway = Math.sin(env.t * (0.45 + this.win * 0.15) + side) * wind + Math.sin(env.t * 1.1 + side * 2) * this.win * wind * 0.12;
      ctx.beginPath();
      ctx.moveTo(px, y - 22);
      ctx.lineTo(px + pw, y - 22);
      ctx.lineTo(px + pw + (side ? 0 : sway), y + h + 70);
      ctx.lineTo(px + (side ? sway : 0), y + h + 70);
      ctx.fill();
    }
    this.regions.push({ id: 'window', x, y, w, h });
    const cw = lerp(w / 2 + 34, 58, open) + 12;
    this.regions.push({ id: 'curtain', x: x - 44, y: y - 30, w: cw, h: h + 100 });
    this.regions.push({ id: 'curtain', x: x + w + 44 - cw, y: y - 30, w: cw, h: h + 100 });
    if (this.bird.st === 'perch' && this.birdPos) this.regions.push({ id: 'bird', x: this.birdPos.x - 34, y: this.birdPos.y - 50, w: 68, h: 56 });
  }

  // ---------- Ödül: kitaplığın üstünde ay lambası ----------
  drawMoonLamp(ctx, env) {
    const x = SHELF.x + 290, base = SHELF.y - 2, r0 = 26, on = env.s.room.moonOn !== false;
    ctx.fillStyle = '#6a4a32';
    roundRect(ctx, x - 22, base - 8, 44, 8, 3); ctx.fill();
    const g = ctx.createRadialGradient(x - 8, base - r0 - 18, 3, x, base - r0 - 8, r0);
    g.addColorStop(0, on ? '#fffbe8' : '#f1ece0'); g.addColorStop(1, on ? '#f3d58a' : '#d8d0c0');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, base - r0 - 8, r0, 0, TAU); ctx.fill();
    ctx.fillStyle = on ? 'rgba(200,160,80,0.35)' : 'rgba(120,110,95,0.25)';
    for (const [dx, dy, rr] of [[-9, -6, 6], [8, 4, 4], [2, -14, 3], [-4, 10, 3.5], [12, -8, 2.5]]) { ctx.beginPath(); ctx.arc(x + dx, base - r0 - 8 + dy, rr, 0, TAU); ctx.fill(); }
    this.moonPos = on ? { x, y: base - r0 - 8 } : null;
    this.regions.push({ id: 'moonlamp', x: x - 32, y: base - r0 * 2 - 16, w: 64, h: r0 * 2 + 16 });
  }

  // ---------- Pencere pervazına konan serçe ----------
  drawBird(ctx, env, x, y, w, h) {
    const b = this.bird;
    if (b.st === 'none') { this.birdPos = null; return; }
    const ly = y + h * 0.42 - 3, px = x + w * b.x;
    let bx = px, by = ly, fly = 0, dir = b.look;
    if (b.st === 'in') { const k = 1 - Math.min(1, b.t / 1.4), e = k * k; bx = px + b.from * e * w * 0.7; by = ly - e * h * 0.5 - Math.sin(k * Math.PI) * 30; fly = 1; dir = -b.from; }
    if (b.st === 'out') { const k = Math.min(1, b.t / 1.4), e = k * k; bx = px + b.away * e * w * 0.8; by = ly - e * h * 0.6; fly = 1; dir = b.away; }
    by -= b.hop * 8;
    this.birdPos = { x: bx, y: by };
    const n = env.night, body = css(mix('#8a6a4a', '#1a1f2a', n * 0.6)), belly = css(mix('#e9dcc6', '#2a2f3a', n * 0.6)), cap = css(mix('#6b4a32', '#161a24', n * 0.6));
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(dir * 1.25, 1.25);
    // kuyruk
    ctx.fillStyle = cap;
    ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(-21, -12 + (fly ? Math.sin(env.t * 30) * 2 : 0)); ctx.lineTo(-19, -5); ctx.closePath(); ctx.fill();
    // gövde
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, -9, 11, 8, -0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(2, -6, 8, 5, -0.1, 0, Math.PI); ctx.fill();
    // kafa
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(9, -16, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = cap;
    ctx.beginPath(); ctx.arc(9, -18, 5.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(10, -13.5, 4, 2.6, 0, 0, TAU); ctx.fill();
    // göz ve gaga
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(11, -17, 1.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e0a640';
    ctx.beginPath(); ctx.moveTo(15, -16.5); ctx.lineTo(19.5, -15.2); ctx.lineTo(15, -14); ctx.closePath(); ctx.fill();
    // kanat
    ctx.fillStyle = cap;
    if (fly) {
      const f = Math.sin(env.t * 34);
      ctx.beginPath(); ctx.moveTo(-3, -11); ctx.quadraticCurveTo(0, -11 - 16 * f, 6, -11 - 13 * f); ctx.lineTo(4, -9); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(-2, -10, 7, 4.2, -0.25, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,220,0.35)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(2, -9); ctx.stroke();
      // bacaklar
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(1, -2); ctx.lineTo(0, 1); ctx.moveTo(4, -2); ctx.lineTo(4, 1); ctx.stroke();
    }
    ctx.restore();
  }
  scareBird() {
    const b = this.bird;
    if (b.st !== 'perch') return false;
    b.st = 'out'; b.t = 0; b.away = Math.random() < 0.5 ? -1 : 1;
    return true;
  }
  wakeCat(hold = 14) {
    const c = this.cat;
    if (c.mode === 'sleep') { c.mode = 'stretch'; c.t = 0; }
    c.hold = hold;
  }

  drawSnow(ctx, env, x, y, w, h) {
    const t = env.t, n = Math.round(90 * env.snow);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < n; i++) {
      const sp = 26 + (i % 6) * 9;
      const fy = ((i * 97.13 + t * sp) % (h + 20)) - 10;
      const fx = x + ((i * 73.37 + Math.sin(t * 0.6 + i) * 18 + t * 8) % w + w) % w;
      const r = 1.2 + (i % 4) * 0.6;
      ctx.beginPath();
      ctx.arc(fx, y + fy, r, 0, TAU);
      ctx.fill();
    }
    // camın köşelerinde buz
    const g = ctx.createLinearGradient(0, y + h - 40, 0, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, `rgba(240,248,255,${0.35 * env.snow})`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y + h - 40, w, 40);
  }

  drawRain(ctx, env, x, y, w, h) {
    const r = env.rain, t = env.t;
    // yağmur çizgileri
    ctx.strokeStyle = `rgba(225,235,245,${0.35 * r})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const n = Math.round(70 * r);
    for (let i = 0; i < n; i++) {
      const sp = 700 + (i % 5) * 90;
      const ry = ((i * 131.7 + t * sp) % (h + 60)) - 30;
      const rx = x + ((i * 73.3 + t * 30) % (w + 40)) - 20;
      ctx.moveTo(rx, y + ry);
      ctx.lineTo(rx - 5, y + ry + 18);
    }
    ctx.stroke();
    // camda kayan damlalar
    const gw = w * (1 - 0.5 * Math.min(1, this.win * 2));
    for (let i = 0; i < Math.round(34 * r); i++) {
      const dx = x + ((i * 97.1) % gw);
      const speed = 4 + (i % 7) * 3;
      const dy = y + ((i * 53.9 + t * speed) % h);
      const rr = 2 + (i % 3);
      ctx.fillStyle = 'rgba(200,215,230,0.35)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, rr, rr * 1.25, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(dx - rr * 0.4, dy - rr * 0.6, 1.2, 1.2);
      ctx.strokeStyle = 'rgba(210,225,240,0.14)';
      ctx.lineWidth = rr * 0.8;
      ctx.beginPath();
      ctx.moveTo(dx, dy - rr);
      ctx.lineTo(dx, dy - rr - speed * 4);
      ctx.stroke();
    }
  }

  // ---------- Yeni eşyalar ----------
  pendantY(env) { return clamp((env.tankTop ?? 300) - (env.s.equip?.on?.light === 'hanglight' ? 145 : 80), 70, 210); }

  drawPendant(ctx, env) {
    const x = ROOM.TX, by = this.pendantY(env);
    const on = env.s.room.pendantOn !== false;
    ctx.strokeStyle = globalThis.__wallDark ? '#d8d2c4' : '#3a3a3e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, by - 30);
    ctx.stroke();
    ctx.fillStyle = '#3a3a3e';
    ctx.fillRect(x - 18, 16, 36, 6);
    ctx.fillRect(x - 5, by - 34, 10, 10);
    // kubbe abajur
    const g = ctx.createLinearGradient(x - 50, 0, x + 50, 0);
    g.addColorStop(0, '#2f5d58');
    g.addColorStop(0.45, '#4d8a82');
    g.addColorStop(1, '#25504b');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 54, by + 6);
    ctx.bezierCurveTo(x - 52, by - 26, x - 26, by - 30, x, by - 30);
    ctx.bezierCurveTo(x + 26, by - 30, x + 52, by - 26, x + 54, by + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9a25a';
    ctx.fillRect(x - 54, by + 4, 108, 4);
    ctx.fillStyle = on ? '#fff3d6' : '#d8d2c4';
    ctx.beginPath();
    ctx.ellipse(x, by + 9, 16, 7, 0, 0, TAU);
    ctx.fill();
    this.pendantPos = { x, y: by + 10 };
    this.regions.push({ id: 'pendant', x: x - 60, y: by - 40, w: 120, h: 60 });
  }

  drawMacrame(ctx, env) {
    const x = LAYOUT.MACRAME_X, py = 230, t = env.t;
    ctx.strokeStyle = '#d9c7a4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, py - 70);
    for (const dx of [-26, 0, 26]) {
      ctx.moveTo(x, py - 70);
      ctx.quadraticCurveTo(x + dx * 0.6, py - 40, x + dx, py - 10);
    }
    ctx.stroke();
    // düğümler
    ctx.fillStyle = '#cdb88f';
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.arc(x + dx, py - 38, 3.5, 0, TAU); ctx.fill(); }
    // saksı
    ctx.fillStyle = '#e8e2d6';
    ctx.beginPath();
    ctx.moveTo(x - 30, py - 12);
    ctx.lineTo(x + 30, py - 12);
    ctx.quadraticCurveTo(x + 28, py + 26, x, py + 28);
    ctx.quadraticCurveTo(x - 28, py + 26, x - 30, py - 12);
    ctx.fill();
    ctx.strokeStyle = '#d9c7a4';
    ctx.beginPath();
    ctx.moveTo(x - 26, py + 4);
    ctx.lineTo(x + 26, py + 4);
    ctx.stroke();
    // sarkan sarmaşık
    const vines = [[-24, 120], [-8, 170], [10, 140], [24, 95], [-16, 70]];
    vines.forEach(([dx, len], vi) => {
      const sway = Math.sin(t * 0.7 + vi) * 4;
      ctx.strokeStyle = '#4e7d45';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + dx, py - 10);
      ctx.quadraticCurveTo(x + dx * 1.6 + sway * 0.5, py + len * 0.5, x + dx * 1.2 + sway, py + len);
      ctx.stroke();
      for (let i = 0; i < len / 14; i++) {
        const f = i / (len / 14);
        const lx = x + dx + (dx * 0.4 + sway) * f + (i % 2 ? 5 : -5);
        const ly = py + f * len;
        ctx.fillStyle = i % 3 ? '#6a9e57' : '#8bbf6a';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 7, 4.5, i % 2 ? 0.6 : -0.6, 0, TAU);
        ctx.fill();
      }
    });
    ctx.fillStyle = '#5f9150';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(x - 22 + i * 7.5, py - 16 - (i % 2) * 5, 8, 5, i, 0, TAU); ctx.fill(); }
    this.regions.push({ id: 'macrame', x: x - 45, y: py - 80, w: 90, h: 260 });
  }

  drawFlames(ctx, env) {
    const sill = WIN.y + WIN.h + 4, t = env.t, c0 = WIN.x + WIN.w - 70;
    for (const [cx, ch] of [[c0, 46], [c0 + 28, 30], [c0 + 52, 38]]) {
      const top = sill - ch, fl = 1 + Math.sin(t * 13 + cx) * 0.08 + Math.sin(t * 7.3 + cx * 0.3) * 0.07;
      ctx.fillStyle = '#ffcf6a';
      ctx.beginPath();
      ctx.ellipse(cx + Math.sin(t * 5 + cx) * 0.8, top - 12, 4.2, 9 * fl, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff6d6';
      ctx.beginPath();
      ctx.ellipse(cx, top - 10, 2, 4.5 * fl, 0, 0, TAU);
      ctx.fill();
    }
  }

  drawCandles(ctx, env, glow) {
    const sill = WIN.y + WIN.h + 4, on = env.s.room.candlesOn !== false, t = env.t, c0 = WIN.x + WIN.w - 70;
    const cs = [[c0, 46, '#f3ead8'], [c0 + 28, 30, '#e9d3b4'], [c0 + 52, 38, '#f3ead8']];
    for (const [cx, ch, col] of cs) {
      const top = sill - ch;
      if (!glow) {
        ctx.fillStyle = col;
        ctx.fillRect(cx - 9, top, 18, ch);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(cx + 4, top, 5, ch);
        ctx.strokeStyle = '#3a3026';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, top);
        ctx.lineTo(cx, top - 5);
        ctx.stroke();
      }
      if (on) {
        const fl = 1 + Math.sin(t * 13 + cx) * 0.08 + Math.sin(t * 7.3 + cx * 0.3) * 0.07;
        if (glow) {
          const g = ctx.createRadialGradient(cx, top - 12, 0, cx, top - 12, 110 * fl);
          g.addColorStop(0, `rgba(255,180,90,${0.1 + env.night * 0.25})`);
          g.addColorStop(1, 'rgba(255,170,80,0)');
          ctx.fillStyle = g;
          ctx.fillRect(cx - 120, top - 130, 240, 240);
        }
      }
    }
    if (!glow) this.regions.push({ id: 'candles', x: c0 - 15, y: sill - 70, w: 82, h: 72 });
  }

  drawPainting(ctx, env) {
    const x = 40, y = 190, w = 170, h = 210;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + 6, y + 8, w, h);
    ctx.fillStyle = '#c9a66b';
    ctx.fillRect(x, y, w, h);
    const ix = x + 14, iy = y + 14, iw = w - 28, ih = h - 28;
    const g = ctx.createLinearGradient(0, iy, 0, iy + ih);
    g.addColorStop(0, '#f4d9b8');
    g.addColorStop(0.5, '#f1b9a0');
    g.addColorStop(0.52, '#5f93a8');
    g.addColorStop(1, '#244f66');
    ctx.fillStyle = g;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = '#fff2d6';
    ctx.beginPath();
    ctx.arc(ix + iw * 0.62, iy + ih * 0.42, 16, Math.PI, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(ix + 10 + i * 12, iy + ih * (0.6 + i * 0.07));
      ctx.lineTo(ix + iw - 20 - i * 8, iy + ih * (0.6 + i * 0.07));
      ctx.stroke();
    }
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.moveTo(ix + 30, iy + ih * 0.54);
    ctx.lineTo(ix + 52, iy + ih * 0.54);
    ctx.lineTo(ix + 48, iy + ih * 0.58);
    ctx.lineTo(ix + 34, iy + ih * 0.58);
    ctx.fill();
    ctx.fillRect(ix + 40, iy + ih * 0.44, 2, 16);
    this.regions.push({ id: 'painting', x, y, w, h });
  }

  drawClock(ctx, env) {
    const cx = LAYOUT.CLOCK_X, cy = 150, r = 46;
    const d = env.date, st = (env.s.room && env.s.room.wallClock) || 'classic';
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.arc(cx + 4, cy + 6, r, 0, TAU); ctx.fill();
    let ink = '#2a2a2a', face = '#faf7f0', sec = '#d0533b';
    if (st === 'sun') {
      // güneş ışınlı ayna saat
      ctx.strokeStyle = '#c9a24a';
      ctx.lineCap = 'round';
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU, L = i % 2 ? 66 : 76;
        ctx.lineWidth = i % 2 ? 2 : 3;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)); ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); ctx.stroke();
        ctx.fillStyle = '#e0b85a';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * L, cy + Math.sin(a) * L, i % 2 ? 2 : 3, 0, TAU); ctx.fill();
      }
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#d9b25a'; ctx.beginPath(); ctx.arc(cx, cy, r - 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f7f1e2'; ctx.beginPath(); ctx.arc(cx, cy, r - 13, 0, TAU); ctx.fill();
    } else if (st === 'wood') {
      const g = ctx.createRadialGradient(cx - 10, cy - 10, 5, cx, cy, r);
      g.addColorStop(0, '#c99a6b'); g.addColorStop(1, '#8a5e3c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,30,0.3)'; ctx.lineWidth = 1;
      for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.arc(cx + 6, cy + 4, k * 9, 0, TAU); ctx.stroke(); }
      face = null; ink = '#fff6e6'; sec = '#ffcf9a';
    } else if (st === 'cat') {
      ctx.fillStyle = '#3a3a3e';
      for (const ex of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + ex * 18, cy - r + 8); ctx.lineTo(cx + ex * 36, cy - r - 16); ctx.lineTo(cx + ex * 42, cy - r + 22); ctx.fill(); }
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f2a0a8';
      for (const ex of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + ex * 24, cy - r + 10); ctx.lineTo(cx + ex * 35, cy - r - 6); ctx.lineTo(cx + ex * 38, cy - r + 18); ctx.fill(); }
      face = '#fff8ec';
    } else if (st === 'minimal') {
      ctx.fillStyle = '#e9e4da'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
      face = '#fbfaf6'; ink = '#4a4a4a'; sec = '#e0a458';
    } else {
      ctx.fillStyle = '#3b3b3b'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    }
    if (face) { ctx.fillStyle = face; ctx.beginPath(); ctx.arc(cx, cy, st === 'sun' ? r - 13 : r - 6, 0, TAU); ctx.fill(); }
    const rr = st === 'sun' ? r - 7 : r;
    if (st === 'minimal') {
      ctx.fillStyle = ink;
      for (let i = 0; i < 12; i += 3) { const a = (i / 12) * TAU; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14), 2, 0, TAU); ctx.fill(); }
    } else if (st === 'cat') {
      // gözler ve bıyık
      const look = Math.sin(env.t * 1.4) * 3;
      ctx.fillStyle = '#2a2a2a';
      for (const ex of [-14, 14]) { ctx.beginPath(); ctx.ellipse(cx + ex + look, cy - 16, 3, 4.5, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#f2a0a8'; ctx.beginPath(); ctx.moveTo(cx - 3, cy - 8); ctx.lineTo(cx + 3, cy - 8); ctx.lineTo(cx, cy - 5); ctx.fill();
      ctx.strokeStyle = 'rgba(60,60,60,0.5)'; ctx.lineWidth = 1;
      for (const ex of [-1, 1]) for (const k of [-3, 1]) { ctx.beginPath(); ctx.moveTo(cx + ex * 8, cy - 6 + k); ctx.lineTo(cx + ex * 26, cy - 8 + k * 2); ctx.stroke(); }
      for (let i = 0; i < 12; i += 3) { const a = (i / 12) * TAU - Math.PI / 2; if (i === 0) continue; ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13), 2.2, 0, TAU); ctx.fill(); }
    } else {
      ctx.strokeStyle = ink;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        ctx.lineWidth = i % 3 ? 2 : 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (rr - 12), cy + Math.sin(a) * (rr - 12));
        ctx.lineTo(cx + Math.cos(a) * (rr - 18), cy + Math.sin(a) * (rr - 18));
        ctx.stroke();
      }
    }
    const hh = (d.getHours() % 12) + d.getMinutes() / 60, mm = d.getMinutes() + d.getSeconds() / 60, ss = d.getSeconds() + d.getMilliseconds() / 1000;
    const hand = (a, len, w, c) => {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a - Math.PI / 2) * len, cy + Math.sin(a - Math.PI / 2) * len); ctx.stroke();
    };
    hand((hh / 12) * TAU, rr * 0.45, 5, ink);
    hand((mm / 60) * TAU, rr * 0.7, 3.5, ink);
    hand((ss / 60) * TAU, rr * 0.75, 1.5, sec);
    ctx.lineCap = 'butt';
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, TAU); ctx.fill();
    this.regions.push({ id: 'clock', x: cx - r - 10, y: cy - r - 16, w: r * 2 + 20, h: r * 2 + 26 });
  }

  drawWallPattern(ctx, pat, wall, dark) {
    const L = -3000, Wd = ROOM.W + 6000;
    const ink = (a) => (dark ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`);
    if (pat === 'stars') {
      for (let i = 0, x = L; x < L + Wd; i++, x += 70) for (let k = 0, y = 40 + (i % 2) * 35; y < F - 40; k++, y += 70) {
        const s = 4 + ((i * 7 + k * 3) % 3);
        ctx.fillStyle = dark ? 'rgba(255,220,140,0.55)' : 'rgba(190,140,50,0.35)';
        ctx.beginPath();
        for (let p = 0; p < 8; p++) { const a = (p * Math.PI) / 4, rr = p % 2 ? s * 0.35 : s; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        ctx.fill();
      }
    } else if (pat === 'plain') {
      ctx.fillStyle = ink(0.018);
      for (let x = L; x < L + Wd; x += 44) ctx.fillRect(x, 0, 2, F);
    } else if (pat === 'stripe') {
      ctx.fillStyle = ink(0.05);
      for (let x = L; x < L + Wd; x += 60) ctx.fillRect(x, 0, 26, F);
    } else if (pat === 'wainscot') {
      const top = F - 260;
      ctx.fillStyle = css(mix(wall, '#ffffff', dark ? 0.12 : 0.45));
      ctx.fillRect(L, top, Wd, 260);
      ctx.fillStyle = ink(0.08);
      ctx.fillRect(L, top, Wd, 4);
      ctx.fillStyle = css(mix(wall, '#ffffff', dark ? 0.2 : 0.6));
      ctx.fillRect(L, top - 10, Wd, 10);
      ctx.strokeStyle = ink(0.07);
      ctx.lineWidth = 2;
      for (let x = L + 20; x < L + Wd; x += 120) ctx.strokeRect(x, top + 30, 96, 190);
    } else if (pat === 'brick') {
      ctx.strokeStyle = ink(0.07);
      ctx.lineWidth = 2;
      for (let r = 0, y = 20; y < F; r++, y += 34) {
        ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + Wd, y); ctx.stroke();
        for (let x = L + (r % 2) * 40; x < L + Wd; x += 80) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 34); ctx.stroke(); }
      }
    } else if (pat === 'flower') {
      for (let r = 0, y = 60; y < F; r++, y += 90) for (let x = L + (r % 2) * 55; x < L + Wd; x += 110) {
        ctx.fillStyle = ink(0.06);
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 0, TAU); ctx.fill(); }
        ctx.fillStyle = ink(0.09);
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill();
      }
    } else if (pat === 'dots') {
      ctx.fillStyle = ink(0.07);
      for (let r = 0, y = 30; y < F; r++, y += 46) for (let x = L + (r % 2) * 23; x < L + Wd; x += 46) { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
    } else if (pat === 'grid') {
      ctx.fillStyle = ink(0.04);
      for (let x = L; x < L + Wd; x += 80) ctx.fillRect(x, 0, 18, F);
      for (let y = 30; y < F; y += 80) ctx.fillRect(L, y, Wd, 18);
    }
  }

  drawShelf(ctx, env) {
    const { x, y, w, h } = SHELF;
    const SS = SHELF_STYLES[(env.s.design || {}).shelf] || SHELF_STYLES.walnut;
    const wood = [SS[1], SS[2]];
    const shape = (env.s.design || {}).shelfShape || 'classic';
    if (shape === 'arch') {
      ctx.fillStyle = wood[0];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 70, x + w, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.beginPath(); ctx.moveTo(x + 18, y); ctx.quadraticCurveTo(x + w / 2, y - 48, x + w - 18, y); ctx.closePath(); ctx.fill();
    } else if (shape === 'crown') {
      ctx.fillStyle = wood[0];
      ctx.fillRect(x - 14, y - 26, w + 28, 14);
      ctx.fillRect(x - 6, y - 14, w + 12, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(x - 14, y - 26, w + 28, 3);
    }
    this.regions.push({ id: 'shelf', x, y: y - 20, w, h: h + 20 });
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + 10, y + 10, w, h - 10);
    // arka panel
    ctx.fillStyle = SS[3];
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 18, y + 18, w - 36, h - 18);
    // raflar
    const shelves = [y, 380, 510, 640, F - 20];
    ctx.fillStyle = wood[0];
    ctx.fillRect(x, y - 4, w, 18);
    ctx.fillRect(x, y, 18, h);
    ctx.fillRect(x + w - 18, y, 18, h);
    for (const sy of shelves.slice(1)) {
      ctx.fillStyle = wood[0];
      ctx.fillRect(x + 10, sy, w - 20, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x + 18, sy + 14, w - 36, 5);
    }
    ctx.fillStyle = wood[1];
    if (shape === 'legs') {
      ctx.fillRect(x, F - 34, w, 14);
      for (const lx of [x + 10, x + w - 22]) { ctx.beginPath(); ctx.moveTo(lx, F - 20); ctx.lineTo(lx + 12, F - 20); ctx.lineTo(lx + 9, F); ctx.lineTo(lx + 3, F); ctx.fill(); }
    } else ctx.fillRect(x, F - 20, w, 20);

    // raf 1: sarmaşık saksı, yatık kitaplar, çerçeve
    this.drawPothos(ctx, env, x + 62, 380);
    const stack = [['#d9cbb0', 70], ['#8aa59b', 64], ['#c46a4d', 74]];
    stack.forEach(([c, ww], i) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + 150, 380 - 14 * (i + 1), ww, 13);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 150, 380 - 14 * (i + 1) + 2, ww, 2);
    });
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(x + 250, 318, 64, 62);
    ctx.fillStyle = '#7fb0c1';
    ctx.fillRect(x + 258, 326, 48, 46);
    ctx.fillStyle = '#f3e3b8';
    ctx.beginPath();
    ctx.arc(x + 282, 352, 10, Math.PI, TAU);
    ctx.fill();

    // raf 2: radyo + kitaplar
    this.drawRadio(ctx, env, x + 28, 510);
    this.drawBooks(ctx, env, [0, 1, 2], x + 196, 510);
    // raf 3: kitaplar + deniz kabuğu kavanozu
    this.drawBooks(ctx, env, [3, 4, 5], x + 28, 640);
    const deco = [['#6d7f99', 18, 96], ['#b9a37a', 22, 88], ['#8c4a4a', 16, 100], ['#4e6b5a', 24, 92]];
    let bx = x + 150;
    for (const [c, bw, bh] of deco) {
      ctx.fillStyle = c;
      ctx.fillRect(bx, 640 - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(bx, 640 - bh + 8, bw, 2);
      bx += bw + 2;
    }
    // kavanoz
    ctx.fillStyle = 'rgba(220,240,245,0.35)';
    ctx.fillRect(x + 262, 570, 56, 70);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 262, 570, 56, 70);
    for (const [sx, sy, c] of [[278, 625, '#f4c9b5'], [296, 628, '#fff1d6'], [288, 612, '#e7a98f'], [304, 614, '#d9e6ec']]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + sx, sy, 7, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#b08d5b';
    ctx.fillRect(x + 258, 562, 64, 10);
    // raf 4: dik duran oyun kutuları (kitap gibi), yanında sepet ve zarlar
    {
      const base = 786;
      const boxes = [
        ['#e07a5f', '#b85a42', 'SUDOKU', '🔢', 'sudoku', 122],
        ['#3f7bd9', '#2c5aa6', 'DAMA', '⚪', 'dama', 114],
        ['#f2c14e', '#c99a2c', '2048', '🟨', 'g2048', 118],
        ['#2f9f6a', '#20784e', 'HAFIZA', '🃏', 'memory', 124],
        ['#8a5cd6', '#6440a8', 'MAYIN', '💣', 'mines', 112],
        ['#e8637a', '#b8465a', 'XOX', '❌', 'xox', 108],
        ['#3fa3a8', '#2a7a7e', '15', '🧩', 'fifteen', 116],
      ];
      let bx = x + 26;
      const hov = this.hoverGame;
      boxes.forEach(([c, c2, label, ico, gid, bh], i) => {
        const bw = 24, lift = hov === gid ? 6 : 0, top = base - bh - lift;
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(bx + 2, top + 3, bw, bh);
        const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        g.addColorStop(0, c2); g.addColorStop(0.25, c); g.addColorStop(0.8, c); g.addColorStop(1, c2);
        ctx.fillStyle = g;
        roundRect(ctx, bx, top, bw, bh, 3);
        ctx.fill();
        // üst ve alt bant
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(bx + 3, top + 6, bw - 6, 2);
        ctx.fillRect(bx + 3, top + bh - 9, bw - 6, 2);
        // mini simge
        ctx.font = '13px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ico, bx + bw / 2, top + 25);
        // dikey yazı
        ctx.save();
        ctx.translate(bx + bw / 2 + 4, top + bh - 14);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = '#fffaf0';
        ctx.font = '900 11px Nunito, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label, 0, 0);
        ctx.restore();
        this.regions.push({ id: 'game:' + gid, x: bx - 1, y: top, w: bw + 2, h: bh });
        bx += bw + 3;
      });
      ctx.textAlign = 'left';
      // sepet
      const bxx = x + 222, bww = 100;
      const sg = ctx.createLinearGradient(0, 700, 0, 785);
      sg.addColorStop(0, '#d8b77d');
      sg.addColorStop(1, '#a8834d');
      ctx.fillStyle = sg;
      ctx.fillRect(bxx, 700, bww, 86);
      ctx.strokeStyle = 'rgba(90,60,30,0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(bxx, 710 + i * 15); ctx.lineTo(bxx + bww, 710 + i * 15); ctx.stroke(); }
      // zarlar sepetin üstünde
      const D = this.dice || (this.dice = { a: 5, b: 3, until: 0 });
      const rolling = performance.now() < D.until;
      if (rolling && (!D.lt || performance.now() - D.lt > 70)) { D.a = 1 + Math.floor(Math.random() * 6); D.b = 1 + Math.floor(Math.random() * 6); D.lt = performance.now(); }
      const PIPS = { 1: [[0, 0]], 2: [[-4, -4], [4, 4]], 3: [[-4, -4], [0, 0], [4, 4]], 4: [[-4, -4], [4, -4], [-4, 4], [4, 4]], 5: [[-4, -4], [4, -4], [0, 0], [-4, 4], [4, 4]], 6: [[-4, -4], [4, -4], [-4, 0], [4, 0], [-4, 4], [4, 4]] };
      [[bxx + 34, D.a, -0.2], [bxx + 64, D.b, 0.25]].forEach(([dx, v, rr], k) => {
        const jx = rolling ? Math.sin(env.t * 40 + k) * 3 : 0, jy = rolling ? -Math.abs(Math.sin(env.t * 30 + k * 2)) * 8 : 0;
        ctx.save();
        ctx.translate(dx + jx, 688 + jy);
        ctx.rotate(rolling ? env.t * 14 * (k ? 1 : -1) : rr);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        roundRect(ctx, -9, -7, 18, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#fffaf0';
        roundRect(ctx, -9, -9, 18, 18, 4);
        ctx.fill();
        ctx.fillStyle = v === 1 ? '#d64545' : '#3a2a22';
        for (const [px, py] of PIPS[v]) { ctx.beginPath(); ctx.arc(px, py, v === 1 ? 2.6 : 1.7, 0, TAU); ctx.fill(); }
        ctx.restore();
      });
      this.regions.push({ id: 'dice', x: bxx + 16, y: 666, w: 70, h: 36 });
    }
  }

  rollDice() {
    const D = this.dice || (this.dice = { a: 1, b: 1, until: 0 });
    D.until = performance.now() + 750;
    return new Promise((res) => setTimeout(() => res([D.a, D.b]), 800));
  }

  // ---------- Çalışma masası (sahnenin merkezi) ----------
  deskItems(s) {
    if (!s.deskItems) s.deskItems = { lamp: true, mug: true, dclock: true, calendar: true, frame: true, pencup: true, plantd: true, headphones: false, books: false };
    return s.deskItems;
  }

  drawDesk(ctx, env) {
    const s = env.s, t = env.t, now = Date.now();
    const desk = s.desk || (s.desk = { drink: 'tea', at: 0, lamp: true });
    const it = this.deskItems(s);
    this.deskLampHead = null;
    const { x: X, w: Wd, top } = LAYOUT.DESK, R = X + Wd;
    this.regions.push({ id: 'desk', x: X - 10, y: top - 150, w: Wd + 20, h: F - top + 150 });

    // gölge
    const sg = ctx.createRadialGradient(X + Wd / 2, F, 20, X + Wd / 2, F, Wd * 0.6);
    sg.addColorStop(0, 'rgba(0,0,0,0.2)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(X + Wd / 2, F + 4, Wd * 0.6, 18, 0, 0, TAU);
    ctx.fill();
    const DS = DESK_STYLES[s.deskStyle] || DESK_STYLES.oak;
    const wood = DS.wood, top2 = DS.top;
    // bacaklar ve arka kuşak
    ctx.fillStyle = wood[1];
    ctx.fillRect(X + 16, top + 16, 14, F - top - 16);
    ctx.fillRect(X + 30, top + 16, R - X - 150, 22);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(X + 30, top + 38, R - X - 150, 3);
    // ince orta çekmece
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(X + 200, top + 18, 200, 18);
    ctx.fillStyle = '#c9a25a';
    roundRect(ctx, X + 288, top + 25, 24, 5, 2.5);
    ctx.fill();
    // çekmeceli blok
    const dg = ctx.createLinearGradient(0, top, 0, F);
    dg.addColorStop(0, wood[0]);
    dg.addColorStop(1, wood[1]);
    ctx.fillStyle = dg;
    ctx.fillRect(R - 120, top + 16, 108, F - top - 20);
    const openD = s.desk ? s.desk.drawer : -1;
    for (let i = 0; i < 3; i++) {
      const y = top + 26 + i * 64, op = openD === i;
      if (op) {
        // açık çekmece: içi görünür, ön panel biraz aşağı-öne
        ctx.fillStyle = 'rgba(40,24,14,0.55)';
        ctx.fillRect(R - 114, y - 2, 96, 20);
        ctx.fillStyle = css(mix(wood[1], '#000000', 0.25));
        ctx.beginPath(); ctx.moveTo(R - 118, y + 4); ctx.lineTo(R - 14, y + 4); ctx.lineTo(R - 18, y + 16); ctx.lineTo(R - 114, y + 16); ctx.fill();
        // içindekiler
        if (i === 0) {
          for (const [px, c] of [[R - 104, '#fff3a3'], [R - 92, '#ffd1dc'], [R - 80, '#cfe4ff']]) { ctx.fillStyle = c; ctx.fillRect(px, y - 2, 11, 10); }
          ctx.fillStyle = '#e0a458'; ctx.fillRect(R - 64, y + 2, 34, 3);
          ctx.fillStyle = '#3f7bd9'; ctx.fillRect(R - 62, y + 7, 30, 3);
        } else if (i === 1) {
          ctx.fillStyle = '#f4ead8'; ctx.save(); ctx.translate(R - 84, y + 4); ctx.rotate(-0.08); ctx.fillRect(-18, -8, 36, 14); ctx.restore();
          ctx.strokeStyle = '#c96f5a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(R - 102, y - 3); ctx.lineTo(R - 84, y + 4); ctx.lineTo(R - 66, y - 3); ctx.stroke();
          ctx.fillStyle = '#9fd8c8'; ctx.fillRect(R - 56, y - 4, 22, 16);
          ctx.fillStyle = '#fffaf0'; ctx.fillRect(R - 54, y - 2, 18, 10);
        } else {
          ctx.fillStyle = '#6a3e2a'; ctx.fillRect(R - 104, y - 2, 30, 12);
          ctx.fillStyle = '#c9ccd0'; ctx.fillRect(R - 104, y - 2, 30, 3);
          for (const [px, c] of [[R - 62, '#e8637a'], [R - 50, '#f2c14e'], [R - 38, '#2f9f6a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, y + 4, 4.5, 0, TAU); ctx.fill(); }
        }
      }
      const fy = op ? y + 14 : y;
      if (op) {
        ctx.fillStyle = dg;
        ctx.fillRect(R - 117, fy, 102, 56);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(R - 117, fy + 56, 102, 4);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.strokeRect(op ? R - 117 : R - 114, fy, op ? 102 : 96, 56);
      ctx.fillStyle = '#c9a25a';
      roundRect(ctx, R - 78, fy + 25, 24, 6, 3);
      ctx.fill();
      this.regions.push({ id: 'drawer:' + i, x: R - 118, y: y - 4, w: 106, h: 62 });
    }
    // tabla
    ctx.fillStyle = top2;
    ctx.fillRect(X, top, Wd, 17);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(X, top, Wd, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(X, top + 14, Wd, 3);
    // masa altı minder (ayak koyma)
    ctx.fillStyle = '#9fb3a8';
    ctx.beginPath();
    ctx.ellipse(X + 270, F - 6, 46, 9, 0, 0, TAU);
    ctx.fill();

    // ---- masa lambası (mimar lambası, ışık masaya doğru)
    if (it.lamp) this.drawDeskLamp(ctx, env, X + 36, top, desk.lamp);
    if (it.plantd) this.drawSucculent(ctx, env, X + 86, top);
    if (it.frame) this.drawPhotoFrame(ctx, env, X + 140, top);
    if (it.pencup) this.drawPencup(ctx, X + 188, top);

    // ---- laptop
    const lw = 214, lx = X + Wd / 2 - lw / 2, sh = 138, sy = top - sh - 6;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(lx + lw / 2, top + 1, lw / 2 + 18, 5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#cfd3d8';
    ctx.beginPath();
    ctx.moveTo(lx - 16, top);
    ctx.lineTo(lx + lw + 16, top);
    ctx.lineTo(lx + lw + 8, top - 7);
    ctx.lineTo(lx - 8, top - 7);
    ctx.fill();
    ctx.fillStyle = '#a3a9b0';
    ctx.fillRect(lx + lw / 2 - 20, top - 2, 40, 2);
    ctx.fillStyle = '#2a2e33';
    roundRect(ctx, lx, sy, lw, sh, 7);
    ctx.fill();
    ctx.fillStyle = '#3a3f45';
    ctx.beginPath();
    ctx.arc(lx + lw / 2, sy + 4, 1.6, 0, TAU);
    ctx.fill();
    this.drawLaptopScreen(ctx, env, lx + 7, sy + 8, lw - 14, sh - 16);
    this.regions.push({ id: 'laptop', x: lx - 14, y: sy - 6, w: lw + 28, h: sh + 14 });
    if (it.headphones) this.drawHeadphones(ctx, lx - 36, top);

    // ---- çay / kahve
    const mx = R - 168;
    if (it.mug) {
      const fill = clamp(1 - (now - (desk.at || 0)) / (25 * 60000), 0, 1), warm = now - (desk.at || 0) < 9 * 60000;
      this.drawDrink(ctx, env, mx, top, desk.drink, fill, warm);
      this.regions.push({ id: 'mug', x: mx - 26, y: top - 96, w: 52, h: 98 });
    }
    // ---- kitaplar + sevimli saat
    let cy0 = top;
    if (it.books) {
      [['#7b8f6a', 66], ['#e8dcc4', 60], ['#c46a4d', 70]].forEach(([c, bw], i) => {
        ctx.fillStyle = c;
        ctx.fillRect(R - 112 + (i % 2) * 4 - bw / 2 + 4, top - 12 * (i + 1), bw, 11);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(R - 112 + (i % 2) * 4 - bw / 2 + 4, top - 12 * (i + 1) + 2, bw, 2);
      });
      cy0 = top - 36;
    }
    if (it.dclock) this.drawCuteClock(ctx, env, R - 108, cy0);
    if (it.calendar) this.drawDeskCalendar(ctx, env, R - 40, top);

    // ---- sandalye (masaya yanaşık): yuvarlak sırtlık, kabarık minder
    const cx = X + Wd / 2;
    const CH = CHAIR_STYLES[s.chairStyle] || CHAIR_STYLES.blush;
    // incelen, hafif açılı ayaklar
    ctx.fillStyle = '#5c4a3a';
    for (const [lx2, d] of [[cx - 50, -1], [cx + 50, 1]]) {
      ctx.beginPath();
      ctx.moveTo(lx2 - 4, 738); ctx.lineTo(lx2 + 4, 738); ctx.lineTo(lx2 + 3 + d * 5, F - 3); ctx.lineTo(lx2 - 2 + d * 5, F - 3);
      ctx.fill();
      ctx.fillStyle = '#e0a458';
      ctx.beginPath(); ctx.ellipse(lx2 + 0.5 + d * 5, F - 2, 4, 2.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5c4a3a';
    }
    // sırtlık: üstü kemerli ahşap çerçeve
    ctx.fillStyle = CH[0];
    ctx.beginPath();
    ctx.moveTo(cx - 62, 742);
    ctx.lineTo(cx - 62, 664);
    ctx.quadraticCurveTo(cx - 62, 630, cx, 626);
    ctx.quadraticCurveTo(cx + 62, 630, cx + 62, 664);
    ctx.lineTo(cx + 62, 742);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.moveTo(cx - 54, 660); ctx.quadraticCurveTo(cx - 52, 636, cx, 633); ctx.lineTo(cx, 638); ctx.quadraticCurveTo(cx - 46, 642, cx - 48, 664); ctx.fill();
    // kabarık minder (kapitone)
    const cg = ctx.createLinearGradient(0, 640, 0, 732);
    cg.addColorStop(0, css(mix(CH[1], '#ffffff', 0.18)));
    cg.addColorStop(1, css(mix(CH[1], '#000000', 0.08)));
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(cx - 50, 728);
    ctx.lineTo(cx - 52, 668);
    ctx.quadraticCurveTo(cx - 50, 642, cx, 640);
    ctx.quadraticCurveTo(cx + 50, 642, cx + 52, 668);
    ctx.lineTo(cx + 50, 728);
    ctx.quadraticCurveTo(cx, 736, cx - 50, 728);
    ctx.fill();
    // kapitone düğmeleri ve dikiş izleri
    ctx.strokeStyle = 'rgba(120,80,60,0.18)';
    ctx.lineWidth = 1.5;
    const btn = [[cx - 24, 670], [cx, 670], [cx + 24, 670], [cx - 12, 694], [cx + 12, 694], [cx - 24, 716], [cx, 716], [cx + 24, 716]];
    for (const [bx3, by3] of btn) {
      ctx.beginPath();
      for (const a2 of [0.6, 2.2, 3.8, 5.4]) { ctx.moveTo(bx3, by3); ctx.lineTo(bx3 + Math.cos(a2) * 6, by3 + Math.sin(a2) * 6); }
      ctx.stroke();
      ctx.fillStyle = css(mix(CH[1], '#000000', 0.25));
      ctx.beginPath(); ctx.arc(bx3, by3, 2.6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(bx3 - 0.8, by3 - 0.8, 1, 0, TAU); ctx.fill();
    }
    // minder bağcığı: küçük fiyonk
    ctx.fillStyle = css(mix(CH[0], '#ffffff', 0.25));
    ctx.beginPath(); ctx.ellipse(cx - 58, 650, 5, 3.5, -0.5, 0, TAU); ctx.ellipse(cx - 58, 660, 5, 3.5, 0.5, 0, TAU); ctx.fill();
    ctx.fillRect(cx - 58, 652, 1.6, 16);
    // battaniye: sırtlığın sağ omzuna atılmış, kemeri izleyip yandan sarkıyor
    const bl = '#c96f5a', bl2 = '#a8513f';
    const blanket = () => {
      ctx.beginPath();
      ctx.moveTo(cx + 4, 627);
      ctx.quadraticCurveTo(cx + 50, 628, cx + 62, 658);   // sırt kemerini izler
      ctx.quadraticCurveTo(cx + 70, 690, cx + 72, 772);   // dış kenardan sarkar
      ctx.lineTo(cx + 44, 776);
      ctx.quadraticCurveTo(cx + 44, 712, cx + 40, 676);   // iç kenar
      ctx.quadraticCurveTo(cx + 30, 650, cx + 2, 642);    // ön kıvrım
      ctx.closePath();
    };
    const bg2 = ctx.createLinearGradient(cx, 0, cx + 72, 0);
    bg2.addColorStop(0, bl2); bg2.addColorStop(0.45, bl); bg2.addColorStop(1, bl2);
    ctx.fillStyle = bg2;
    blanket();
    ctx.fill();
    // ekose çizgiler (battaniyenin içinde)
    ctx.save();
    blanket();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,236,210,0.35)';
    ctx.lineWidth = 2;
    for (const yy of [668, 700, 732, 764]) { ctx.beginPath(); ctx.moveTo(cx, yy); ctx.lineTo(cx + 80, yy + 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(80,30,20,0.25)';
    ctx.lineWidth = 3;
    for (const xx of [cx + 50, cx + 62]) { ctx.beginPath(); ctx.moveTo(xx, 620); ctx.lineTo(xx + 4, 780); ctx.stroke(); }
    // omuzdaki katlanma gölgesi
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.moveTo(cx + 2, 642); ctx.quadraticCurveTo(cx + 30, 650, cx + 40, 676); ctx.lineTo(cx + 46, 676); ctx.quadraticCurveTo(cx + 34, 646, cx + 4, 636); ctx.fill();
    ctx.restore();
    // püsküller
    ctx.fillStyle = 'rgba(255,236,210,0.75)';
    for (let k = 0; k < 6; k++) ctx.fillRect(cx + 46 + k * 4.6, 773 + (k % 2), 1.8, 8);
  }

  drawDeskLamp(ctx, env, bx, top, on) {
    const metal = '#33403e', metal2 = '#4c5d5a', shade = ['#e88a6c', '#d0694d', '#b65740'];
    // taban: yuvarlak, hafif kubbeli
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(bx + 2, top - 1, 26, 5, 0, 0, TAU); ctx.fill();
    const bg = ctx.createLinearGradient(bx - 24, 0, bx + 24, 0);
    bg.addColorStop(0, metal); bg.addColorStop(0.45, metal2); bg.addColorStop(1, metal);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(bx, top - 5, 24, 7, 0, Math.PI, 0); ctx.lineTo(bx + 24, top - 3); ctx.ellipse(bx, top - 3, 24, 5, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = metal2;
    ctx.beginPath(); ctx.ellipse(bx, top - 9, 9, 3, 0, 0, TAU); ctx.fill();
    // kollar: çift çubuk + yay
    const j1 = { x: bx, y: top - 10 }, j2 = { x: bx + 20, y: top - 112 }, j3 = { x: bx + 84, y: top - 134 };
    const rod = (a, b, off) => {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), nx = (-dy / L) * off, ny = (dx / L) * off;
      ctx.beginPath(); ctx.moveTo(a.x + nx, a.y + ny); ctx.lineTo(b.x + nx, b.y + ny); ctx.stroke();
    };
    ctx.strokeStyle = metal;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2;
    rod(j1, j2, -2.2); rod(j1, j2, 2.2);
    rod(j2, j3, -2.2); rod(j2, j3, 2.2);
    // yaylar
    ctx.strokeStyle = 'rgba(190,190,180,0.85)';
    ctx.lineWidth = 1;
    for (const [a, b] of [[j1, j2], [j2, j3]]) {
      const n = 10;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const t = 0.25 + (i / n) * 0.45, px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
        const o = (i % 2 ? 3 : -3) + 7;
        ctx.lineTo(px + (-dy / L) * o, py + (dx / L) * o);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    for (const j of [j1, j2]) {
      ctx.fillStyle = '#e0a458'; ctx.beginPath(); ctx.arc(j.x, j.y, 4.5, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(j.x - 1.2, j.y - 1.2, 1.6, 0, TAU); ctx.fill();
    }
    // başlık: masaya doğru, hafif öne eğik kubbe
    const tilt = -0.32; // negatif: ağzı sağ-aşağı bakar
    ctx.save();
    ctx.translate(j3.x, j3.y);
    ctx.rotate(tilt);
    // boyun
    ctx.fillStyle = metal;
    roundRect(ctx, -4, -6, 8, 14, 3);
    ctx.fill();
    // kubbe
    const hg = ctx.createLinearGradient(-30, 0, 30, 0);
    hg.addColorStop(0, shade[2]); hg.addColorStop(0.35, shade[0]); hg.addColorStop(0.7, shade[1]); hg.addColorStop(1, shade[2]);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-9, 6);
    ctx.bezierCurveTo(-20, 8, -28, 22, -30, 38);
    ctx.lineTo(30, 38);
    ctx.bezierCurveTo(28, 22, 20, 8, 9, 6);
    ctx.closePath();
    ctx.fill();
    // parlama
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(-6, 9); ctx.bezierCurveTo(-14, 12, -19, 22, -21, 33); ctx.lineTo(-16, 33); ctx.bezierCurveTo(-14, 22, -10, 14, -4, 10); ctx.fill();
    // ağız ve ampul
    ctx.fillStyle = shade[2];
    ctx.beginPath(); ctx.ellipse(0, 38, 30, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = on ? '#fff3cf' : '#e4dccd';
    ctx.beginPath(); ctx.ellipse(0, 38, 26, 3.4, 0, 0, TAU); ctx.fill();
    if (on) {
      const bgl = ctx.createRadialGradient(0, 39, 1, 0, 39, 16);
      bgl.addColorStop(0, 'rgba(255,255,240,1)'); bgl.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = bgl;
      ctx.beginPath(); ctx.arc(0, 39, 16, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#e0a458';
    ctx.beginPath(); ctx.arc(j3.x, j3.y, 4.5, 0, TAU); ctx.fill();
    // ışık: başlığın ağzından masaya yumuşak koni ve ışık havuzu
    const dirx = -Math.sin(tilt), diry = Math.cos(tilt);
    const hx = j3.x + dirx * 40, hy = j3.y + diry * 40;
    this.deskLampHead = { x: hx, y: hy, on };
    if (on) {
      const px = hx + (dirx / diry) * (top - hy), py = top;
      const cg = ctx.createLinearGradient(hx, hy, px, py);
      cg.addColorStop(0, 'rgba(255,236,180,0.26)');
      cg.addColorStop(1, 'rgba(255,236,180,0.03)');
      ctx.fillStyle = cg;
      const ex = Math.cos(tilt) * 27, ey = Math.sin(tilt) * 27;
      ctx.beginPath();
      ctx.moveTo(hx - ex, hy - ey);
      ctx.lineTo(hx + ex, hy + ey);
      ctx.lineTo(px + 62, py);
      ctx.lineTo(px - 62, py);
      ctx.closePath();
      ctx.fill();
      const pg = ctx.createRadialGradient(px, py, 4, px, py, 80);
      pg.addColorStop(0, 'rgba(255,230,170,0.45)');
      pg.addColorStop(1, 'rgba(255,230,170,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(px, py + 2, 80, 10, 0, 0, TAU);
      ctx.fill();
    }
    this.regions.push({ id: 'desklamp', x: bx - 28, y: top - 180, w: 150, h: 180 });
  }

  drawSucculent(ctx, env, x, top) {
    ctx.fillStyle = '#e9e4da';
    ctx.beginPath();
    ctx.moveTo(x - 15, top);
    ctx.lineTo(x + 15, top);
    ctx.lineTo(x + 18, top - 24);
    ctx.lineTo(x - 18, top - 24);
    ctx.fill();
    ctx.fillStyle = '#8fb3a0';
    ctx.fillRect(x - 18, top - 24, 36, 4);
    const sw = Math.sin(env.t * 0.6) * 0.03;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.36 + sw;
      ctx.save();
      ctx.translate(x, top - 24);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? '#7fb08a' : '#9cc7a2';
      ctx.beginPath();
      ctx.ellipse(13, 0, 14, 5.5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#e8a0a8';
    ctx.beginPath();
    ctx.arc(x + 3, top - 40, 3, 0, TAU);
    ctx.fill();
  }

  drawPencup(ctx, x, top) {
    const pens = [['#e07a5f', -6, 44], ['#3f7bd9', 0, 50], ['#f2c14e', 6, 40], ['#2f9f6a', 3, 46]];
    for (const [c, dx, h] of pens) {
      ctx.save();
      ctx.translate(x + dx, top - 8);
      ctx.rotate(dx * 0.04);
      ctx.fillStyle = c;
      ctx.fillRect(-2, -h, 4, h);
      ctx.fillStyle = '#333';
      ctx.fillRect(-2, -h - 4, 4, 4);
      ctx.restore();
    }
    ctx.fillStyle = '#8fb3c9';
    roundRect(ctx, x - 13, top - 30, 26, 30, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x - 9, top - 26, 4, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', x + 3, top - 11);
  }

  drawPhotoFrame(ctx, env, x, top) {
    const w = 62, h = 76, fx = x - w / 2, fy = top - h - 2;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(fx + 4, fy + 4, w, h);
    ctx.fillStyle = '#f4ede2';
    ctx.fillRect(fx, fy, w, h);
    ctx.strokeStyle = '#b08d5b';
    ctx.lineWidth = 4;
    ctx.strokeRect(fx + 2, fy + 2, w - 4, h - 4);
    const ix = fx + 8, iy = fy + 8, iw = w - 16, ih = h - 16;
    const img = this.photoImg;
    if (img && img.complete && img.naturalWidth) {
      const sc = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
      const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ix, iy, iw, ih);
      ctx.clip();
      ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(0, iy, 0, iy + ih);
      g.addColorStop(0, '#cfe6ee');
      g.addColorStop(1, '#f3e3cf');
      ctx.fillStyle = g;
      ctx.fillRect(ix, iy, iw, ih);
      ctx.fillStyle = '#b9a68a';
      ctx.font = '800 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', x, iy + ih / 2 + 4);
      ctx.font = '700 8px Nunito, Segoe UI, sans-serif';
      ctx.fillText('fotoğraf', x, iy + ih / 2 + 18);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ix + iw * 0.5, iy);
    ctx.lineTo(ix, iy + ih * 0.6);
    ctx.fill();
    this.regions.push({ id: 'frame', x: fx - 4, y: fy - 4, w: w + 8, h: h + 8 });
  }

  drawHeadphones(ctx, x, top) {
    ctx.strokeStyle = '#5a6670';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(x, top - 6, 30, 16, 0, Math.PI, TAU);
    ctx.stroke();
    ctx.fillStyle = '#f2c4b0';
    for (const dx of [-30, 30]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, top - 8, 11, 8, 0, 0, TAU);
      ctx.fill();
    }
  }

  drawDrink(ctx, env, mx, top, drink, fill, warm) {
    const t = env.t;
    if (drink === 'tea') {
      ctx.fillStyle = '#e9e4da';
      ctx.beginPath();
      ctx.ellipse(mx, top - 2, 22, 5, 0, 0, TAU);
      ctx.fill();
      const glass = () => {
        ctx.beginPath();
        ctx.moveTo(mx - 10, top - 4);
        ctx.quadraticCurveTo(mx - 14, top - 20, mx - 8, top - 29);
        ctx.quadraticCurveTo(mx - 14, top - 40, mx - 12, top - 52);
        ctx.lineTo(mx + 12, top - 52);
        ctx.quadraticCurveTo(mx + 14, top - 40, mx + 8, top - 29);
        ctx.quadraticCurveTo(mx + 14, top - 20, mx + 10, top - 4);
        ctx.closePath();
      };
      ctx.save();
      glass();
      ctx.clip();
      ctx.fillStyle = 'rgba(230,245,245,0.35)';
      ctx.fillRect(mx - 15, top - 54, 30, 52);
      ctx.fillStyle = '#b5401f';
      const lvl = top - 4 - 45 * fill;
      ctx.fillRect(mx - 15, lvl, 30, top - lvl);
      ctx.fillStyle = 'rgba(255,180,120,0.5)';
      ctx.fillRect(mx - 15, lvl, 30, 2);
      ctx.restore();
      glass();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(mx - 8, top - 47, 2, 14);
      // çay kaşığı
      ctx.strokeStyle = '#c9ccd0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx + 14, top - 2);
      ctx.lineTo(mx + 30, top - 1);
      ctx.stroke();
    } else if (drink === 'cocoa' || drink === 'latte' || drink === 'herbal') {
      // kupa: renk ve üstü içeceğe göre
      const cup = { cocoa: '#e07a5f', latte: '#f4efe6', herbal: '#9cc78a' }[drink];
      const liq = { cocoa: '#6a3e2a', latte: '#c9a27a', herbal: '#c9b44a' }[drink];
      ctx.fillStyle = cup;
      roundRect(ctx, mx - 17, top - 38, 34, 36, 8);
      ctx.fill();
      ctx.strokeStyle = cup; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(mx + 18, top - 21, 8, -1.3, 1.3); ctx.stroke();
      ctx.fillStyle = fill > 0.05 ? liq : '#cdbfa5';
      ctx.beginPath(); ctx.ellipse(mx, top - 36, 14, 3.4, 0, 0, TAU); ctx.fill();
      if (fill > 0.05 && drink === 'cocoa') for (const [ox, oy] of [[-6, -37], [2, -38], [7, -36]]) { ctx.fillStyle = '#fff8f0'; roundRect(ctx, mx + ox - 3, top + oy - 3, 6, 5, 1.5); ctx.fill(); }
      if (fill > 0.05 && drink === 'latte') { ctx.strokeStyle = '#f6ead8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(mx - 2, top - 36, 4, 0, Math.PI); ctx.arc(mx + 3, top - 36, 4, 0, Math.PI); ctx.stroke(); }
      if (drink === 'herbal') { ctx.strokeStyle = '#efe4d2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx + 8, top - 37); ctx.lineTo(mx + 14, top - 24); ctx.stroke(); ctx.fillStyle = '#f2c14e'; ctx.fillRect(mx + 11, top - 25, 7, 8); }
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(mx + 6, top - 38, 11, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(drink === 'cocoa' ? '☁' : drink === 'latte' ? '♥' : '❀', mx - 4, top - 14);
    } else if (drink === 'lemonade' || drink === 'water') {
      // soğuk içecek: uzun bardak, buz ve limon dilimi
      const glass = () => { ctx.beginPath(); ctx.moveTo(mx - 13, top - 50); ctx.lineTo(mx + 13, top - 50); ctx.lineTo(mx + 10, top - 3); ctx.lineTo(mx - 10, top - 3); ctx.closePath(); };
      ctx.save(); glass(); ctx.clip();
      ctx.fillStyle = 'rgba(230,245,250,0.3)'; ctx.fillRect(mx - 14, top - 52, 28, 50);
      const lvl = top - 3 - 42 * Math.max(0.08, fill);
      ctx.fillStyle = drink === 'lemonade' ? 'rgba(246,214,106,0.85)' : 'rgba(190,225,240,0.6)';
      ctx.fillRect(mx - 14, lvl, 28, top - lvl);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const [ox, oy] of [[-5, 8], [3, 16], [-2, 24]]) { roundRect(ctx, mx + ox - 4, lvl + oy - 4, 8, 8, 2); ctx.fill(); }
      ctx.restore();
      glass(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = '#f6d66a'; ctx.beginPath(); ctx.arc(mx + 12, top - 49, 7, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.strokeStyle = '#e8637a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mx - 4, top - 30); ctx.lineTo(mx - 9, top - 62); ctx.stroke();
    } else {
      ctx.fillStyle = '#e8dcc4';
      roundRect(ctx, mx - 16, top - 40, 32, 38, 6);
      ctx.fill();
      ctx.strokeStyle = '#e8dcc4';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(mx + 17, top - 22, 8, -1.3, 1.3);
      ctx.stroke();
      ctx.fillStyle = fill > 0.05 ? '#5a3a24' : '#cdbfa5';
      ctx.beginPath();
      ctx.ellipse(mx, top - 38, 13, 3.2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(mx + 5, top - 40, 11, 38);
      ctx.fillStyle = '#7fb0c1';
      ctx.fillRect(mx - 16, top - 27, 32, 6);
      ctx.fillStyle = '#fff';
      ctx.font = '700 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', mx - 4, top - 10);
    }
    if (warm && fill > 0.05) this.steam = { x: mx, top };
  }

  drawSteam(ctx, env, mx, top) {
    const t = env.t;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.45 + i / 3) % 1, bx = mx - 7 + i * 7;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8;
      ctx.beginPath();
      ctx.moveTo(bx, top - 56 - ph * 10);
      ctx.bezierCurveTo(bx - 8, top - 68 - ph * 20, bx + 8, top - 80 - ph * 25, bx + Math.sin(t * 2 + i) * 5, top - 96 - ph * 30);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  }

  drawCuteClock(ctx, env, cx, base) {
    const cy = base - 26, d = env.date || new Date(), t = env.t;
    const st = (env.s.desk && env.s.desk.clock) || 'cat';
    const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
    const reg = () => this.regions.push({ id: 'dclock', x: cx - 38, y: cy - 40, w: 76, h: 68 });
    if (st === 'alarm') {
      // klasik çift zilli çalar saat
      const c = '#e07a5f';
      ctx.fillStyle = '#c9ccd0';
      ctx.fillRect(cx - 1.5, cy - 34, 3, 8);
      for (const ex of [-1, 1]) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx + ex * 17, cy - 22, 9, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#5c4a3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx + ex * 18, cy + 18); ctx.lineTo(cx + ex * 24, cy + 26); ctx.stroke();
      }
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, TAU); ctx.fill();
      const hA = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * TAU, mA = d.getMinutes() / 60 * TAU;
      ctx.strokeStyle = '#3a2a22'; ctx.lineCap = 'round';
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hA) * 9, cy - Math.cos(hA) * 9); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(mA) * 14, cy - Math.cos(mA) * 14); ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#3a2a22'; for (let i = 0; i < 12; i += 3) { const a = i / 12 * TAU; ctx.fillRect(cx + Math.sin(a) * 15 - 1, cy - Math.cos(a) * 15 - 1, 2, 2); }
      return reg();
    }
    if (st === 'flip') {
      // retro kart çevirmeli saat
      ctx.fillStyle = '#3a3330'; roundRect(ctx, cx - 36, cy - 20, 72, 44, 8); ctx.fill();
      ctx.fillStyle = '#5c524c'; ctx.fillRect(cx - 30, cy + 24, 8, 4); ctx.fillRect(cx + 22, cy + 24, 8, 4);
      for (const [px, txt] of [[cx - 16, hh], [cx + 16, mm]]) {
        ctx.fillStyle = '#1e1a18'; roundRect(ctx, px - 13, cy - 14, 26, 32, 4); ctx.fill();
        ctx.fillStyle = '#f4ead8'; ctx.font = '800 17px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillText(txt, px, cy + 8);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(px - 13, cy + 1, 26, 1.5);
      }
      return reg();
    }
    if (st === 'wood__removed') {
      // ahşap blok, turuncu LED
      const g = ctx.createLinearGradient(cx - 34, 0, cx + 34, 0);
      g.addColorStop(0, '#b88a5e'); g.addColorStop(0.5, '#d2a77a'); g.addColorStop(1, '#a87a4e');
      ctx.fillStyle = g; roundRect(ctx, cx - 36, cy - 14, 72, 36, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,30,0.25)'; ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(cx - 34, cy - 8 + k * 8); ctx.bezierCurveTo(cx - 10, cy - 12 + k * 8, cx + 10, cy - 2 + k * 8, cx + 34, cy - 6 + k * 8); ctx.stroke(); }
      ctx.fillStyle = '#ffb070'; ctx.shadowColor = '#ff9a4a'; ctx.shadowBlur = 6;
      ctx.font = '800 17px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${hh}${Math.floor(t) % 2 ? ':' : ' '}${mm}`, cx, cy + 9);
      ctx.shadowBlur = 0;
      return reg();
    }
    // sevimli hayvan saatleri: gövde rengi + kulak/şekil
    const A = { cat: ['#9fd8c8', '#1f3b3a'], bear: ['#c99a6b', '#3a2a22'], frog: ['#9ccf7a', '#24402a'], bunny: ['#f3d6dc', '#4a2f3a'], chick: ['#f6d66a', '#4a3a1a'] }[st] || ['#9fd8c8', '#1f3b3a'];
    const [body, dark] = A;
    ctx.fillStyle = body;
    if (st === 'cat') for (const ex of [-19, 19]) { ctx.beginPath(); ctx.moveTo(cx + ex - 9, cy - 18); ctx.lineTo(cx + ex + (ex < 0 ? -4 : 4), cy - 31); ctx.lineTo(cx + ex + 9, cy - 18); ctx.fill(); }
    if (st === 'bear') for (const ex of [-22, 22]) { ctx.beginPath(); ctx.arc(cx + ex, cy - 20, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8c29a'; ctx.beginPath(); ctx.arc(cx + ex, cy - 20, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = body; }
    if (st === 'frog') for (const ex of [-17, 17]) { ctx.beginPath(); ctx.arc(cx + ex, cy - 21, 10, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + ex, cy - 22, 6, 0, TAU); ctx.fill(); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(cx + ex + Math.sin(t) * 1.5, cy - 22, 3, 0, TAU); ctx.fill(); ctx.fillStyle = body; }
    if (st === 'bunny') for (const ex of [-12, 12]) { ctx.beginPath(); ctx.ellipse(cx + ex, cy - 36, 7, 18, ex * 0.012, 0, TAU); ctx.fill(); ctx.fillStyle = '#f2a0b4'; ctx.beginPath(); ctx.ellipse(cx + ex, cy - 35, 3.2, 12, ex * 0.012, 0, TAU); ctx.fill(); ctx.fillStyle = body; }
    if (st === 'chick') { ctx.beginPath(); ctx.moveTo(cx - 4, cy - 22); ctx.quadraticCurveTo(cx - 2, cy - 34, cx + 2, cy - 22); ctx.quadraticCurveTo(cx + 8, cy - 32, cx + 7, cy - 21); ctx.fill(); }
    roundRect(ctx, cx - 33, cy - 22, 66, 48, 15);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, cx - 28, cy - 19, 56, 8, 4);
    ctx.fill();
    ctx.fillStyle = dark;
    roundRect(ctx, cx - 25, cy - 13, 50, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#e8fff2';
    ctx.font = '800 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${hh}${Math.floor(t) % 2 ? ':' : ' '}${mm}`, cx, cy + 4);
    const blink = t % 4 > 3.85;
    ctx.fillStyle = dark;
    if (st !== 'frog') for (const ex of [-9, 9]) {
      if (blink) ctx.fillRect(cx + ex - 3, cy + 16, 6, 1.5);
      else { ctx.beginPath(); ctx.arc(cx + ex, cy + 16, 2.2, 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(255,140,150,0.6)';
    for (const ex of [-18, 18]) { ctx.beginPath(); ctx.ellipse(cx + ex, cy + 18, 4, 2.4, 0, 0, TAU); ctx.fill(); }
    if (st === 'chick') { ctx.fillStyle = '#f08a24'; ctx.beginPath(); ctx.moveTo(cx - 4, cy + 17); ctx.lineTo(cx + 4, cy + 17); ctx.lineTo(cx, cy + 22); ctx.fill(); }
    else if (st === 'bear') { ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(cx, cy + 18, 3, 2, 0, 0, TAU); ctx.fill(); }
    else {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy + (st === 'frog' ? 15 : 17), st === 'frog' ? 7 : 2.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    reg();
  }

  // Sevimli masa takvimi: halka cilt, mevsim çizimi, büyük gün numarası
  drawDeskCalendar(ctx, env, cx, top) {
    const d = env.date || new Date(), notes = env.s.notes || {}, moods = env.s.moods || {};
    const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const w = 70, h = 80, x = cx - w / 2, y = top - h - 4;
    const mo = d.getMonth(), season = mo === 11 || mo < 2 ? 0 : mo < 5 ? 1 : mo < 8 ? 2 : 3;
    const pal = [['#9cc7e6', '#ffffff'], ['#f4b6c2', '#fff7fa'], ['#f6c65b', '#fffaf0'], ['#e39a5f', '#fff6ee']][season];
    // ayak
    ctx.fillStyle = '#b08d5b';
    ctx.beginPath();
    ctx.moveTo(x - 4, top);
    ctx.lineTo(x + w + 4, top);
    ctx.lineTo(x + w - 4, top - 10);
    ctx.lineTo(x + 4, top - 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + 4, y + 5, w, h);
    ctx.fillStyle = pal[1];
    roundRect(ctx, x, y, w, h, 7);
    ctx.fill();
    ctx.fillStyle = pal[0];
    roundRect(ctx, x, y, w, 24, 7);
    ctx.fill();
    ctx.fillRect(x, y + 14, w, 10);
    // halkalar
    ctx.fillStyle = '#6b6f75';
    for (let i = 0; i < 5; i++) roundRect(ctx, x + 9 + i * 12, y - 5, 3.5, 10, 1.5), ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 11px Nunito, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(months[mo], cx, y + 17);
    ctx.fillStyle = '#4a4036';
    ctx.font = '900 30px Nunito, Segoe UI, sans-serif';
    ctx.fillText(String(d.getDate()), cx, y + 54);
    ctx.fillStyle = '#a08a6a';
    ctx.font = '700 9px Nunito, Segoe UI, sans-serif';
    ctx.fillText(days[d.getDay()], cx, y + 69);
    // mevsim çizimi (köşede)
    const sx = x + w - 11, sy = y + 33;
    if (season === 0) {
      ctx.fillStyle = '#dfe9f2';
      ctx.beginPath(); ctx.arc(sx, sy + 4, 6, 0, TAU); ctx.arc(sx, sy - 4, 4.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e07a5f'; ctx.fillRect(sx - 4, sy - 1, 8, 2);
    } else if (season === 1) {
      ctx.fillStyle = '#f4b6c2';
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 4, sy + Math.sin(a) * 4, 3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#f6c65b'; ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, TAU); ctx.fill();
    } else if (season === 2) {
      ctx.fillStyle = '#f6c65b'; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#f6c65b'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 7, sy + Math.sin(a) * 7); ctx.lineTo(sx + Math.cos(a) * 10, sy + Math.sin(a) * 10); ctx.stroke(); }
    } else {
      ctx.fillStyle = '#e39a5f';
      ctx.beginPath(); ctx.ellipse(sx, sy, 7, 4, -0.6, 0, TAU); ctx.fill();
    }
    const key = `${d.getFullYear()}-${mo + 1}-${d.getDate()}`;
    if (moods[key]) { ctx.font = '12px sans-serif'; ctx.fillText(moods[key], x + 12, y + 38); }
    if (notes[key]) {
      ctx.fillStyle = '#e07a5f';
      ctx.beginPath(); ctx.arc(x + 10, y + h - 10, 3, 0, TAU); ctx.fill();
    }
    this.regions.push({ id: 'calendar', x: x - 6, y: y - 8, w: w + 12, h: h + 14 });
  }

  drawLaptopScreen(ctx, env, x, y, w, h) {
    const f = env.focus;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (f && (f.running || f.left < f.total)) {
      const brk = f.phase !== 'work';
      g.addColorStop(0, brk ? '#2f6f6a' : '#3a2f4d');
      g.addColorStop(1, brk ? '#1d4a47' : '#211a33');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      const cx = x + w / 2, cy = y + h / 2 - 4, R = h * 0.33;
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = brk ? '#8ff0dc' : '#ffb38a';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, 1 - f.left / f.total));
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#fff';
      ctx.font = '800 20px Nunito, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      const sec = Math.ceil(f.left);
      ctx.fillText(`${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`, cx, cy + 7);
      ctx.font = '700 9px Nunito, Segoe UI, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '800 11px Nunito, Segoe UI, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(f.running ? (brk ? 'mola' : 'odak') : 'durdu', cx, y + h - 7);
    } else {
      // masaüstü: pastel gün doğumu ve günün notu
      g.addColorStop(0, '#f7c9b6');
      g.addColorStop(0.5, '#f3dcc0');
      g.addColorStop(1, '#bfe0dc');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(x + w * 0.82, y + h * 0.24, 14, 0, TAU);
      ctx.fill();
      // not kâğıdı
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2 + 2);
      ctx.rotate(-0.025);
      ctx.fillStyle = 'rgba(255,253,244,0.92)';
      roundRect(ctx, -w * 0.4, -h * 0.3, w * 0.8, h * 0.56, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(224,122,95,0.5)';
      ctx.fillRect(-14, -h * 0.3 - 4, 28, 9);
      ctx.fillStyle = '#5a4a3a';
      ctx.font = '700 12px "Segoe Print", "Comic Sans MS", "Chalkboard SE", "Bradley Hand", cursive';
      ctx.textAlign = 'center';
      const words = quoteOfDay(env.date || new Date()).split(' '), lines = [];
      let line = '';
      for (const wd of words) {
        const test = line ? line + ' ' + wd : wd;
        if (ctx.measureText(test).width > w * 0.72 && line) { lines.push(line); line = wd; } else line = test;
      }
      lines.push(line);
      const lh = 15, y0 = -((lines.length - 1) * lh) / 2 + 2;
      lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh));
      ctx.fillStyle = '#e07a5f';
      ctx.font = '700 11px sans-serif';
      ctx.fillText('♥', w * 0.33, h * 0.2);
      ctx.restore();
      ctx.fillStyle = 'rgba(58,47,77,0.75)';
      roundRect(ctx, x + w / 2 - 24, y + h - 16, 48, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '800 8px Nunito, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Odak ▶', x + w / 2, y + h - 7);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.4, y);
    ctx.lineTo(x, y + h * 0.7);
    ctx.fill();
  }

  sideX() { return LAYOUT.FRAMES_X; }

  // Fotoğraf duvarı: akvaryumun sağında
  drawFrames(ctx, env) {
    const x = this.sideX(env), y = 300;
    const frame = (fx, fy, fw, fh, paint) => {
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.fillRect(fx + 4, fy + 5, fw, fh);
      ctx.fillStyle = '#efe7d8';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = '#6b4a30';
      ctx.lineWidth = 3;
      ctx.strokeRect(fx + 1.5, fy + 1.5, fw - 3, fh - 3);
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx + 8, fy + 8, fw - 16, fh - 16);
      ctx.clip();
      paint(fx + 8, fy + 8, fw - 16, fh - 16);
      ctx.restore();
    };
    // ip ve mandallar
    ctx.strokeStyle = 'rgba(120,95,70,0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 14);
    ctx.quadraticCurveTo(x + 75, y - 2, x + 156, y - 14);
    ctx.stroke();
    // deniz fotoğrafı
    frame(x, y, 70, 88, (px, py, pw, ph) => {
      const g = ctx.createLinearGradient(0, py, 0, py + ph);
      g.addColorStop(0, '#f6c79a');
      g.addColorStop(0.5, '#e99a7f');
      g.addColorStop(0.52, '#5f8fa8');
      g.addColorStop(1, '#2f5f78');
      ctx.fillStyle = g;
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#fff1c9';
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + ph * 0.5, 9, Math.PI, TAU);
      ctx.fill();
      ctx.fillStyle = '#2b3540';
      ctx.beginPath();
      ctx.moveTo(px + 10, py + ph * 0.62);
      ctx.lineTo(px + 22, py + ph * 0.62);
      ctx.lineTo(px + 16, py + ph * 0.48);
      ctx.fill();
    });
    // kedi silüeti
    frame(x + 80, y, 66, 50, (px, py, pw, ph) => {
      ctx.fillStyle = '#d9e4dc';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#7a8f86';
      ctx.beginPath();
      ctx.ellipse(px + pw / 2, py + ph - 6, 14, 10, 0, 0, TAU);
      ctx.arc(px + pw / 2 + 10, py + ph - 18, 7, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + pw / 2 + 5, py + ph - 22);
      ctx.lineTo(px + pw / 2 + 7, py + ph - 30);
      ctx.lineTo(px + pw / 2 + 11, py + ph - 24);
      ctx.moveTo(px + pw / 2 + 12, py + ph - 23);
      ctx.lineTo(px + pw / 2 + 16, py + ph - 30);
      ctx.lineTo(px + pw / 2 + 17, py + ph - 20);
      ctx.fill();
    });
    // dağ
    frame(x + 80, y + 58, 66, 46, (px, py, pw, ph) => {
      ctx.fillStyle = '#cfe3ee';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#6f8f86';
      ctx.beginPath();
      ctx.moveTo(px - 4, py + ph);
      ctx.lineTo(px + 18, py + 8);
      ctx.lineTo(px + 32, py + 22);
      ctx.lineTo(px + 42, py + 12);
      ctx.lineTo(px + pw + 4, py + ph);
      ctx.fill();
    });
    // el yazısı not
    frame(x + 14, y + 98, 120, 50, (px, py, pw, ph) => {
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#7a5236';
      ctx.font = 'italic 700 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('evim, denizim', px + pw / 2, py + ph / 2 + 6, pw - 14);
    });
    this.regions.push({ id: 'frames', x: x - 4, y: y - 16, w: 160, h: 170 });
  }

  // Duvar rafı: kupalar, sukulent, mum kavanozu
  drawWallShelf(ctx, env) {
    const x = this.sideX(env), y = 236, w = 156;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + 6, y + 12, w, 8);
    ctx.fillStyle = '#a8784c';
    ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = '#3a3a3e';
    ctx.fillRect(x + 18, y + 12, 5, 16);
    ctx.fillRect(x + w - 24, y + 12, 5, 16);
    // kupalar
    for (const [mx, c] of [[x + 10, '#e8dcc4'], [x + 38, '#8fb3c9']]) {
      ctx.fillStyle = c;
      roundRect(ctx, mx, y - 30, 24, 30, 4);
      ctx.fill();
      ctx.strokeStyle = c;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mx + 26, y - 16, 7, -1.2, 1.2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(mx + 16, y - 30, 8, 30);
    }
    // buhar (sabah)
    if (env.hour >= 7 && env.hour <= 10) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        const bx = x + 20 + i * 6;
        ctx.moveTo(bx, y - 34);
        ctx.bezierCurveTo(bx - 6, y - 44, bx + 6, y - 52, bx + Math.sin(env.t + i) * 3, y - 62);
        ctx.stroke();
      }
    }
    // sarkan sukulent saksısı
    const px = x + 96;
    ctx.fillStyle = '#c9775a';
    ctx.beginPath();
    ctx.moveTo(px - 16, y);
    ctx.lineTo(px + 16, y);
    ctx.lineTo(px + 19, y - 26);
    ctx.lineTo(px - 19, y - 26);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(px - 19, y - 26, 38, 4);
    const sw = Math.sin(env.t * 0.6) * 2;
    for (const [dx, len] of [[-12, 70], [2, 96], [12, 58]]) {
      for (let i = 0; i < len; i += 7) {
        ctx.fillStyle = i % 14 ? '#8fbf7a' : '#7aae66';
        ctx.beginPath();
        ctx.arc(px + dx + Math.sin(i * 0.08) * 4 + sw * (i / len), y - 20 + i, 4.2, 0, TAU);
        ctx.fill();
      }
    }
    // mum kavanozu
    const cx = x + 136, lit = env.night > 0.3;
    ctx.fillStyle = 'rgba(230,240,240,0.5)';
    roundRect(ctx, cx - 12, y - 30, 24, 30, 5);
    ctx.fill();
    ctx.fillStyle = '#f2e6cf';
    ctx.fillRect(cx - 9, y - 16, 18, 14);
    if (lit) {
      const f = 1 + Math.sin(env.t * 9) * 0.12;
      ctx.fillStyle = '#ffcf6a';
      ctx.beginPath();
      ctx.ellipse(cx, y - 21, 2.6, 5 * f, 0, 0, TAU);
      ctx.fill();
      const gl = ctx.createRadialGradient(cx, y - 20, 1, cx, y - 20, 50);
      gl.addColorStop(0, 'rgba(255,200,110,0.28)');
      gl.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(cx - 50, y - 70, 100, 100);
    }
    this.regions.push({ id: 'wallshelf', x: x - 4, y: y - 70, w: w + 8, h: 90 });
  }

  // Örgü puf, üstünde katlanmış battaniye, önünde terlikler
  drawPouf(ctx, env) {
    const can = env.s.equip.on.filter === 'canister' && !['cab_open', 'cab_metal'].includes(env.s.room.style.cabinet);
    const x = LAYOUT.ARM_X + 210, y = F + 56, rx = 56, h = 58;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, rx + 8, 14, 0, 0, TAU);
    ctx.fill();
    const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
    g.addColorStop(0, '#cfc3ae');
    g.addColorStop(0.5, '#ece3d2');
    g.addColorStop(1, '#bfb29a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, 14, 0, 0, Math.PI);
    ctx.lineTo(x - rx, y - h);
    ctx.ellipse(x, y - h, rx, 14, 0, Math.PI, 0, true);
    ctx.fill();
    // örgü desen
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(120,100,70,0.22)';
    ctx.lineWidth = 2;
    for (let i = -5; i <= 5; i++) {
      const bx = x + i * 12;
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        ctx.moveTo(bx - 4, y - h + 6 + k * 12);
        ctx.lineTo(bx, y - h + 12 + k * 12);
        ctx.lineTo(bx + 4, y - h + 6 + k * 12);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle = '#f4ecdd';
    ctx.beginPath();
    ctx.ellipse(x, y - h, rx, 14, 0, 0, TAU);
    ctx.fill();
    // katlı battaniye
    ctx.fillStyle = '#c96f5a';
    roundRect(ctx, x - 44, y - h - 22, 88, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#b55e4b';
    ctx.fillRect(x - 44, y - h - 12, 88, 3);
    ctx.fillStyle = '#c96f5a';
    ctx.beginPath();
    ctx.moveTo(x + 30, y - h - 4);
    ctx.quadraticCurveTo(x + rx + 6, y - h + 10, x + rx - 2, y - h + 46);
    ctx.lineTo(x + rx - 22, y - h + 40);
    ctx.quadraticCurveTo(x + rx - 16, y - h + 10, x + 14, y - h - 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let k = 0; k < 4; k++) ctx.fillRect(x + rx - 20 + k * 5, y - h + 44, 2, 7);
    // terlikler
    for (const [sx, a] of [[x - 34, -0.25], [x - 6, -0.05]]) {
      ctx.save();
      ctx.translate(sx, y + 34);
      ctx.rotate(Math.PI / 2 - 0.2);
      ctx.rotate(a);
      ctx.fillStyle = '#8d9fb0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 26, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#dfe6ec';
      ctx.beginPath();
      ctx.ellipse(0, -10, 11, 13, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    this.regions.push({ id: 'pouf', x: x - rx - 10, y: y - h - 30, w: rx * 2 + 20, h: h + 70 });
  }

  drawPothos(ctx, env, x, baseY) {
    ctx.fillStyle = '#e9e4da';
    ctx.beginPath();
    ctx.moveTo(x - 26, baseY);
    ctx.lineTo(x + 26, baseY);
    ctx.lineTo(x + 30, baseY - 44);
    ctx.lineTo(x - 30, baseY - 44);
    ctx.fill();
    const sw = Math.sin(env.t * 0.6) * 4;
    ctx.strokeStyle = '#4b7a45';
    ctx.lineWidth = 2.5;
    const vines = [[-20, 150], [0, 210], [18, 120]];
    for (const [dx, len] of vines) {
      ctx.beginPath();
      ctx.moveTo(x + dx, baseY - 40);
      ctx.quadraticCurveTo(x + dx - 30 + sw, baseY + len * 0.4, x + dx - 10 + sw * 2, baseY + len);
      ctx.stroke();
      for (let i = 1; i < 7; i++) {
        const f = i / 7;
        const lx = x + dx + lerp(0, -10 + sw * 2, f) - 30 * Math.sin(f * Math.PI) * 0.8;
        const ly = baseY - 40 + (len + 40) * f;
        ctx.fillStyle = i % 2 ? '#5f9a52' : '#7fb565';
        ctx.beginPath();
        ctx.ellipse(lx + (i % 2 ? 8 : -8), ly, 9, 6, i % 2 ? 0.6 : -0.6, 0, TAU);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#5f9a52';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(x - 24 + i * 8, baseY - 50 - (i % 2) * 8, 10, 7, i, 0, TAU);
      ctx.fill();
    }
  }

  drawRadio(ctx, env, x, baseY) {
    const w = 150, h = 82, y = baseY - h;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 4, baseY - 4, w, 6);
    // gövde
    const g = ctx.createLinearGradient(0, y, 0, baseY);
    g.addColorStop(0, '#e8d9bc');
    g.addColorStop(1, '#c9b38c');
    ctx.fillStyle = '#7a4f30';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.fillStyle = g;
    roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 8);
    ctx.fill();
    // hoparlör
    ctx.fillStyle = '#8b6f4e';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      ctx.beginPath();
      ctx.arc(x + 20 + i * 9, y + 20 + j * 10, 2.4, 0, TAU);
      ctx.fill();
    }
    // kadran
    const on = env.radioOn;
    ctx.fillStyle = on ? '#ffe3a0' : '#d9cba8';
    roundRect(ctx, x + 82, y + 16, 54, 26, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,50,20,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 87 + i * 5.5, y + 22);
      ctx.lineTo(x + 87 + i * 5.5, y + (i % 2 ? 27 : 30));
      ctx.stroke();
    }
    const nx = x + 90 + (env.radioCh / 3) * 38;
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nx, y + 18);
    ctx.lineTo(nx, y + 40);
    ctx.stroke();
    // düğmeler
    for (const [kx, ang] of [[x + 96, env.radioVol * 4], [x + 124, env.radioCh]]) {
      ctx.fillStyle = '#5a3c25';
      ctx.beginPath();
      ctx.arc(kx, y + 58, 9, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#e8d9bc';
      ctx.beginPath();
      ctx.moveTo(kx, y + 58);
      ctx.lineTo(kx + Math.cos(ang - 2) * 7, y + 58 + Math.sin(ang - 2) * 7);
      ctx.stroke();
    }
    // ışık
    ctx.fillStyle = on ? '#7dff9a' : '#556';
    ctx.beginPath();
    ctx.arc(x + 136, y + 58, 3, 0, TAU);
    ctx.fill();
    // anten
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w - 20, y);
    ctx.lineTo(x + w + 20, y - 60);
    ctx.stroke();
    this.radioPos = { x, y, w, h };
    this.regions.push({ id: 'radio', x: x - 6, y: y - 20, w: w + 12, h: h + 24 });
  }

  drawBooks(ctx, env, ids, x, baseY) {
    let bx = x;
    for (const i of ids) {
      const b = BOOKS[i];
      if (!b) continue;
      const bw = b.w, bh = b.h;
      if (env.shelfView) {
        const p = 0.5 + Math.sin(env.t * 2.4 + i) * 0.5;
        ctx.fillStyle = `rgba(255,236,180,${0.18 + p * 0.22})`;
        roundRect(ctx, bx - 4, baseY - bh - 4, bw + 8, bh + 4, 5);
        ctx.fill();
      }
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, css(mix(b.color, '#000', 0.2)));
      g.addColorStop(0.4, b.color);
      g.addColorStop(1, css(mix(b.color, '#000', 0.25)));
      ctx.fillStyle = g;
      ctx.fillRect(bx, baseY - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,225,150,0.8)';
      ctx.fillRect(bx + 2, baseY - bh + 10, bw - 4, 2);
      ctx.fillRect(bx + 2, baseY - 14, bw - 4, 2);
      // başlık (dikey)
      ctx.save();
      ctx.translate(bx + bw / 2 + 4, baseY - bh / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(255,245,225,0.9)';
      ctx.font = '700 11px Nunito, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.short, 0, 0, bh - 30);
      ctx.restore();
      if (b.isNew && b.isNew(env.s)) {
        ctx.fillStyle = '#8ff0dc';
        ctx.beginPath();
        ctx.arc(bx + bw / 2, baseY - bh - 10 + Math.sin(env.t * 3) * 2, 4, 0, TAU);
        ctx.fill();
      }
      this.regions.push({ id: 'book:' + i, x: bx - 2, y: baseY - bh - 16, w: bw + 4, h: bh + 16 });
      bx += bw + 3;
    }
  }

  drawRug(ctx, env) {
    const st = env.s.room.style.rug;
    if (st === 'rug_none') return;
    const cx = ROOM.CX, y0 = F + 26, y1 = F + 150;
    if (st === 'rug_round') {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.beginPath();
      ctx.ellipse(cx, (y0 + y1) / 2 + 6, 500, 62, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ece4d4';
      ctx.beginPath();
      ctx.ellipse(cx, (y0 + y1) / 2, 500, 62, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#cdbfa6';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(cx, (y0 + y1) / 2, 470, 50, 0, 0, TAU);
      ctx.stroke();
    } else {
      const xa = cx - 470, xb = cx + 470;
      ctx.fillStyle = '#9c2f2a';
      ctx.beginPath();
      ctx.moveTo(xa + 40, y0);
      ctx.lineTo(xb - 40, y0);
      ctx.lineTo(xb, y1);
      ctx.lineTo(xa, y1);
      ctx.fill();
      const bands = ['#e9d8b0', '#2f4a73', '#e9d8b0'];
      bands.forEach((c, i) => {
        const yy = lerp(y0, y1, 0.18 + i * 0.3);
        ctx.fillStyle = c;
        ctx.fillRect(lerp(xa + 40, xa, (yy - y0) / (y1 - y0)) + 20, yy, (xb - xa) - 40, 8);
      });
      ctx.fillStyle = '#e9b44c';
      for (let i = 0; i < 9; i++) {
        const dx = lerp(xa + 120, xb - 120, i / 8), dy = (y0 + y1) / 2;
        ctx.beginPath();
        ctx.moveTo(dx, dy - 22);
        ctx.lineTo(dx + 26, dy);
        ctx.lineTo(dx, dy + 22);
        ctx.lineTo(dx - 26, dy);
        ctx.fill();
      }
      ctx.strokeStyle = '#e9d8b0';
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        const fx = lerp(xa, xb, i / 39);
        ctx.beginPath();
        ctx.moveTo(fx, y1);
        ctx.lineTo(fx, y1 + 10);
        ctx.stroke();
      }
    }
  }

  drawArmchair(ctx, env) {
    const x = LAYOUT.ARM_X, w = 330;
    const c = '#3f7f7a', c2 = '#2f625e';
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, F + 4, w * 0.55, 16, 0, 0, TAU);
    ctx.fill();
    // ayaklar
    ctx.fillStyle = '#6a4a30';
    ctx.fillRect(x + 30, F - 40, 12, 40);
    ctx.fillRect(x + w - 42, F - 40, 12, 40);
    // sırt
    ctx.fillStyle = c2;
    roundRect(ctx, x + 30, F - 290, w - 60, 200, 40);
    ctx.fill();
    ctx.fillStyle = c;
    roundRect(ctx, x + 44, F - 276, w - 88, 180, 34);
    ctx.fill();
    // oturak
    ctx.fillStyle = c;
    roundRect(ctx, x + 20, F - 140, w - 40, 100, 26);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, x + 30, F - 136, w - 60, 20, 10);
    ctx.fill();
    // kolçaklar
    ctx.fillStyle = c2;
    roundRect(ctx, x - 6, F - 190, 60, 150, 26);
    ctx.fill();
    roundRect(ctx, x + w - 54, F - 190, 60, 150, 26);
    ctx.fill();
    // yastık
    ctx.fillStyle = '#e6c27a';
    roundRect(ctx, x + 200, F - 220, 80, 70, 20);
    ctx.fill();
    this.regions.push({ id: 'armchair', x, y: F - 290, w, h: 290 });
  }

  // Ayaklı abajur: ahşap üç ayak, keten silindir başlık
  drawLamp(ctx, env) {
    const x = LAYOUT.LAMP_X, on = env.s.room.lampOn, hy = 372;
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.beginPath();
    ctx.ellipse(x, F + 2, 62, 10, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#8c6440';
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, hy + 60);
    ctx.lineTo(x - 52, F);
    ctx.moveTo(x, hy + 60);
    ctx.lineTo(x + 52, F);
    ctx.stroke();
    ctx.strokeStyle = '#6f4e32';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, hy + 60);
    ctx.lineTo(x + 8, F - 6);
    ctx.stroke();
    ctx.strokeStyle = '#b08d5b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, hy + 62);
    ctx.lineTo(x, hy + 30);
    ctx.stroke();
    ctx.lineCap = 'butt';
    const sg = ctx.createLinearGradient(x - 62, 0, x + 62, 0);
    sg.addColorStop(0, on ? '#f6dcae' : '#e3d6bd');
    sg.addColorStop(0.5, on ? '#fff3d6' : '#f0e6d2');
    sg.addColorStop(1, on ? '#f0cf98' : '#d8cab0');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(x - 50, hy - 76);
    ctx.lineTo(x + 50, hy - 76);
    ctx.lineTo(x + 62, hy + 30);
    ctx.lineTo(x - 62, hy + 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(120,90,50,0.12)';
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 48 + i * 19, hy - 72, 1.5, 98);
    ctx.fillStyle = on ? 'rgba(255,220,150,0.9)' : 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(x, hy + 30, 62, 7, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,80,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 50, hy - 76);
    ctx.lineTo(x + 50, hy - 76);
    ctx.stroke();
    ctx.strokeStyle = '#b08d5b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 30, hy + 30);
    ctx.lineTo(x + 30, hy + 62);
    ctx.stroke();
    ctx.fillStyle = '#c9a25a';
    ctx.beginPath();
    ctx.arc(x + 30, hy + 64, 3, 0, TAU);
    ctx.fill();
    this.lampPos = { x, y: hy + 10 };
    this.regions.push({ id: 'lamp', x: x - 66, y: hy - 80, w: 132, h: F - hy + 80 });
  }

  drawMonstera(ctx, env) {
    const x = LAYOUT.MONSTERA_X;
    const sw = (i) => Math.sin(env.t * 0.5 + i) * 0.03;
    const leaves = [[-1.9, 230, 70], [-1.5, 300, 80], [-1.2, 250, 76], [-2.3, 210, 66], [-0.9, 190, 62], [-1.7, 170, 60], [-2.7, 160, 54]];
    leaves.forEach(([a, len, sz], i) => {
      const aa = a + sw(i);
      const ex = x + Math.cos(aa) * len, ey = F - 70 + Math.sin(aa) * len;
      ctx.strokeStyle = '#3f6e3a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, F - 70);
      ctx.quadraticCurveTo(x + Math.cos(aa) * len * 0.5, F - 70 + Math.sin(aa) * len * 0.7, ex, ey);
      ctx.stroke();
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(aa + Math.PI / 2);
      ctx.fillStyle = i % 2 ? '#3f7c43' : '#4e8f4f';
      ctx.beginPath();
      ctx.ellipse(0, -sz * 0.3, sz * 0.75, sz, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = css('#2f5c33');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, sz * 0.6);
      ctx.lineTo(0, -sz * 1.2);
      ctx.stroke();
      // yarıklar
      ctx.strokeStyle = css(mix(this.style(env.s, 'wall').color, '#000', 0.05));
      ctx.lineWidth = 4;
      for (let k = 0; k < 3; k++) {
        const yy = -sz * 0.7 + k * sz * 0.45;
        ctx.beginPath();
        ctx.moveTo(sz * 0.75, yy);
        ctx.lineTo(sz * 0.3, yy + 8);
        ctx.moveTo(-sz * 0.75, yy);
        ctx.lineTo(-sz * 0.3, yy + 8);
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.fillStyle = '#c9744b';
    ctx.beginPath();
    ctx.moveTo(x - 50, F - 90);
    ctx.lineTo(x + 50, F - 90);
    ctx.lineTo(x + 40, F);
    ctx.lineTo(x - 40, F);
    ctx.fill();
    ctx.fillStyle = '#b5633d';
    ctx.fillRect(x - 54, F - 96, 108, 14);
    this.regions.push({ id: 'plant', x: x - 120, y: F - 380, w: 240, h: 380 });
  }

  drawFairy(ctx, env, glow) {
    const swags = 5, w = ROOM.W / swags;
    for (let s = 0; s < swags; s++) {
      const x0 = s * w;
      if (!glow) {
        ctx.strokeStyle = 'rgba(60,60,60,0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, 30);
        ctx.quadraticCurveTo(x0 + w / 2, 110, x0 + w, 30);
        ctx.stroke();
      }
      for (let i = 1; i < 10; i++) {
        const f = i / 10;
        const bx = x0 + w * f, by = 30 + 160 * f * (1 - f);
        const tw = 0.6 + 0.4 * Math.sin(env.t * 2 + s * 3 + i * 1.7);
        if (glow) {
          const r = 34;
          const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
          g.addColorStop(0, `rgba(255,214,140,${0.45 * tw * env.night + 0.05})`);
          g.addColorStop(1, 'rgba(255,214,140,0)');
          ctx.fillStyle = g;
          ctx.fillRect(bx - r, by - r, r * 2, r * 2);
        } else {
          ctx.fillStyle = env.night > 0.3 ? `rgba(255,236,190,${0.7 + 0.3 * tw})` : '#f4e9d0';
          ctx.beginPath();
          ctx.arc(bx, by + 4, 5, 0, TAU);
          ctx.fill();
        }
      }
    }
  }

  // Kedi: halıdaki minderinde uyur; odak turu bitince uyanıp gerinir, sonra pencereyi izler.
  drawCat(ctx, env, tank) {
    const x = LAYOUT.CAT_X, y = F + 58, t = env.t, c = this.cat, n = env.night;
    const D = env.s.design || {}, coat = CAT_COATS[D.catCoat] || CAT_COATS.tabby;
    const fur = css(mix(coat[1], '#141820', n * 0.25)), dark = css(mix(coat[2], '#141820', n * 0.25)), cream = css(mix(coat[3], '#141820', n * 0.2));
    const collar = (hx, hy, r0, rot = 0) => {
      if (D.collar == null) return;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(rot);
      ctx.strokeStyle = COLLARS[D.collar % COLLARS.length]; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, r0 * 0.78, r0 * 0.62, r0 * 0.22, 0, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.arc(0, r0 * 1.02, 3.6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(120,80,0,0.6)'; ctx.fillRect(-0.6, r0 * 1.02, 1.2, 2.4);
      ctx.restore();
    };
    ctx.save();
    ctx.translate(x, y);
    // minder
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(4, 6, 86, 14, 0, 0, TAU); ctx.fill();
    const bg = ctx.createLinearGradient(0, -24, 0, 8);
    bg.addColorStop(0, css(mix('#c98f9a', '#141820', n * 0.3))); bg.addColorStop(1, css(mix('#9c6470', '#141820', n * 0.3)));
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, -6, 80, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = css(mix('#efd3d6', '#141820', n * 0.3));
    ctx.beginPath(); ctx.ellipse(0, -10, 62, 13, 0, 0, TAU); ctx.fill();
    ctx.translate(0, -12);
    this.catBlink -= env.dt || 1 / 30;
    if (this.catBlink < -3 - Math.random() * 3) this.catBlink = 0.15;
    const eyesOpen = (cx, cy, lookX = 1.5, lookY = -1) => {
      if (this.catBlink > 0) { ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 4, cy); ctx.lineTo(cx + 4, cy); ctx.stroke(); return; }
      ctx.fillStyle = '#a7d46e'; ctx.beginPath(); ctx.ellipse(cx, cy, 4.6, 5.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.ellipse(cx + lookX, cy + lookY, 1.8, 4.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + lookX - 1, cy + lookY - 2, 1.1, 0, TAU); ctx.fill();
    };
    const ears = (hx, hy, r, tilt = 0) => {
      for (const s of [-1, 1]) {
        ctx.fillStyle = fur;
        ctx.beginPath(); ctx.moveTo(hx + s * r * 0.85, hy - r * 0.35); ctx.lineTo(hx + s * r * 0.55 + tilt, hy - r * 1.45); ctx.lineTo(hx + s * r * 0.1, hy - r * 0.8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f2b2a4';
        ctx.beginPath(); ctx.moveTo(hx + s * r * 0.7, hy - r * 0.5); ctx.lineTo(hx + s * r * 0.55 + tilt, hy - r * 1.2); ctx.lineTo(hx + s * r * 0.28, hy - r * 0.8); ctx.closePath(); ctx.fill();
      }
    };
    const face = (hx, hy, r) => {
      ctx.fillStyle = '#e98a8a'; ctx.beginPath(); ctx.moveTo(hx - 3, hy + r * 0.22); ctx.lineTo(hx + 3, hy + r * 0.22); ctx.lineTo(hx, hy + r * 0.36); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
      for (const s of [-1, 1]) for (const d of [-3, 1.5]) { ctx.beginPath(); ctx.moveTo(hx + s * 8, hy + r * 0.32 + d * 0.4); ctx.lineTo(hx + s * 26, hy + r * 0.26 + d); ctx.stroke(); }
    };
    if (c.mode === 'sleep') {
      const br = 1 + Math.sin(t * 1.4) * 0.035;
      // kuyruk öne dolanır
      ctx.strokeStyle = fur; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-40, -8); ctx.quadraticCurveTo(-46, 14, 0, 10); ctx.quadraticCurveTo(26, 8, 34 + Math.sin(t * 0.6) * 2, 2); ctx.stroke();
      ctx.strokeStyle = dark; ctx.lineWidth = 11; ctx.setLineDash([6, 9]);
      ctx.beginPath(); ctx.moveTo(-40, -8); ctx.quadraticCurveTo(-46, 14, 0, 10); ctx.stroke(); ctx.setLineDash([]);
      // gövde (yumak)
      ctx.fillStyle = fur;
      ctx.beginPath(); ctx.ellipse(-6, -22 * br, 46, 26 * br, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = dark;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-36 + i * 15, -36 * br, 4, 12, 0.35, 0, TAU); ctx.fill(); }
      // kafa patilerin üstünde
      const hx = 30, hy = -22;
      ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(36, -6, 16, 7, 0, 0, TAU); ctx.fill();
      ears(hx, hy, 19, -2);
      ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(hx, hy, 21, 18, 0.1, 0, TAU); ctx.fill();
      ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(hx + 2, hy + 7, 11, 7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(hx, hy - 14, 3, 5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * 8, hy - 1, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
      face(hx, hy, 18);
      collar(hx, hy, 18, -0.5);
      // Zzz
      ctx.fillStyle = `rgba(255,255,255,${0.55 - n * 0.1})`; ctx.font = '700 15px sans-serif'; ctx.textAlign = 'left';
      for (let i = 0; i < 3; i++) { const k = ((t * 0.35 + i / 3) % 1); ctx.globalAlpha = Math.sin(k * Math.PI); ctx.font = `700 ${11 + k * 9}px sans-serif`; ctx.fillText('z', hx + 18 + k * 24, hy - 26 - k * 42); }
      ctx.globalAlpha = 1;
      this.catPos = { x: x + hx, y: y - 12 + hy - 20 };
    } else if (c.mode === 'stretch') {
      const k = Math.sin(Math.min(1, c.t / 2.6) * Math.PI);
      // arka yüksekte, ön patiler ileri uzanır
      ctx.strokeStyle = fur; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-40, -42 - k * 10); ctx.quadraticCurveTo(-64, -90 - k * 20, -46, -110 - k * 16); ctx.stroke();
      ctx.fillStyle = fur;
      ctx.fillRect(-38, -40 - k * 8, 10, 40 + k * 8); ctx.fillRect(-22, -40 - k * 8, 10, 40 + k * 8);
      ctx.save(); ctx.rotate(0.12 + k * 0.18);
      ctx.beginPath(); ctx.ellipse(-4, -42, 44, 20, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = dark; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-24 + i * 16, -56, 4, 10, 0.3, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = cream;
      ctx.beginPath(); ctx.ellipse(46 + k * 16, -4, 13, 6, 0, 0, TAU); ctx.ellipse(62 + k * 18, -2, 13, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = fur; ctx.fillRect(28, -16, 30 + k * 16, 10);
      const hx = 40 + k * 4, hy = -30 + k * 6;
      ears(hx, hy, 19);
      ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(hx, hy, 21, 19, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(hx + 2, hy + 8, 11, 7, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + s * 8 - 4, hy - 2); ctx.lineTo(hx + s * 8 + 4, hy - 1); ctx.stroke(); }
      // esneme
      ctx.fillStyle = '#9a3e46'; ctx.beginPath(); ctx.ellipse(hx + 1, hy + 10, 4, 5 * k + 1, 0, 0, TAU); ctx.fill();
      this.catPos = { x: x + hx, y: y - 12 + hy - 20 };
    } else {
      // oturur, kuyruk sallanır, pencereye bakar
      const sw = Math.sin(t * 1.7) * 0.5;
      ctx.strokeStyle = fur; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26, -8); ctx.bezierCurveTo(-62, -4, -70 + sw * 14, -30, -58 + sw * 22, -52); ctx.stroke();
      ctx.fillStyle = fur;
      ctx.beginPath(); ctx.ellipse(-8, -34, 32, 34, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = dark; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-26 + i * 12, -56, 4, 12, 0.3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(10, -52, 20, 34, 0.1, 0, TAU); ctx.fill();
      ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(14, -46, 12, 24, 0.1, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -4, 9, 6, 0, 0, TAU); ctx.ellipse(24, -4, 9, 6, 0, 0, TAU); ctx.fill();
      const hx = 14, hy = -94 + Math.sin(t * 0.8) * 1.2;
      ears(hx, hy, 22, Math.sin(t * 0.5) > 0.96 ? 4 : 0);
      ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(hx, hy, 24, 21, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(hx + 1, hy + 9, 12, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(hx, hy - 16, 3, 5, 0, 0, TAU); ctx.fill();
      const lookB = this.bird.st === 'perch' || this.bird.st === 'in';
      eyesOpen(hx - 9, hy - 1, lookB ? 2 : 1.4, lookB ? -2.2 : -0.6);
      eyesOpen(hx + 9, hy - 1, lookB ? 2 : 1.4, lookB ? -2.2 : -0.6);
      face(hx, hy, 20);
      collar(hx, hy, 22);
      this.catPos = { x: x + hx, y: y - 12 + hy - 20 };
    }
    ctx.restore();
    this.regions.push({ id: 'cat', x: x - 90, y: y - 150, w: 180, h: 160 });
  }

  petCat() {
    if (!this.catPos) return;
    for (let i = 0; i < 3; i++) this.hearts.push({ x: this.catPos.x + rand(-20, 20), y: this.catPos.y - i * 10, t: -i * 0.15 });
  }

  // ---------- Işıklar (gece karartmasından sonra, toplamalı) ----------
  drawLights(ctx, env) {
    const s = env.s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lh = this.deskLampHead;
    if (lh && lh.on) {
      const g = ctx.createRadialGradient(lh.x + 30, lh.y + 60, 8, lh.x + 30, lh.y + 60, 300);
      g.addColorStop(0, `rgba(255,205,130,${0.18 + env.night * 0.3})`);
      g.addColorStop(1, 'rgba(255,205,130,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lh.x - 270, lh.y - 240, 600, 640);
    }
    if (env.night > 0.3) {
      const lc = LAYOUT.DESK.x + LAYOUT.DESK.w / 2, lt = LAYOUT.DESK.top - 70;
      const g = ctx.createRadialGradient(lc, lt, 4, lc, lt, 170);
      g.addColorStop(0, `rgba(150,190,255,${0.16 * env.night})`);
      g.addColorStop(1, 'rgba(150,190,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lc - 170, lt - 170, 340, 340);
    }
    // pencereden gün ışığı
    const day = (1 - env.night) * this.curtain * (1 - (env.cloud || 0) * 0.75);
    if (day > 0.02) {
      const g = ctx.createLinearGradient(WIN.x, WIN.y + WIN.h, WIN.x + 300, F + 100);
      g.addColorStop(0, `rgba(255,244,214,${0.14 * day})`);
      g.addColorStop(1, 'rgba(255,244,214,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(WIN.x + 8, WIN.y + WIN.h + 20);
      ctx.lineTo(WIN.x + WIN.w - 8, WIN.y + WIN.h + 20);
      ctx.lineTo(WIN.x + WIN.w + 260, F + 160);
      ctx.lineTo(WIN.x - 120, F + 160);
      ctx.fill();
    }
    // ay ışığı
    if (env.night > 0.3 && this.curtain > 0.2 && (env.cloud || 0) < 0.7) {
      const mcx = WIN.x + WIN.w / 2, mcy = WIN.y + WIN.h / 2;
      const g = ctx.createRadialGradient(mcx, mcy, 20, mcx, mcy, 420);
      g.addColorStop(0, `rgba(140,170,255,${0.12 * env.night * this.curtain})`);
      g.addColorStop(1, 'rgba(140,170,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(mcx - 420, mcy - 420, 840, 840);
    }
    if (this.has(s, 'floorlamp') && s.room.lampOn) {
      const { x, y } = this.lampPos || { x: 200, y: 400 };
      let g = ctx.createRadialGradient(x, y, 10, x, y, 560);
      g.addColorStop(0, 'rgba(255,200,120,0.42)');
      g.addColorStop(0.4, 'rgba(255,190,110,0.14)');
      g.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 560, y - 560, 1120, 1120);
      g = ctx.createRadialGradient(x, F + 20, 0, x, F + 20, 220);
      g.addColorStop(0, 'rgba(255,210,140,0.25)');
      g.addColorStop(1, 'rgba(255,210,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, F + 20, 220, 50, 0, 0, TAU);
      ctx.fill();
    }
    if (this.moonPos && (s.design || {}).moon) {
      const { x, y } = this.moonPos, g = ctx.createRadialGradient(x, y, 10, x, y, 260);
      g.addColorStop(0, `rgba(255,220,150,${0.22 + env.night * 0.3})`); g.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 260, y - 260, 520, 520);
    }
    if (this.has(s, 'fairy')) this.drawFairy(ctx, env, true);
    if (this.has(s, 'candles')) this.drawCandles(ctx, env, true);
    if (this.has(s, 'pendant') && s.room.pendantOn !== false && this.pendantPos) {
      const { x, y } = this.pendantPos;
      const a = 0.35 + env.night * 0.65;
      ctx.fillStyle = (() => {
        const g = ctx.createRadialGradient(x, y, 4, x, y, 240);
        g.addColorStop(0, `rgba(255,215,150,${0.45 * a})`);
        g.addColorStop(1, 'rgba(255,215,150,0)');
        return g;
      })();
      ctx.fillRect(x - 240, y - 240, 480, 480);
      const g = ctx.createLinearGradient(0, y, 0, y + 320);
      g.addColorStop(0, `rgba(255,220,160,${0.22 * a})`);
      g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 50, y);
      ctx.lineTo(x + 50, y);
      ctx.lineTo(x + 220, y + 320);
      ctx.lineTo(x - 220, y + 320);
      ctx.fill();
    }
    if (env.radioOn && this.radioPos) {
      const { x, y } = this.radioPos;
      const g = ctx.createRadialGradient(x + 110, y + 30, 0, x + 110, y + 30, 90);
      g.addColorStop(0, `rgba(255,200,120,${0.12 + env.night * 0.2})`);
      g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + 20, y - 60, 180, 180);
    }
    ctx.restore();
  }

  // radyodan süzülen notalar
  drawNotes(ctx) {
    for (const n of this.notes) {
      const a = Math.min(1, n.t * 2) * (1 - n.t / 3.2);
      ctx.fillStyle = `rgba(255,248,230,${a * 0.9})`;
      ctx.font = '700 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.ch, n.x + Math.sin(n.t * 2 + n.ph) * 14, n.y - n.t * 50);
    }
  }

  // perde ya da pencere kanadı hâlâ hareket ediyor mu, zar dönüyor mu?
  busy(env) {
    const s = env.s.room;
    return Math.abs((s.curtainOpen ? 1 : 0) - this.curtain) > 0.01 || Math.abs((s.windowOpen ? 1 : 0) - this.win) > 0.01 || !!(this.dice && performance.now() < this.dice.until + 60);
  }

  hit(x, y) {
    for (let i = this.regions.length - 1; i >= 0; i--) {
      const r = this.regions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
    }
    return null;
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
