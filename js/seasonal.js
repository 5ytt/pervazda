// Mevsim ve özel gün süsleri: pencere pervazı, perde rayı, camdaki buz ve dışarıda uçuşan yapraklar.
import { LAYOUT } from './data.js';

const TAU = Math.PI * 2;
const WIN = LAYOUT.WIN;

// Bayram tarihleri (ay 1-12). Dini bayramlar her yıl kaydığı için birkaç yıllık liste.
const BAYRAM = {
  2026: [[3, 20, 3, 'ramazan'], [5, 27, 4, 'kurban']],
  2027: [[3, 9, 3, 'ramazan'], [5, 16, 4, 'kurban']],
  2028: [[2, 26, 3, 'ramazan'], [5, 4, 4, 'kurban']],
  2029: [[2, 14, 3, 'ramazan'], [4, 23, 4, 'kurban']],
  2030: [[2, 4, 3, 'ramazan'], [4, 13, 4, 'kurban']],
};
const NATIONAL = {
  '4-23': ['23 Nisan', '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı kutlu olsun! 🇹🇷'],
  '5-19': ['19 Mayıs', '19 Mayıs Atatürk\'ü Anma, Gençlik ve Spor Bayramı kutlu olsun! 🇹🇷'],
  '8-30': ['30 Ağustos', '30 Ağustos Zafer Bayramı kutlu olsun! 🇹🇷'],
  '10-29': ['29 Ekim', 'Cumhuriyet Bayramı kutlu olsun! 🇹🇷'],
};

const md = (d) => `${d.getMonth() + 1}-${d.getDate()}`;

// Bugün özel bir gün mü? { key, name, msg }
export function occasion(d, s) {
  const k = md(d);
  if (s && s.bday && s.bday === k) return { key: 'bday', name: 'Doğum günü', msg: 'İyi ki doğdun! 🎂 Bugün köşen senin için süslendi.' };
  if (NATIONAL[k]) return { key: 'flag', name: NATIONAL[k][0], msg: NATIONAL[k][1] };
  if (k === '11-10') return { key: 'anma', name: '10 Kasım', msg: '10 Kasım. Saygı ve özlemle anıyoruz.' };
  for (const [m, day, len, kind] of BAYRAM[d.getFullYear()] || []) {
    const start = new Date(d.getFullYear(), m - 1, day), diff = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 864e5);
    if (diff >= -1 && diff < len) {
      const nm = kind === 'ramazan' ? 'Ramazan Bayramı' : 'Kurban Bayramı';
      return { key: 'bayram', name: diff < 0 ? 'Arefe' : nm, msg: diff < 0 ? `Yarın ${nm}. Şimdiden iyi bayramlar! 🍬` : `${nm}nız kutlu olsun! 🍬` };
    }
  }
  const m = d.getMonth() + 1, day = d.getDate();
  if ((m === 12 && day >= 15) || (m === 1 && day <= 6)) return { key: 'newyear', name: 'Yılbaşı', msg: m === 12 && day === 31 ? 'Yeni yıla az kaldı! ✨ Güzel bir yıl olsun.' : m === 1 && day === 1 ? 'Mutlu yıllar! ✨ Yeni yıl, yeni sayfa.' : null };
  if (m === 2 && day === 14) return { key: 'love', name: 'Sevgililer Günü', msg: null };
  return null;
}

export function season(d) {
  const m = d.getMonth();
  return m === 11 || m < 2 ? 'kis' : m < 5 ? 'ilk' : m < 8 ? 'yaz' : 'son';
}

// ---------- Pencere camının içinde: buz, buğu, yapraklar, kar taneleri ----------
export function drawWindowSeason(ctx, env, x, y, w, h) {
  const d = env.date || new Date(), se = season(d);
  if (env.winter || se === 'kis') {
    // köşelerde buz çiçekleri
    const a = 0.55 * (0.6 + env.night * 0.4);
    for (const [cx, cy] of [[x, y + h], [x + w, y + h], [x, y], [x + w, y]]) {
      const r = cy > y ? 120 : 70;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(240,248,255,${a})`);
      g.addColorStop(0.55, `rgba(230,242,252,${a * 0.35})`);
      g.addColorStop(1, 'rgba(230,242,252,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // buz dalları
    ctx.strokeStyle = `rgba(255,255,255,${0.45 * a + 0.1})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const [cx, sx] of [[x, 1], [x + w, -1]]) {
      for (let i = 0; i < 7; i++) {
        const ang = (-Math.PI / 2) * (i / 6), L = 40 + ((i * 37) % 50);
        const ex = cx + sx * Math.cos(ang) * L, ey = y + h + Math.sin(ang) * L;
        ctx.moveTo(cx, y + h); ctx.lineTo(ex, ey);
        for (let k = 1; k < 4; k++) {
          const px = cx + (ex - cx) * (k / 4), py = y + h + (ey - y - h) * (k / 4);
          ctx.moveTo(px, py); ctx.lineTo(px + sx * Math.cos(ang - 0.6) * 9, py + Math.sin(ang - 0.6) * 9);
          ctx.moveTo(px, py); ctx.lineTo(px + sx * Math.cos(ang + 0.6) * 9, py + Math.sin(ang + 0.6) * 9);
        }
      }
    }
    ctx.stroke();
  }
  if (se === 'son' && !env.rain && env.night < 0.6) {
    // dışarıda süzülen yapraklar
    const cols = ['#d9822b', '#c4532d', '#e3b23c', '#a8512a'];
    for (let i = 0; i < 9; i++) {
      const k = (env.t * (0.05 + (i % 3) * 0.015) + i * 0.137) % 1;
      const lx = x + ((i * 0.23 + k * 0.6 + Math.sin(env.t * 0.7 + i) * 0.04) % 1) * w, ly = y + k * h;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(env.t * (1 + i % 2) + i);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  if (se === 'ilk' && env.night < 0.5 && !env.rain) {
    // bahar: uçuşan çiçek yaprakları
    for (let i = 0; i < 8; i++) {
      const k = (env.t * 0.04 + i * 0.125) % 1;
      const lx = x + ((i * 0.31 + k * 0.8) % 1) * w, ly = y + k * h + Math.sin(env.t + i) * 8;
      ctx.fillStyle = i % 2 ? 'rgba(255,205,220,0.9)' : 'rgba(255,240,245,0.9)';
      ctx.beginPath(); ctx.ellipse(lx, ly, 3.4, 2.2, env.t + i, 0, TAU); ctx.fill();
    }
  }
}

// ---------- Pervaz ve perde rayı süsleri (perdelerin üstünde) ----------
export function drawSeasonDecor(ctx, env) {
  const d = env.date || new Date(), se = season(d), oc = occasion(d, env.s);
  const { x, y, w, h } = WIN, sill = y + h + 4, n = env.night;
  const key = oc ? oc.key : null;

  // perde rayı boyunca süs
  if (key === 'newyear' || (se === 'kis' && d.getMonth() === 11)) bulbs(ctx, env, x - 50, x + w + 50, y - 22);
  else if (key === 'flag') bunting(ctx, env, x - 40, x + w + 40, y - 22, ['#e30a17', '#ffffff']);
  else if (key === 'bayram' || key === 'bday') bunting(ctx, env, x - 40, x + w + 40, y - 22, ['#f4a259', '#5b8e7d', '#f4e285', '#bc4b51', '#8cb8d8']);

  // pervazın sağ ucu: mevsimlik saksı
  const px = x + w - 64;
  if (key === 'newyear' || (se === 'kis' && d.getMonth() === 11)) miniTree(ctx, env, px, sill);
  else if (se === 'ilk') tulips(ctx, px, sill);
  else if (se === 'yaz') sunflower(ctx, env, px, sill);
  else if (se === 'son') pumpkin(ctx, px, sill);
  else hotCocoa(ctx, env, px, sill);

  if (key === 'bday' || key === 'bayram') balloons(ctx, env, LAYOUT.DESK.x + LAYOUT.DESK.w - 30, LAYOUT.DESK.top - 10, key === 'bday');
  if (key === 'love') hearts(ctx, env, x, y, w);
  void n;
}

function bulbs(ctx, env, x0, x1, yy) {
  const cols = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585'];
  const seg = 5, sw = (x1 - x0) / seg;
  ctx.strokeStyle = '#2f4a2f'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = 0; s < seg; s++) { ctx.moveTo(x0 + s * sw, yy); ctx.quadraticCurveTo(x0 + s * sw + sw / 2, yy + 46, x0 + (s + 1) * sw, yy); }
  ctx.stroke();
  let i = 0;
  for (let s = 0; s < seg; s++) for (let k = 1; k < 6; k++, i++) {
    const f = k / 6, bx = x0 + s * sw + sw * f, by = yy + 92 * f * (1 - f) * 1 + 2;
    const on = 0.55 + 0.45 * Math.sin(env.t * 2.2 + i * 1.3);
    const c = cols[i % cols.length];
    if (env.night > 0.2) {
      const g = ctx.createRadialGradient(bx, by + 6, 0, bx, by + 6, 22);
      g.addColorStop(0, hexA(c, 0.5 * on * env.night)); g.addColorStop(1, hexA(c, 0));
      ctx.fillStyle = g; ctx.fillRect(bx - 22, by - 16, 44, 44);
    }
    ctx.fillStyle = '#3c3c3c'; ctx.fillRect(bx - 2, by - 1, 4, 4);
    ctx.fillStyle = hexA(c, 0.6 + 0.4 * on);
    ctx.beginPath(); ctx.ellipse(bx, by + 8, 4, 6.5, 0, 0, TAU); ctx.fill();
  }
}

function bunting(ctx, env, x0, x1, yy, cols) {
  const n = 14, sw = (x1 - x0) / n;
  ctx.strokeStyle = 'rgba(90,70,50,0.7)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x0, yy); ctx.quadraticCurveTo((x0 + x1) / 2, yy + 40, x1, yy); ctx.stroke();
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, bx = x0 + (x1 - x0) * f, by = yy + 80 * f * (1 - f);
    const sway = Math.sin(env.t * 1.5 + i) * 1.5;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.moveTo(bx - sw * 0.38, by); ctx.lineTo(bx + sw * 0.38, by); ctx.lineTo(bx + sway, by + 26); ctx.closePath(); ctx.fill();
    if (cols[0] === '#e30a17' && i % 2 === 0) {
      // ay yıldız
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bx - 1, by + 9, 4.4, 0, TAU); ctx.fill();
      ctx.fillStyle = cols[0];
      ctx.beginPath(); ctx.arc(bx + 0.4, by + 9, 3.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bx + 4, by + 9, 1.3, 0, TAU); ctx.fill();
    }
  }
}

function miniTree(ctx, env, x, base) {
  ctx.fillStyle = '#b5523b';
  ctx.beginPath(); ctx.moveTo(x - 12, base); ctx.lineTo(x + 12, base); ctx.lineTo(x + 10, base - 16); ctx.lineTo(x - 10, base - 16); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const ty = base - 16 - i * 18, tw = 26 - i * 7;
    ctx.fillStyle = i % 2 ? '#2f6b45' : '#3a7d52';
    ctx.beginPath(); ctx.moveTo(x - tw, ty); ctx.lineTo(x + tw, ty); ctx.lineTo(x, ty - 30); ctx.closePath(); ctx.fill();
  }
  const cols = ['#ffd166', '#ff6b6b', '#4cc9f0', '#f72585'];
  for (let i = 0; i < 9; i++) {
    const lx = x + Math.sin(i * 2.3) * (16 - (i % 3) * 4), ly = base - 22 - (i * 7) % 54;
    ctx.fillStyle = hexA(cols[i % 4], 0.6 + 0.4 * Math.sin(env.t * 3 + i));
    ctx.beginPath(); ctx.arc(lx, ly, 2.4, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  star(ctx, x, base - 86, 7);
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

function tulips(ctx, x, base) {
  ctx.fillStyle = 'rgba(200,225,235,0.75)';
  ctx.beginPath(); ctx.moveTo(x - 10, base); ctx.lineTo(x + 10, base); ctx.lineTo(x + 8, base - 30); ctx.lineTo(x - 8, base - 30); ctx.fill();
  ctx.strokeStyle = '#4f8a4a'; ctx.lineWidth = 2.4;
  const heads = [[-12, -64, '#e8506a'], [2, -72, '#f2c14e'], [14, -60, '#e8506a'], [-4, -56, '#c45ab3']];
  ctx.beginPath();
  for (const [dx, dy] of heads) { ctx.moveTo(x + dx * 0.2, base - 26); ctx.quadraticCurveTo(x + dx * 0.6, base + dy * 0.6, x + dx, base + dy); }
  ctx.stroke();
  for (const [dx, dy, c] of heads) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x + dx - 6, base + dy - 6); ctx.lineTo(x + dx - 3, base + dy - 11); ctx.lineTo(x + dx, base + dy - 6); ctx.lineTo(x + dx + 3, base + dy - 11); ctx.lineTo(x + dx + 6, base + dy - 6);
    ctx.quadraticCurveTo(x + dx + 6, base + dy + 6, x + dx, base + dy + 6); ctx.quadraticCurveTo(x + dx - 6, base + dy + 6, x + dx - 6, base + dy - 6); ctx.fill();
  }
}

function sunflower(ctx, env, x, base) {
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath(); ctx.moveTo(x - 12, base); ctx.lineTo(x + 12, base); ctx.lineTo(x + 14, base - 22); ctx.lineTo(x - 14, base - 22); ctx.fill();
  ctx.strokeStyle = '#4f8a4a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, base - 22); ctx.lineTo(x + 2, base - 70); ctx.stroke();
  ctx.fillStyle = '#5c9a52';
  ctx.beginPath(); ctx.ellipse(x - 9, base - 44, 9, 4, 0.5, 0, TAU); ctx.ellipse(x + 10, base - 52, 9, 4, -0.5, 0, TAU); ctx.fill();
  const cx = x + 2, cy = base - 80, sw = Math.sin(env.t * 0.8) * 0.05;
  ctx.fillStyle = '#f6c12f';
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + sw; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, 7, 3.4, a, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#6b4022'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, TAU); ctx.fill();
}

function pumpkin(ctx, x, base) {
  ctx.fillStyle = '#e07b2a';
  for (const [dx, rx] of [[-9, 10], [9, 10], [0, 12]]) { ctx.beginPath(); ctx.ellipse(x + dx, base - 13, rx, 13, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(150,70,20,0.5)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x - 5, base - 25); ctx.quadraticCurveTo(x - 8, base - 13, x - 5, base - 1); ctx.moveTo(x + 5, base - 25); ctx.quadraticCurveTo(x + 8, base - 13, x + 5, base - 1); ctx.stroke();
  ctx.fillStyle = '#5a7a3a'; ctx.fillRect(x - 2, base - 32, 4, 8);
  ctx.fillStyle = '#c4532d';
  ctx.beginPath(); ctx.ellipse(x + 24, base - 3, 6, 3, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e3b23c';
  ctx.beginPath(); ctx.ellipse(x - 24, base - 3, 6, 3, -0.4, 0, TAU); ctx.fill();
}

function hotCocoa(ctx, env, x, base) {
  ctx.fillStyle = '#d8576b';
  ctx.beginPath(); ctx.moveTo(x - 11, base - 24); ctx.lineTo(x + 11, base - 24); ctx.lineTo(x + 9, base); ctx.lineTo(x - 9, base); ctx.fill();
  ctx.strokeStyle = '#d8576b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 12, base - 13, 5, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 3, base - 25, 3, 0, TAU); ctx.arc(x + 3, base - 26, 3, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) { const p = (env.t * 0.4 + i * 0.5) % 1; ctx.globalAlpha = Math.sin(p * Math.PI); ctx.beginPath(); ctx.moveTo(x - 2 + i * 4, base - 30 - p * 24); ctx.quadraticCurveTo(x + 4, base - 38 - p * 24, x - 2 + i * 4, base - 46 - p * 24); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

function balloons(ctx, env, x, top, bday) {
  const cols = bday ? ['#f72585', '#4cc9f0', '#ffd166'] : ['#5b8e7d', '#f4a259', '#bc4b51'];
  for (let i = 0; i < 3; i++) {
    const bx = x + (i - 1) * 30 + Math.sin(env.t * 0.9 + i) * 5, by = top - 210 - (i % 2) * 34 + Math.sin(env.t * 1.2 + i * 2) * 4;
    ctx.strokeStyle = 'rgba(80,70,60,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(x + (bx - x) * 0.4 + 8, (top + by) / 2, bx, by + 30); ctx.stroke();
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.ellipse(bx, by, 22, 28, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 4, by + 30); ctx.lineTo(bx + 4, by + 30); ctx.lineTo(bx, by + 26); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(bx - 8, by - 10, 5, 9, 0.4, 0, TAU); ctx.fill();
  }
}

function hearts(ctx, env, x, y, w) {
  for (let i = 0; i < 6; i++) {
    const hx = x + 30 + (i / 5) * (w - 60), hy = y - 14 + Math.sin(env.t * 1.4 + i) * 3;
    ctx.fillStyle = i % 2 ? '#e8506a' : '#f49cb0';
    ctx.beginPath(); ctx.moveTo(hx, hy + 6); ctx.bezierCurveTo(hx - 10, hy - 2, hx - 6, hy - 10, hx, hy - 4); ctx.bezierCurveTo(hx + 6, hy - 10, hx + 10, hy - 2, hx, hy + 6); ctx.fill();
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}
