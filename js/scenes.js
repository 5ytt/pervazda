// Katmanlı manzara üretici: her şehir küçük bir "tarif" ile çizilir (arkadan öne).
// Tarif: 'mtn:snow|sea|city:akdeniz|mosque:2@0.4' gibi; @ yatay konum (0-1).
// Durağan katman (dağ, şehir, anıt) bir kez çizilip önbelleğe alınır; her karede yalnızca
// hareketli olanlar (su parıltısı, tekne, balon, kuş, duman, saat) çizilir: hem detay hem pil dostu.
import { mix, css, TAU } from './util.js';

const CACHE = new Map();
const DYN = new Set(['sea', 'lake', 'river', 'bridge', 'lighthouse', 'tvtower', 'clock', 'cherry', 'waterfall', 'pool', 'boats', 'storks', 'balloons', 'cable', 'city']);

function parse(recipe) {
  return recipe.split('|').map((s) => {
    const [a, at] = s.split('@');
    const [k, arg] = a.split(':');
    return { k, arg, u: at != null ? +at : null };
  });
}

export function drawRecipe(ctx, env, x, y, w, h, bot, recipe, seed = 1) {
  const toks = parse(recipe);
  const m = ctx.getTransform(), sc = Math.hypot(m.a, m.b) || 1;
  const q = Math.min(3, Math.max(0.5, Math.ceil(sc * 2) / 2));
  const nq = Math.round(env.night * 20) / 20;
  const side = env.hour < 12.5 ? 'L' : 'R';
  const key = `${recipe}|${seed}|${q}|${nq}|${env.winter ? 1 : 0}|${bot.map((v) => Math.round(v / 5)).join(',')}|${w}|${h}|${side}`;
  let cv = CACHE.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = Math.ceil(w * q);
    cv.height = Math.ceil(h * q);
    const g = cv.getContext('2d');
    g.scale(q, q);
    g.translate(-x, -y);
    paint(g, { ...env, night: nq }, x, y, w, h, bot, toks, seed, true, false);
    if (CACHE.size >= 14) CACHE.delete(CACHE.keys().next().value);
  } else CACHE.delete(key);
  CACHE.set(key, cv);
  ctx.drawImage(cv, x, y, w, h);
  if (toks.some((q2) => DYN.has(q2.k))) paint(ctx, env, x, y, w, h, bot, toks, seed, false, true);
}

function paint(ctx, env, x, y, w, h, bot, toks, seed, S, D) {
  const n = env.night, t = env.t, win = env.winter ? 1 : 0;
  const R = (i) => { const s = Math.sin((i + seed * 17.3) * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };
  const vn = (u, o = 0) => { const i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f); return R(i * 1.37 + o) * (1 - s) + R((i + 1) * 1.37 + o) * s; };
  const fbm = (u, o = 0) => vn(u * 2, o) * 0.5 + vn(u * 4.7, o + 11) * 0.26 + vn(u * 10.3, o + 23) * 0.15 + vn(u * 23, o + 37) * 0.09;
  const ridged = (u, o = 0) => 1 - Math.abs(vn(u, o) * 2 - 1);
  const dark = (hex, k = 0.8) => css(mix(hex, '#070a10', n * k));
  const haze = (hex, d) => css(mix(mix(hex, bot, d * (1 - n * 0.75)), '#080c14', n * 0.82));
  const hzA = (hex, d = 0, shade = 0) => mix(mix(mix(hex, '#0a1410', shade), bot, d * (1 - n * 0.75)), '#080c14', n * 0.82);
  const litA = n > 0.25 ? n : 0;
  const sd = env.hour < 12.5 ? 1 : -1; // gölge yönü: sabah güneş solda, gölge sağda
  const shA = 0.24 * (1 - n * 0.7); // gölge yoğunluğu
  const has = (k) => toks.some((q) => q.k === k);
  const water = has('sea') || has('lake');
  const HZ = y + h * (water ? 0.6 : 0.64);
  const WT = HZ + 30; // su kenarı: suyun başladığı çizgi (kıyı bandı HZ..WT)
  const groundTok = ['steppe', 'green', 'sea', 'lake', 'tea'].some(has);

  const tri = (ax, ay, bx, by, cx, cy) => { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.fill(); };
  const lights = (bx, by, bw, bh, s0, cols, rows) => {
    if (!litA) return;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (R(s0 + r * 7 + c * 3) > 0.5) continue;
      ctx.fillStyle = `rgba(255,212,140,${litA * (0.6 + R(s0 + r + c) * 0.4)})`;
      ctx.fillRect(bx + 3 + c * ((bw - 6) / cols), by + 4 + r * ((bh - 6) / rows), Math.max(2, (bw - 6) / cols - 3), Math.max(2, (bh - 6) / rows - 3));
    }
  };
  // iki tonlu çam (ışık alan yarı + gölge yarı), kışın karlı
  const pine = (px, py, s, col, hz = 0) => {
    const c2 = css(hzA(col, hz, 0.35));
    const c1 = css(hzA(col, hz));
    ctx.fillStyle = dark('#3a2a20', 0.8);
    ctx.fillRect(px - 1.2 * s, py - 6 * s, 2.4 * s, 6 * s);
    for (let k = 0; k < 3; k++) {
      const ty = py - 5 * s - k * 11 * s, tw = (13 - k * 3.2) * s, th = 16 * s;
      ctx.fillStyle = c1;
      tri(px - tw, ty, px, ty - th, px + tw, ty);
      ctx.fillStyle = c2;
      tri(px, ty - th, px + tw * sd, ty, px, ty);
      if (win) {
        ctx.fillStyle = css(mix('#f2f6fa', '#2a3242', n * 0.8));
        tri(px - tw * 0.55, ty - th * 0.45, px, ty - th, px + tw * 0.55, ty - th * 0.45);
      }
    }
  };
  // yuvarlak yapraklı ağaç
  const tree = (px, py, s, col, hz = 0) => {
    ctx.fillStyle = dark('#4a3426', 0.8);
    ctx.fillRect(px - 1.3 * s, py - 10 * s, 2.6 * s, 10 * s);
    if (win) { // kışın çıplak dallar
      ctx.strokeStyle = dark('#5a4636', 0.8); ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      for (const a of [-0.7, -0.25, 0.25, 0.7]) { ctx.moveTo(px, py - 8 * s); ctx.lineTo(px + Math.sin(a) * 9 * s, py - 8 * s - Math.cos(a) * 12 * s); }
      ctx.stroke();
      return;
    }
    ctx.fillStyle = css(hzA(col, hz));
    ctx.beginPath(); ctx.arc(px, py - 16 * s, 9 * s, 0, TAU); ctx.arc(px - 6 * s, py - 11 * s, 6.5 * s, 0, TAU); ctx.arc(px + 6 * s, py - 11 * s, 6.5 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = css(hzA(col, hz, 0.3));
    ctx.beginPath(); ctx.arc(px + 5 * s * sd, py - 13 * s, 7 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = css(hzA(mix(col, '#ffffff', 0.18), hz));
    ctx.beginPath(); ctx.arc(px - 4 * s * sd, py - 19 * s, 4 * s, 0, TAU); ctx.fill();
  };
  const cypress = (px, py, s, col, hz = 0) => {
    ctx.fillStyle = css(hzA(col, hz));
    ctx.beginPath(); ctx.ellipse(px, py - 20 * s, 5 * s, 21 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = css(hzA(col, hz, 0.3));
    ctx.beginPath(); ctx.ellipse(px + 2 * s * sd, py - 19 * s, 2.6 * s, 19 * s, 0, 0, TAU); ctx.fill();
  };
  const minaret = (mx, base, hh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(mx - 2.6, base - hh, 5.2, hh);
    ctx.fillStyle = `rgba(0,0,0,${shA * 0.8})`;
    ctx.fillRect(mx + (sd > 0 ? 0 : -2.6), base - hh, 2.6, hh);
    ctx.fillStyle = col;
    tri(mx - 3.4, base - hh, mx, base - hh - 18, mx + 3.4, base - hh);
    for (const f of [0.72, 0.9]) { ctx.fillRect(mx - 4.6, base - hh * f, 9.2, 2.2); }
    ctx.fillStyle = dark('#9aa3ad', 0.8);
    tri(mx - 2.4, base - hh - 2, mx, base - hh - 17, mx + 2.4, base - hh - 2);
    if (litA) { ctx.fillStyle = `rgba(255,225,160,${litA * 0.85})`; ctx.fillRect(mx - 4.6, base - hh * 0.72, 9.2, 1.4); ctx.fillRect(mx - 4.6, base - hh * 0.9, 9.2, 1.4); }
  };
  // ışık alan tarafı parlak kubbe
  const dome = (cx, cy, r, col) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.fill();
    if (r < 4) return;
    ctx.fillStyle = `rgba(0,0,0,${shA * 0.9})`;
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.arc(cx, cy, r, sd > 0 ? -Math.PI / 2 : Math.PI, sd > 0 ? 0 : -Math.PI / 2); ctx.lineTo(cx, cy); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.18 * (1 - n)})`;
    ctx.beginPath(); ctx.arc(cx - sd * r * 0.35, cy - r * 0.5, r * 0.28, 0, TAU); ctx.fill();
  };
  // sağ/sol yan gölgesi (kutu yapılar için)
  const sideShade = (bx, by, bw, bh, frac = 0.3) => {
    ctx.fillStyle = `rgba(10,15,30,${shA})`;
    const sw = bw * frac;
    ctx.fillRect(sd > 0 ? bx + bw - sw : bx, by, sw, bh);
  };

  // ---------- arazi yardımcıları ----------
  // sırt çizgisi: ridged gürültü ile keskin zirveler
  const ridge = (o, base, amp, freq, sharp = 0.65) => {
    const pts = [];
    for (let px = x - 6; px <= x + w + 6; px += 4) {
      const u = (px - x) / w;
      const v = ridged(u * freq, o) * sharp + fbm(u * freq * 0.7, o + 5) * (1 - sharp);
      pts.push([px, base - amp * (0.25 + v * 0.75)]);
    }
    return pts;
  };
  const mountain = (pts, base, col, hz, snowY, o) => {
    let top = Infinity;
    for (const p of pts) top = Math.min(top, p[1]);
    const g = ctx.createLinearGradient(0, top, 0, base);
    g.addColorStop(0, haze(col, hz));
    g.addColorStop(1, haze(col, Math.min(1, hz + 0.3)));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(pts[0][0], base);
    for (const [px, py] of pts) ctx.lineTo(px, py);
    ctx.lineTo(pts[pts.length - 1][0], base); ctx.closePath(); ctx.fill();
    // kar örtüsü: sırtı izler, alt kenarı tırtıklı
    if (snowY != null) {
      ctx.fillStyle = css(mix(mix('#f6f9fc', bot, hz * 0.45), '#2a3242', n * 0.8));
      let run = [];
      const flush = () => {
        if (run.length > 1) {
          ctx.beginPath();
          ctx.moveTo(run[0][0], run[0][1]);
          for (const [px, py] of run) ctx.lineTo(px, py);
          for (let i = run.length - 1; i >= 0; i--) {
            const [px, py] = run[i];
            const d = (snowY - py) * (0.35 + 0.45 * vn(px * 0.035, o + 5)) + 4 * vn(px * 0.12, o + 9);
            ctx.lineTo(px, py + Math.max(0, d));
          }
          ctx.closePath(); ctx.fill();
        }
        run = [];
      };
      for (const p of pts) { if (p[1] < snowY) run.push(p); else flush(); }
      flush();
    }
    // yüzey gölgeleri: her belirgin zirveden gölge tarafına inen yüz
    ctx.fillStyle = css(mix(mix('#1c2742', bot, hz * 0.5), '#05070c', n * 0.6));
    ctx.globalAlpha = 0.26 * (1 - n * 0.55);
    for (let i = 1; i < pts.length - 1; i++) {
      if (!(pts[i][1] <= pts[i - 1][1] && pts[i][1] <= pts[i + 1][1])) continue;
      let j = i;
      while (pts[j + sd] && pts[j + sd][1] >= pts[j][1] - 0.5) j += sd;
      const P = pts[i], V = pts[j], drop = V[1] - P[1];
      if (drop < 10) continue;
      ctx.beginPath();
      ctx.moveTo(P[0], P[1]);
      for (let k = i; k !== j + sd; k += sd) ctx.lineTo(pts[k][0], pts[k][1]);
      const span = Math.abs(V[0] - P[0]);
      ctx.lineTo(V[0] - sd * span * 0.1, Math.min(base, V[1] + drop * 0.35));
      ctx.quadraticCurveTo(P[0] + sd * span * 0.35, Math.min(base, P[1] + drop * 1.15), P[0] + sd * span * 0.06, P[1] + drop * 0.25);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  // tarlalar: ufka doğru incelen şeritler, araları ağaç sıraları
  const fields = (top, bottom, kind) => {
    const pal = win ? ['#f3f6f9', '#e6ecf0', '#edf1f4', '#dde5ea']
      : kind === 'steppe' ? ['#d8bf86', '#c9ab6e', '#bfa36c', '#d9c48e', '#b39558', '#cfb47a']
      : ['#9cc27a', '#86b166', '#a8c886', '#7fa65e', '#c4c98a', '#93b872'];
    const base = win ? '#e9eef2' : kind === 'steppe' ? '#cdb27c' : '#8fb46e';
    const deep = win ? '#cfd8de' : kind === 'steppe' ? '#a88a55' : '#5d8a4a';
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, haze(base, 0.3));
    g.addColorStop(1, dark(deep));
    ctx.fillStyle = g;
    ctx.fillRect(x, top, w, bottom - top);
    let yy = top + 1, bh = 2.5, bi = 0;
    const cx = x + w / 2;
    ctx.globalAlpha = win ? 0.5 : 1;
    while (yy < bottom) {
      const depth = (yy - top) / Math.max(1, bottom - top);
      let xx = x - 60 + R(bi * 3) * 30;
      const k0 = 0.9 + depth * 0.1, k1 = k0 + 0.06; // üst kenar ufka doğru daralır
      while (xx < x + w + 60) {
        const fw = (30 + R(bi * 7.1 + xx * 0.013) * 90) * (1 + depth * 2.2);
        const tone = pal[Math.floor(R(bi * 13.3 + xx * 0.07) * pal.length)];
        ctx.fillStyle = haze(tone, 0.45 * (1 - depth));
        const a = xx + 1, b = xx + fw - 1;
        ctx.beginPath();
        ctx.moveTo(cx + (a - cx) * k0, yy); ctx.lineTo(cx + (b - cx) * k0, yy);
        ctx.lineTo(cx + (b - cx) * k1, yy + bh); ctx.lineTo(cx + (a - cx) * k1, yy + bh);
        ctx.fill();
        // yakın tarlalarda sürülmüş toprak çizgileri
        if (bh > 8 && !win) {
          ctx.strokeStyle = `rgba(60,50,20,${0.07 * (1 - n)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          const lines = Math.min(6, Math.floor(bh / 5));
          for (let l = 1; l < lines; l++) { const ly = yy + bh * l / lines, kk = k0 + (k1 - k0) * l / lines; ctx.moveTo(cx + (a - cx) * kk + 3, ly); ctx.lineTo(cx + (b - cx) * kk - 3, ly); }
          ctx.stroke();
        }
        xx += fw;
      }
      yy += bh;
      bh *= 1.5;
      bi++;
    }
    ctx.globalAlpha = 1;
    // ağaç sıraları ve çitler (tarla aralarında)
    yy = top + 1; bh = 2.5; bi = 0;
    while (yy < bottom) {
      const depth = (yy - top) / Math.max(1, bottom - top), ts = 0.6 + depth * 2;
      if (bi > 0 && R(bi + 50) < 0.55) {
        for (let tx = x + R(bi) * 20; tx < x + w; tx += (10 + R(tx * 0.1 + bi) * 30) * ts) {
          if (R(tx * 0.3 + bi * 5) < 0.45) continue;
          if (depth > 0.25 || win) tree(tx, yy + 1, ts * 0.38, R(tx + 1) < 0.5 ? '#4d7640' : '#5a8448', 0.4 * (1 - depth));
          else { ctx.fillStyle = haze(R(tx) < 0.5 ? '#4d7640' : '#5a8448', 0.4 * (1 - depth)); ctx.beginPath(); ctx.arc(tx, yy - 1.5 * ts, 2.4 * ts, 0, TAU); ctx.fill(); }
        }
      }
      yy += bh; bh *= 1.5; bi++;
    }
  };
  // yumuşak tepeler
  const hillLayer = (o, base, amp, col, hz) => {
    const g = ctx.createLinearGradient(0, base - amp, 0, base + 30);
    g.addColorStop(0, haze(col, hz));
    g.addColorStop(1, haze(col, hz + 0.2));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - 6, base + 40);
    const pts = [];
    for (let px = x - 6; px <= x + w + 6; px += 6) { const py = base - amp * fbm((px - x) / w * 1.6, o); pts.push([px, py]); ctx.lineTo(px, py); }
    ctx.lineTo(x + w + 6, base + 40); ctx.fill();
    // tepe çizgisinde ince ışık
    ctx.strokeStyle = `rgba(255,255,255,${0.18 * (1 - n)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py + 1) : ctx.moveTo(px, py + 1))); ctx.stroke();
    return pts;
  };

  if (S && !groundTok) fields(HZ, y + h, 'green');

  for (const tk of toks) {
    const u = tk.u ?? 0.5, X = x + u * w;
    if (!S && !DYN.has(tk.k)) continue;
    switch (tk.k) {
      case 'mtn': {
        const snow = tk.arg === 'snow';
        mountain(ridge(3, HZ + 4, h * 0.42, 3.6), HZ + 4, '#8da0b5', 0.55, snow ? HZ - h * 0.2 : win ? HZ - h * 0.24 : null, 3);
        mountain(ridge(9, HZ + 6, h * 0.28, 5.2, 0.55), HZ + 6, '#6c8197', 0.32, snow ? HZ - h * 0.17 : win ? HZ - h * 0.2 : null, 9);
        // ön tepeler: ağaçlı
        const near = ridge(17, HZ + 8, h * 0.08, 4, 0.2);
        mountain(near, HZ + 10, win ? '#d6dee4' : '#6f8f63', 0.18, null, 17);
        if (!win) {
          for (let i = 0; i < near.length; i += 2) {
            if (R(i + 33) < 0.45) continue;
            const [px, py] = near[i];
            ctx.fillStyle = haze(i % 3 ? '#4a7044' : '#3d5f3b', 0.2);
            ctx.beginPath(); ctx.arc(px, py + 4, 3 + R(i) * 2.5, Math.PI, 0); ctx.fill();
          }
        }
        break;
      }
      case 'peak': {
        const ph = h * 0.48, bw2 = w * 0.36;
        const pts = [];
        for (let px = x - 6; px <= x + w + 6; px += 3) {
          const d = (px - X) / bw2, bump = Math.exp(-d * d * 1.6);
          pts.push([px, HZ + 4 - ph * bump * (0.9 + 0.1 * ridged((px - x) / w * 9, 41)) - h * 0.03 * fbm((px - x) / w * 3, 7)]);
        }
        mountain(pts, HZ + 4, '#71849a', 0.3, tk.arg === 'snow' || win ? HZ - ph * 0.62 : null, 41);
        break;
      }
      case 'hills': {
        hillLayer(51, HZ + 2, 34, win ? '#dfe6eb' : '#86a873', 0.32);
        const pts = hillLayer(57, HZ + 12, 22, win ? '#e8eef2' : '#739a5f', 0.16);
        for (let i = 0; i < pts.length; i += 3) if (R(i + 71) > 0.55) tree(pts[i][0], pts[i][1] + 6, 0.5 + R(i) * 0.3, '#4f7a43');
        break;
      }
      case 'steppe': fields(HZ, water ? WT : y + h, 'steppe'); break;
      case 'green': fields(HZ, water ? WT : y + h, 'green'); break;
      case 'sea': case 'lake': {
        const lake = tk.k === 'lake';
        if (S) {
          // kıyı bandı
          const sg = ctx.createLinearGradient(0, HZ, 0, WT);
          sg.addColorStop(0, haze(lake ? '#8aa872' : '#b9ad86', 0.35));
          sg.addColorStop(1, haze(lake ? '#6f8f5e' : '#a89a72', 0.15));
          ctx.fillStyle = sg;
          ctx.fillRect(x, HZ, w, WT - HZ);
          // su gövdesi
          const g = ctx.createLinearGradient(0, WT, 0, y + h);
          const c1 = lake ? '#7fb0bf' : '#6aa9cf', c2 = lake ? '#3b6f7e' : '#1f5a84';
          g.addColorStop(0, css(mix(mix(bot, c1, 0.5), '#0d1a2a', n * 0.7)));
          g.addColorStop(0.35, css(mix(c1, '#0b1626', n * 0.75)));
          g.addColorStop(1, css(mix(c2, '#07101c', n * 0.8)));
          ctx.fillStyle = g;
          ctx.fillRect(x, WT, w, y + h - WT);
          // kıyının sudaki yansıması
          ctx.fillStyle = `rgba(20,40,50,${0.16 * (1 - n * 0.5)})`;
          ctx.fillRect(x, WT, w, 10);
          // perspektifli dalga çizgileri
          ctx.strokeStyle = `rgba(255,255,255,${0.1 * (1 - n * 0.6)})`;
          ctx.lineWidth = 1;
          for (let i = 0; i < 26; i++) {
            const k = i / 26, yy = WT + 6 + k * k * (y + h - WT - 6), len = 8 + k * 50;
            const xx = x + R(i + 120) * w;
            ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + len / 2, yy - 1.5 - k * 2, xx + len, yy); ctx.stroke();
          }
          // köpük çizgisi
          ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - n * 0.6)})`;
          ctx.fillRect(x, WT, w, 1.5);
        }
        if (D) {
          // ışıltı: güneş/ay sütunu + dağınık pırıltılar
          const gx = env.sunX, up = env.sunUp || 0;
          if (gx != null && up > 0.02) {
            for (let i = 0; i < 30; i++) {
              const k = R(i + 7), yy = WT + 3 + k * k * (y + h - WT - 6), spread = 8 + k * 46;
              ctx.fillStyle = n > 0.5 ? `rgba(255,248,220,${0.5 * up})` : `rgba(255,236,190,${0.75 * up})`;
              ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.2 + i * 1.7));
              ctx.fillRect(gx + (R(i + 3) - 0.5) * spread * 2 + Math.sin(t + i) * 3, yy, 4 + k * 12, 1.4 + k);
            }
          }
          ctx.fillStyle = n > 0.5 ? 'rgba(255,230,170,0.28)' : 'rgba(255,255,255,0.3)';
          for (let i = 0; i < 18; i++) {
            const k = R(i + 50), sx = x + R(i) * w, sy = WT + 3 + k * k * (y + h - WT - 6);
            ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1);
            ctx.fillRect(sx + Math.sin(t * 0.5 + i) * 4, sy, 4 + k * 12, 1.2 + k * 0.8);
          }
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'river': {
        const path = () => { ctx.beginPath(); ctx.moveTo(x + w * 0.44, HZ + 4); ctx.bezierCurveTo(x + w * 0.36, y + h * 0.74, x + w * 0.24, y + h * 0.84, x + w * 0.12, y + h); ctx.lineTo(x + w * 0.64, y + h); ctx.bezierCurveTo(x + w * 0.56, y + h * 0.84, x + w * 0.5, y + h * 0.74, x + w * 0.48, HZ + 4); ctx.closePath(); };
        if (S) {
          const g = ctx.createLinearGradient(0, HZ, 0, y + h);
          g.addColorStop(0, css(mix(mix(bot, '#7fb6c6', 0.5), '#0b1626', n * 0.75)));
          g.addColorStop(1, css(mix('#3f7f96', '#081320', n * 0.8)));
          // kıyılar
          ctx.save(); ctx.translate(-4, 0); ctx.fillStyle = haze(win ? '#c9d2d8' : '#8a7a5a', 0.2); path(); ctx.fill(); ctx.restore();
          ctx.fillStyle = g; path(); ctx.fill();
        }
        if (D) {
          ctx.save(); path(); ctx.clip();
          ctx.fillStyle = `rgba(255,255,255,${0.25 * (1 - n * 0.6)})`;
          for (let i = 0; i < 12; i++) { const k = R(i + 9), yy = HZ + 6 + ((k + t * 0.02) % 1) ** 2 * (y + h - HZ); ctx.fillRect(x + w * (0.3 + R(i) * 0.25), yy, 3 + k * 10, 1.2); }
          ctx.restore();
        }
        break;
      }
      case 'forest': {
        for (let i = 0; i < 16; i++) pine(x + R(i + 3) * w, HZ + 6 + R(i + 40) * 6, 0.35 + R(i + 7) * 0.2, '#3f6b4a', 0.3);
        for (let i = 0; i < 18; i++) pine(x + R(i + 93) * w, HZ + 12 + R(i + 140) * (water ? WT - HZ - 14 : 24), 0.5 + R(i + 107) * 0.45, i % 2 ? '#3f6b4a' : '#2f5a3e', 0.08 + R(i) * 0.12);
        break;
      }
      case 'tea': {
        for (let r = 0; r < 7; r++) {
          ctx.fillStyle = haze(r % 2 ? '#5d9a4e' : '#4c8a42', 0.25 - r * 0.03);
          ctx.beginPath();
          const yy = HZ + 4 + r * 14;
          ctx.ellipse(x + w * 0.5, yy + 40, w * 0.7, 46, 0, Math.PI * 1.05, Math.PI * 1.95);
          ctx.lineTo(x + w, yy + 44); ctx.lineTo(x, yy + 44);
          ctx.fill();
          // çay sırası dokusu
          ctx.fillStyle = `rgba(255,255,255,${0.08 * (1 - n)})`;
          for (let k = 0; k < 18; k++) { ctx.beginPath(); ctx.arc(x + (k + (r % 2) * 0.5) / 18 * w, yy + 6, 3 + r * 0.6, Math.PI, 0); ctx.fill(); }
        }
        break;
      }
      case 'orchard': case 'vineyard': case 'flowers': {
        const fc = tk.k === 'flowers' ? (tk.arg === 'red' ? '#e0483c' : '#f08bb0') : tk.k === 'orchard' ? '#f2a640' : '#7a4a8a';
        for (let i = 0; i < 30; i++) {
          const k = R(i + 80), px = x + R(i + 60) * w, py = water ? HZ + 6 + k * (WT - HZ - 10) : HZ + 14 + k * k * (y + h - HZ - 20);
          const s = 0.6 + k * 0.9;
          if (tk.k === 'orchard') tree(px, py, s * 0.8, '#5d8a4a');
          if (tk.k === 'vineyard') { ctx.fillStyle = dark('#4f7a3a'); ctx.fillRect(px - 10 * s, py - 4 * s, 20 * s, 4 * s); }
          if (win && tk.k !== 'flowers') continue;
          ctx.fillStyle = dark(fc, 0.7);
          for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(px + (R(i + j) - 0.5) * 12 * s, py - (tk.k === 'orchard' ? 14 * s : 0) + (R(i + j + 5) - 0.5) * 8 * s, 1.8 * s, 0, TAU); ctx.fill(); }
        }
        break;
      }
      case 'palms': {
        for (const pu of [0.06, 0.92, 0.84]) {
          const px = x + pu * w, py = y + h;
          ctx.fillStyle = dark('#d9c08e', 0.8);
          ctx.beginPath(); ctx.ellipse(px, py, 46, 14, 0, Math.PI, 0); ctx.fill();
          ctx.strokeStyle = dark('#7a5a3a');
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 8, py - 60, px + 2, py - 110); ctx.stroke();
          ctx.strokeStyle = dark('#5a4028'); ctx.lineWidth = 1;
          for (let k = 0; k < 10; k++) { const yy = py - 10 - k * 10; ctx.beginPath(); ctx.moveTo(px - 2, yy); ctx.lineTo(px + 6, yy - 2); ctx.stroke(); }
          for (let k = 0; k < 7; k++) {
            ctx.save(); ctx.translate(px + 2, py - 110); ctx.rotate(-Math.PI / 2 + (k - 3) * 0.5);
            ctx.fillStyle = dark(k % 2 ? '#3f7a4a' : '#2f6a3e');
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(16, -8, 34, 4); ctx.quadraticCurveTo(16, 2, 0, 0); ctx.fill(); ctx.restore();
          }
        }
        break;
      }
      case 'island': {
        ctx.fillStyle = haze('#5f7a5a', 0.35);
        const IY = water ? WT + (y + h - WT) * 0.3 : HZ + 2;
        ctx.beginPath(); ctx.ellipse(X, IY, w * 0.11, 16, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = `rgba(0,0,0,${shA * 0.6})`;
        ctx.beginPath(); ctx.ellipse(X + sd * w * 0.04, IY, w * 0.07, 12, 0, Math.PI, 0); ctx.fill();
        for (let k = 0; k < 5; k++) tree(X - w * 0.07 + k * w * 0.035, IY - 6 - Math.sin(k / 4 * Math.PI) * 8, 0.45, '#4d7a44');
        ctx.fillStyle = haze('#efe6d6', 0.3);
        ctx.fillRect(X - 6, IY - 24, 12, 10);
        ctx.fillStyle = haze('#b5543c', 0.3);
        tri(X - 9, IY - 24, X, IY - 32, X + 9, IY - 24);
        break;
      }
      case 'city': {
        const st = tk.arg || 'anadolu';
        if (S) drawCity(st);
        if (D && (st === 'alpine' || (st === 'karadeniz' && win))) {
          // bacalardan yükselen duman
          for (let i = 0; i < 5; i++) {
            const cx = x + (0.1 + i * 0.2 + (R(i + 300) - 0.5) * 0.08) * w, cy = (water ? WT : HZ + 30) - 40;
            for (let k = 0; k < 5; k++) {
              const ph = (t * 0.12 + k / 5 + R(i)) % 1;
              ctx.fillStyle = `rgba(235,240,245,${(1 - ph) * 0.35 * (1 - n * 0.5)})`;
              ctx.beginPath(); ctx.arc(cx + Math.sin(t * 0.6 + k + i) * 4 + ph * 14 * -sd, cy - ph * 46, 3 + ph * 7, 0, TAU); ctx.fill();
            }
          }
        }
        break;
      }
      case 'mosque': {
        const nm = +(tk.arg || 2), s = 1.15, base = HZ + 18, col = haze('#a9a6a0', 0.2);
        ctx.fillStyle = col;
        ctx.fillRect(X - 44 * s, base - 26 * s, 88 * s, 30 * s);
        dome(X, base - 26 * s, 26 * s, col);
        dome(X - 30 * s, base - 22 * s, 13 * s, col);
        dome(X + 30 * s, base - 22 * s, 13 * s, col);
        ctx.fillRect(X - 1.2, base - 60 * s, 2.4, 9);
        const offs = nm >= 6 ? [-56, 56, -70, 70, -84, 84] : nm >= 4 ? [-56, 56, -72, 72] : nm >= 2 ? [-56, 56] : [-56];
        offs.forEach((dx, i) => minaret(X + dx * s, base, (i < 2 ? 82 : 70) * s, col));
        if (litA) { ctx.fillStyle = `rgba(255,220,150,${litA * 0.55})`; ctx.fillRect(X - 38 * s, base - 12 * s, 76 * s, 2); dome(X, base - 26 * s, 26 * s, `rgba(255,214,150,${litA * 0.25})`); }
        break;
      }
      case 'twin': {
        const base = HZ + 18, col = haze('#b79a7a', 0.15);
        ctx.fillStyle = col;
        ctx.fillRect(X - 28, base - 30, 56, 34);
        ctx.beginPath(); ctx.moveTo(X - 10, base - 30); ctx.lineTo(X - 10, base - 6); ctx.arc(X, base - 6, 10, Math.PI, 0); ctx.lineTo(X + 10, base - 30); ctx.fillStyle = dark('#6a4a35'); ctx.fill();
        for (const dx of [-22, 22]) { ctx.fillStyle = col; ctx.fillRect(X + dx - 4, base - 92, 8, 62); ctx.fillStyle = dark('#4a7a8a', 0.7); ctx.fillRect(X + dx - 4, base - 80, 8, 4); ctx.fillStyle = col; tri(X + dx - 5, base - 92, X + dx, base - 108, X + dx + 5, base - 92); }
        break;
      }
      case 'dome': {
        const base = HZ + 18;
        if (tk.arg === 'green') {
          ctx.fillStyle = haze('#e9dcc2', 0.15);
          ctx.fillRect(X - 30, base - 30, 60, 34);
          ctx.fillStyle = dark('#3fa58a', 0.7);
          ctx.fillRect(X - 8, base - 70, 16, 40);
          tri(X - 12, base - 70, X, base - 104, X + 12, base - 70);
          for (let k = 0; k < 4; k++) { ctx.fillStyle = dark('#2f8a72', 0.7); ctx.fillRect(X - 7 + k * 4, base - 68, 1.5, 36); }
        } else if (tk.arg === 'hagia') {
          const col = haze('#d9a7a0', 0.2);
          ctx.fillStyle = col;
          ctx.fillRect(X - 46, base - 34, 92, 38);
          dome(X, base - 34, 28, col);
          dome(X - 34, base - 30, 14, col); dome(X + 34, base - 30, 14, col);
          for (const dx of [-58, 58]) minaret(X + dx, base, 74, haze('#e6e1d8', 0.2));
        } else {
          ctx.fillStyle = haze('#b7a27f', 0.15);
          ctx.fillRect(X - 16, base - 40, 32, 44);
          tri(X - 20, base - 40, X, base - 66, X + 20, base - 40);
        }
        break;
      }
      case 'castle': case 'walls': {
        const base = HZ + (tk.k === 'walls' ? 34 : 10), col = haze('#b39a78', 0.2), cw = tk.k === 'walls' ? w * 0.9 : 120;
        const cx0 = tk.k === 'walls' ? x + w * 0.05 : X - cw / 2;
        if (tk.k === 'castle') { ctx.fillStyle = haze('#8a7a5a', 0.25); ctx.beginPath(); ctx.ellipse(X, base + 8, 90, 26, 0, Math.PI, 0); ctx.fill(); }
        ctx.fillStyle = col;
        ctx.fillRect(cx0, base - 28, cw, 30);
        for (let k = 0; k <= cw; k += 10) ctx.fillRect(cx0 + k, base - 34, 6, 7);
        const towers = tk.k === 'walls' ? 6 : 3;
        for (let k = 0; k < towers; k++) {
          const tx = cx0 + (k / (towers - 1)) * cw - 10;
          ctx.fillStyle = col;
          ctx.fillRect(tx, base - 46, 20, 48);
          for (let j = 0; j < 3; j++) ctx.fillRect(tx - 2 + j * 8, base - 52, 6, 7);
          if (litA) { ctx.fillStyle = `rgba(255,200,120,${litA * 0.5})`; ctx.fillRect(tx + 8, base - 36, 4, 6); }
        }
        if (litA) { ctx.fillStyle = `rgba(255,200,120,${litA * 0.18})`; ctx.fillRect(cx0, base - 28, cw, 30); }
        break;
      }
      case 'rock': {
        ctx.fillStyle = haze('#7a6a5a', 0.2);
        ctx.beginPath(); ctx.moveTo(X - 70, HZ + 20); ctx.lineTo(X - 40, HZ - 70); ctx.lineTo(X + 10, HZ - 96); ctx.lineTo(X + 50, HZ - 60); ctx.lineTo(X + 70, HZ + 20); ctx.fill();
        break;
      }
      case 'minaret': {
        const base = HZ + 22;
        ctx.fillStyle = haze('#b5543c', 0.15);
        ctx.fillRect(X - 7, base - 100, 14, 100);
        for (let k = 0; k < 6; k++) { ctx.fillStyle = dark('#8a3a2a', 0.7); ctx.fillRect(X - 6 + k * 2.4, base - 96, 1, 92); }
        ctx.fillStyle = haze('#8a8f98', 0.15);
        tri(X - 8, base - 100, X, base - 122, X + 8, base - 100);
        break;
      }
      case 'columns': {
        const base = HZ + 30, col = haze('#e2d6c0', 0.15);
        ctx.fillStyle = col;
        const nc = tk.arg === 'two' ? 2 : 6;
        for (let k = 0; k < nc; k++) { const cx = X - (nc - 1) * 11 + k * 22; ctx.fillRect(cx - 4, base - 64 - (k % 3 === 1 ? 0 : 0), 8, 64); ctx.fillRect(cx - 6, base - 68, 12, 5); }
        if (nc > 2) ctx.fillRect(X - (nc - 1) * 11 - 8, base - 74, (nc - 1) * 22 + 16, 7);
        ctx.fillRect(X - (nc - 1) * 11 - 10, base, (nc - 1) * 22 + 20, 5);
        break;
      }
      case 'heads': {
        const base = HZ + 30;
        ctx.fillStyle = haze('#a89074', 0.2);
        tri(X - 120, base, X, HZ - 70, X + 120, base);
        for (let k = 0; k < 4; k++) {
          const hx = X - 66 + k * 44, hy = base - 6;
          ctx.fillStyle = dark('#c9ad86', 0.75);
          ctx.beginPath(); ctx.ellipse(hx, hy - 16, 13, 17, 0, 0, TAU); ctx.fill();
          if (k % 2 === 0) { ctx.fillStyle = dark('#b89a72', 0.75); tri(hx - 13, hy - 24, hx, hy - 50, hx + 13, hy - 24); }
          ctx.fillStyle = dark('#8a7458', 0.75); ctx.fillRect(hx - 5, hy - 18, 3, 2); ctx.fillRect(hx + 2, hy - 18, 3, 2);
        }
        break;
      }
      case 'travertine': {
        for (let r = 0; r < 6; r++) {
          const yy = HZ + 6 + r * 16;
          ctx.fillStyle = css(mix('#f6f8f8', '#1c2430', n * 0.82));
          ctx.beginPath(); ctx.moveTo(x, yy); for (let i = 0; i <= 12; i++) ctx.quadraticCurveTo(x + (i - 0.5) / 12 * w, yy + 9, x + (i / 12) * w, yy); ctx.lineTo(x + w, yy + 16); ctx.lineTo(x, yy + 16); ctx.fill();
          ctx.fillStyle = css(mix('#8fd6e6', '#12303a', n * 0.82));
          for (let i = 0; i < 12; i++) if (R(i + r * 13) < 0.6) { ctx.beginPath(); ctx.ellipse(x + (i + 0.5) / 12 * w, yy + 5, w / 30, 3, 0, 0, TAU); ctx.fill(); }
        }
        break;
      }
      case 'arch': {
        const nA = +(tk.arg || 3), base = y + h * 0.84, bw = Math.min(w * 0.9, nA * 46);
        ctx.fillStyle = haze('#b8a080', 0.1);
        ctx.fillRect(X - bw / 2, base - 34, bw, 12);
        for (let k = 0; k < nA; k++) {
          const ax = X - bw / 2 + (k + 0.5) * (bw / nA), r = bw / nA / 2 - 3;
          ctx.fillRect(ax - r - 3, base - 22, 6, 30);
          ctx.beginPath(); ctx.arc(ax, base - 22, r + 3, Math.PI, 0); ctx.arc(ax, base - 22, r, 0, Math.PI, true); ctx.fill();
        }
        ctx.fillRect(X + bw / 2 - 3, base - 22, 6, 30);
        break;
      }
      case 'galata': {
        const base = HZ + 16, col = haze('#c9b89a', 0.15);
        ctx.fillStyle = col;
        ctx.fillRect(X - 14, base - 110, 28, 110);
        ctx.fillRect(X - 17, base - 114, 34, 6);
        ctx.fillStyle = dark('#5a6a7a', 0.7);
        tri(X - 16, base - 114, X, base - 150, X + 16, base - 114);
        ctx.fillStyle = litA ? `rgba(255,220,150,${litA})` : dark('#3a4a5a');
        for (let k = 0; k < 4; k++) ctx.fillRect(X - 11 + k * 7, base - 106, 3, 7);
        break;
      }
      case 'maiden': {
        const base = WT + 26, col = css(mix('#f2ede2', '#1e2430', n * 0.78));
        ctx.fillStyle = haze('#8a8070', 0.2);
        ctx.beginPath(); ctx.ellipse(X, base, 40, 9, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = col;
        ctx.fillRect(X - 28, base - 22, 56, 22);
        ctx.fillRect(X - 8, base - 70, 16, 50);
        ctx.fillStyle = dark('#7a8a98', 0.6);
        tri(X - 10, base - 70, X, base - 92, X + 10, base - 70);
        if (litA) { ctx.fillStyle = `rgba(255,214,140,${litA})`; ctx.fillRect(X - 4, base - 62, 8, 6); ctx.fillRect(X - 20, base - 14, 40, 3); }
        break;
      }
      case 'seacastle': {
        const base = WT + 24, col = haze('#c9b48e', 0.15);
        ctx.fillStyle = col;
        ctx.fillRect(X - 50, base - 26, 100, 26);
        for (let k = -50; k <= 50; k += 10) ctx.fillRect(X + k - 3, base - 32, 6, 7);
        for (const dx of [-50, 0, 50]) { ctx.fillRect(X + dx - 9, base - 46, 18, 46); }
        break;
      }
      case 'horse': {
        const base = water ? WT + 2 : y + h * 0.9, col = dark('#8a5a34', 0.7);
        ctx.fillStyle = col;
        ctx.fillRect(X - 34, base - 70, 70, 26);
        ctx.fillRect(X - 30, base - 44, 6, 44); ctx.fillRect(X - 14, base - 44, 6, 44); ctx.fillRect(X + 10, base - 44, 6, 44); ctx.fillRect(X + 26, base - 44, 6, 44);
        ctx.beginPath(); ctx.moveTo(X + 30, base - 66); ctx.lineTo(X + 44, base - 112); ctx.lineTo(X + 62, base - 108); ctx.lineTo(X + 56, base - 96); ctx.lineTo(X + 46, base - 92); ctx.lineTo(X + 40, base - 66); ctx.fill();
        ctx.fillStyle = dark('#5a3a24', 0.7);
        ctx.fillRect(X - 40, base - 2, 80, 6);
        ctx.fillRect(X - 20, base - 64, 30, 2);
        break;
      }
      case 'mausoleum': {
        const base = HZ + 12, col = haze('#dccfb4', 0.2);
        ctx.fillStyle = haze('#9aa86a', 0.3);
        ctx.beginPath(); ctx.ellipse(X, base + 6, 110, 20, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = col;
        ctx.fillRect(X - 52, base - 10, 104, 10);
        ctx.fillRect(X - 46, base - 44, 92, 6);
        for (let k = 0; k < 9; k++) ctx.fillRect(X - 44 + k * 11, base - 38, 5, 28);
        ctx.fillRect(X - 40, base - 50, 80, 6);
        if (litA) { ctx.fillStyle = `rgba(255,236,200,${litA * 0.4})`; ctx.fillRect(X - 46, base - 44, 92, 34); }
        break;
      }
      case 'statue': {
        const base = HZ + 30;
        ctx.fillStyle = haze('#cfc8bc', 0.15);
        ctx.fillRect(X - 14, base - 30, 28, 30);
        ctx.fillStyle = dark('#4a5a4a', 0.6);
        ctx.fillRect(X - 6, base - 62, 12, 32);
        ctx.beginPath(); ctx.arc(X, base - 68, 6, 0, TAU); ctx.fill();
        tri(X - 18, base - 48, X - 6, base - 60, X - 4, base - 44);
        break;
      }
      case 'gondola': {
        const by = y + h * 0.88;
        ctx.fillStyle = dark('#1a1a1a', 0.3);
        ctx.beginPath(); ctx.moveTo(X - 40, by - 6); ctx.quadraticCurveTo(X, by + 8, X + 44, by - 10); ctx.lineTo(X + 40, by - 2); ctx.quadraticCurveTo(X, by + 12, X - 36, by); ctx.fill();
        ctx.fillRect(X + 18, by - 36, 2, 32);
        break;
      }
      case 'canal': {
        for (const side of [0, 1]) {
          for (let k = 0; k < 4; k++) {
            const bx = side ? x + w * 0.66 + k * w * 0.09 : x + k * w * 0.09, bh = 80 + R(k + side * 5) * 60;
            ctx.fillStyle = dark(['#e2a98a', '#f0d6a8', '#c97a62', '#ead9c0'][k], 0.8);
            ctx.fillRect(bx, HZ + 40 - bh, w * 0.09, bh + 60);
            ctx.fillStyle = dark('#5a4a3a', 0.7);
            for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.arc(bx + w * 0.045, HZ + 30 - bh + 22 + r * 24, 4, Math.PI, 0); ctx.fill(); ctx.fillRect(bx + w * 0.045 - 4, HZ + 30 - bh + 22 + r * 24, 8, 8); }
            lights(bx, HZ + 40 - bh, w * 0.09, bh, k * 7 + side, 2, 3);
          }
        }
        break;
      }
      case 'bluedome': {
        const base = HZ + 4;
        ctx.fillStyle = css(mix('#fbfaf5', '#1e2430', n * 0.78));
        ctx.fillRect(X - 26, base - 30, 52, 34);
        dome(X, base - 30, 20, css(mix('#2f6fd0', '#0c1626', n * 0.78)));
        ctx.fillStyle = css(mix('#fbfaf5', '#1e2430', n * 0.78));
        ctx.fillRect(X - 2, base - 62, 4, 12); ctx.fillRect(X - 6, base - 58, 12, 3);
        break;
      }
      case 'pagoda': {
        const base = HZ + 26, col = dark('#9a3a2a', 0.7);
        for (let k = 0; k < 5; k++) {
          const yy = base - k * 26, ww = 40 - k * 6;
          ctx.fillStyle = dark('#3a2a24', 0.7);
          ctx.beginPath(); ctx.moveTo(X - ww - 10, yy - 14); ctx.quadraticCurveTo(X, yy - 22, X + ww + 10, yy - 14); ctx.lineTo(X + ww, yy - 10); ctx.lineTo(X - ww, yy - 10); ctx.fill();
          ctx.fillStyle = col;
          ctx.fillRect(X - ww * 0.7, yy - 10, ww * 1.4, 12);
        }
        ctx.fillStyle = dark('#c9a25a', 0.6); ctx.fillRect(X - 1.5, base - 160, 3, 36);
        break;
      }
      case 'bigclock': {
        const base = HZ + 30, col = haze('#c9b48e', 0.15);
        ctx.fillStyle = col;
        ctx.fillRect(X - 13, base - 150, 26, 150);
        ctx.fillRect(X - 16, base - 120, 32, 30);
        tri(X - 16, base - 150, X, base - 186, X + 16, base - 150);
        ctx.fillStyle = n > 0.3 ? `rgba(255,236,180,${0.7 + n * 0.3})` : '#f4efe2';
        ctx.beginPath(); ctx.arc(X, base - 105, 11, 0, TAU); ctx.fill();
        ctx.fillStyle = haze('#a8a49a', 0.25);
        ctx.fillRect(x, base - 40, X - x - 20, 40);
        for (let k = 0; k < 8; k++) tri(x + k * 24, base - 40, x + k * 24 + 6, base - 56, x + k * 24 + 12, base - 40);
        break;
      }
      case 'pyramids': {
        for (const [pu, s] of [[0.3, 1], [0.62, 0.8], [0.82, 0.55]]) {
          const px = x + pu * w, ph = 120 * s, base = HZ + 20;
          ctx.fillStyle = haze('#d9b47a', 0.15);
          tri(px - ph, base, px, base - ph, px + ph, base);
          ctx.fillStyle = dark('#b8925a', 0.75);
          tri(px, base - ph, px + ph, base, px + ph * 0.35, base);
        }
        break;
      }
      case 'chalet': {
        const base = water ? WT : y + h * 0.9;
        ctx.fillStyle = dark('#8a5a3a', 0.75);
        ctx.fillRect(X - 40, base - 44, 80, 44);
        ctx.fillStyle = dark('#5a3a24', 0.75);
        tri(X - 54, base - 42, X, base - 82, X + 54, base - 42);
        if (env.winter) { ctx.fillStyle = css(mix('#f4f8fc', '#8a98b0', n * 0.6)); tri(X - 54, base - 42, X, base - 82, X + 54, base - 42); ctx.fillStyle = dark('#5a3a24', 0.75); tri(X - 46, base - 40, X, base - 74, X + 46, base - 40); }
        ctx.fillStyle = litA ? `rgba(255,205,130,${litA})` : dark('#cfe0ea', 0.6);
        ctx.fillRect(X - 28, base - 34, 14, 14); ctx.fillRect(X + 14, base - 34, 14, 14);
        break;
      }
      case 'cliffmon': {
        ctx.fillStyle = haze('#5a6a5a', 0.15);
        ctx.beginPath(); ctx.moveTo(X - 70, y + h); ctx.lineTo(X - 50, HZ - 120); ctx.lineTo(X + 40, HZ - 140); ctx.lineTo(X + 80, y + h); ctx.fill();
        ctx.fillStyle = haze('#e9dccb', 0.1);
        for (let k = 0; k < 5; k++) ctx.fillRect(X - 40 + k * 16, HZ - 60 - (k % 2) * 10, 14, 30 + (k % 2) * 10);
        ctx.fillStyle = dark('#6a4a35', 0.7);
        for (let k = 0; k < 5; k++) ctx.fillRect(X - 40 + k * 16, HZ - 64 - (k % 2) * 10, 14, 4);
        break;
      }
      case 'chimneys': {
        const base = y + h - 6;
        [[0.12, 70, 0.9], [0.3, 100, 1.1], [0.52, 64, 0.8], [0.7, 92, 1], [0.88, 76, 0.9]].forEach(([cu, hh, s]) => {
          const cx = x + cu * w;
          ctx.fillStyle = css(mix('#e2c49c', '#2b2326', n * 0.8));
          ctx.beginPath(); ctx.moveTo(cx - 20 * s, base); ctx.quadraticCurveTo(cx - 10 * s, base - hh * 0.6, cx - 7 * s, base - hh); ctx.lineTo(cx + 7 * s, base - hh); ctx.quadraticCurveTo(cx + 10 * s, base - hh * 0.6, cx + 20 * s, base); ctx.fill();
          ctx.fillStyle = css(mix('#8a6a54', '#1a1416', n * 0.8));
          ctx.beginPath(); ctx.ellipse(cx, base - hh, 12 * s, 7 * s, 0, Math.PI, 0); ctx.fill();
        });
        break;
      }
      case 'eiffel': {
        if (!S) break;
        const base = HZ + 34, H = 200, col = haze('#7a6a58', 0.12);
        ctx.fillStyle = col;
        // kavisli bacaklar (iki ayrı ayak) ve gövde
        for (const d of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(X + d * 46, base); ctx.quadraticCurveTo(X + d * 22, base - 50, X + d * 12, base - 60);
          ctx.lineTo(X + d * 2, base - 60); ctx.quadraticCurveTo(X + d * 14, base - 30, X + d * 32, base);
          ctx.closePath(); ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(X - 13, base - 58); ctx.quadraticCurveTo(X - 8, base - H * 0.6, X - 3, base - H); ctx.lineTo(X + 3, base - H); ctx.quadraticCurveTo(X + 8, base - H * 0.6, X + 13, base - 58); ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(10,15,30,${shA})`;
        ctx.beginPath(); ctx.moveTo(X, base - 58); ctx.lineTo(X + 13 * sd, base - 58); ctx.quadraticCurveTo(X + 8 * sd, base - H * 0.6, X + 3 * sd, base - H); ctx.lineTo(X, base - H); ctx.fill();
        // platformlar
        ctx.fillStyle = col;
        ctx.fillRect(X - 26, base - 58, 52, 4);
        ctx.fillRect(X - 13, base - H * 0.55 - 2, 26, 3);
        ctx.fillRect(X - 5, base - H * 0.88, 10, 3);
        ctx.fillRect(X - 1, base - H - 14, 2, 14);
        // kafes dokusu
        ctx.strokeStyle = `rgba(255,255,255,${0.16 * (1 - n)})`; ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (let k = 0; k < 14; k++) { const yy = base - 60 - k * 9.5, hw = 9 + (14 - k) * 0.9; ctx.moveTo(X - hw, yy); ctx.lineTo(X + hw, yy - 9); ctx.moveTo(X + hw, yy); ctx.lineTo(X - hw, yy - 9); }
        ctx.stroke();
        if (litA) { ctx.fillStyle = `rgba(255,214,120,${litA * 0.55})`; for (let k = 0; k < 40; k++) { const f = k / 40, yy = base - f * H, hw = 4 + (1 - f) ** 2.2 * 40; ctx.fillRect(X + (R(k) - 0.5) * hw * 2, yy, 1.6, 1.6); } }
        break;
      }
      case 'clock': {
        const base = HZ + 22, col = haze(tk.arg === 'stone' ? '#c9b48e' : '#e9dcc8', 0.15);
        if (S) {
          ctx.fillStyle = col;
          ctx.fillRect(X - 10, base - 96, 20, 96);
          ctx.fillRect(X - 13, base - 100, 26, 6);
          sideShade(X - 10, base - 96, 20, 96, 0.35);
          ctx.fillStyle = dark('#a8483a', 0.7);
          tri(X - 13, base - 100, X, base - 122, X + 13, base - 100);
          ctx.fillStyle = dark('#6a4a35', 0.6);
          for (let k = 0; k < 3; k++) ctx.fillRect(X - 3, base - 60 + k * 16, 6, 9);
        }
        if (D) {
          ctx.fillStyle = n > 0.3 ? `rgba(255,236,180,${0.6 + n * 0.4})` : '#fbf7ee';
          ctx.beginPath(); ctx.arc(X, base - 82, 7, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#333'; ctx.lineWidth = 1.2;
          const d = env.date || new Date(), hr = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * TAU, mn = d.getMinutes() / 60 * TAU;
          ctx.beginPath(); ctx.moveTo(X, base - 82); ctx.lineTo(X + Math.sin(hr) * 4, base - 82 - Math.cos(hr) * 4); ctx.moveTo(X, base - 82); ctx.lineTo(X + Math.sin(mn) * 6, base - 82 - Math.cos(mn) * 6); ctx.stroke();
        }
        break;
      }
      case 'bridge': {
        const by = HZ + 12, tx1 = x + w * 0.18, tx2 = x + w * 0.82;
        if (S) {
          ctx.strokeStyle = haze('#9aa3ad', 0.2);
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x - 10, by); ctx.lineTo(x + w + 10, by); ctx.stroke();
          ctx.lineWidth = 4;
          for (const tx of [tx1, tx2]) { ctx.beginPath(); ctx.moveTo(tx, by + 14); ctx.lineTo(tx, by - 56); ctx.stroke(); }
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(x - 10, by - 10); ctx.lineTo(tx1, by - 56); ctx.quadraticCurveTo((tx1 + tx2) / 2, by + 6, tx2, by - 56); ctx.lineTo(x + w + 10, by - 10); ctx.stroke();
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          const A = by - 56, C = by + 6;
          for (let k = 1; k < 16; k++) { const s = k / 16, px = tx1 + (tx2 - tx1) * s, cy = A + 2 * (1 - s) * s * (C - A); ctx.moveTo(px, by); ctx.lineTo(px, cy); }
          ctx.stroke();
        }
        if (D && litA) { for (let k = 0; k < 30; k++) { const ph = (k / 30 + t * 0.02) % 1; ctx.fillStyle = `hsla(${(k * 12 + t * 20) % 360},80%,70%,${litA * 0.7})`; ctx.fillRect(x + ph * w, by - 2, 2, 2); } }
        break;
      }
      case 'tvtower': {
        const base = HZ + 20, col = haze('#c9ccd0', 0.15);
        if (S) {
          ctx.fillStyle = col;
          ctx.fillRect(X - 5, base - 130, 10, 130);
          sideShade(X - 5, base - 130, 10, 130, 0.4);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(X, base - 132, 13, 0, TAU); ctx.fill();
          ctx.fillRect(X - 1, base - 166, 2, 22);
          if (litA) { ctx.fillStyle = `rgba(255,220,150,${litA})`; ctx.fillRect(X - 12, base - 134, 24, 3); }
        }
        if (D && litA) { ctx.fillStyle = `rgba(255,70,70,${litA * (Math.sin(t * 3) > 0 ? 1 : 0.3)})`; ctx.fillRect(X - 1.5, base - 168, 3, 3); }
        break;
      }
      case 'lighthouse': {
        const base = HZ + 30;
        if (S) {
          ctx.fillStyle = css(mix('#f4f1ea', '#2a2e38', n * 0.72));
          ctx.beginPath(); ctx.moveTo(X - 10, base); ctx.lineTo(X - 6, base - 74); ctx.lineTo(X + 6, base - 74); ctx.lineTo(X + 10, base); ctx.fill();
          ctx.fillStyle = dark('#c0392b', 0.6);
          ctx.fillRect(X - 9, base - 24, 18, 7); ctx.fillRect(X - 7, base - 52, 14, 7);
          ctx.fillStyle = `rgba(10,15,30,${shA})`;
          ctx.beginPath(); ctx.moveTo(X, base); ctx.lineTo(X, base - 74); ctx.lineTo(X + 6 * sd, base - 74); ctx.lineTo(X + 10 * sd, base); ctx.fill();
          ctx.fillStyle = dark('#3a3a3a', 0.5); ctx.fillRect(X - 7, base - 76, 14, 3); tri(X - 7, base - 86, X, base - 94, X + 7, base - 86);
          ctx.fillStyle = n > 0.3 ? '#fff2b0' : '#e8e2cf'; ctx.fillRect(X - 5, base - 86, 10, 10);
        }
        if (D && litA) { const a = Math.sin(t * 0.9); ctx.fillStyle = `rgba(255,245,190,${litA * 0.22})`; tri(X, base - 81, X + a * 240, base - 105, X + a * 240, base - 57); }
        break;
      }
      case 'boats': {
        if (!D) break;
        for (let k = 0; k < 3; k++) {
          const bx = x + ((R(k + 30) + t * 0.006 * (k + 1)) % 1.1) * w, by = WT + 12 + k * 16 + Math.sin(t * 1.2 + k) * 1.2, s = 0.8 + k * 0.25;
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(bx - 12 * s, by + 6 * s, 24 * s, 2);
          ctx.fillStyle = dark(['#e85d4a', '#3f7bd9', '#f4f1ea'][k], 0.6);
          ctx.beginPath(); ctx.moveTo(bx - 14 * s, by); ctx.lineTo(bx + 14 * s, by); ctx.lineTo(bx + 10 * s, by + 6 * s); ctx.lineTo(bx - 10 * s, by + 6 * s); ctx.fill();
          ctx.fillStyle = dark('#ffffff', 0.6);
          if (k % 2 === 0) { tri(bx, by - 22 * s, bx, by - 2, bx + 12 * s, by - 2); ctx.fillStyle = dark('#e9e2d2', 0.6); tri(bx - 1, by - 18 * s, bx - 1, by - 2, bx - 8 * s, by - 2); }
          else { ctx.fillRect(bx - 5 * s, by - 7 * s, 10 * s, 7 * s); ctx.fillStyle = dark('#3a3a3a', 0.5); ctx.fillRect(bx - 1, by - 12 * s, 2, 5 * s); }
          if (litA) { ctx.fillStyle = `rgba(255,220,150,${litA})`; ctx.fillRect(bx - 1, by - 4, 2, 2); }
        }
        break;
      }
      case 'cherry': {
        if (S) for (let k = 0; k < 3; k++) {
          const cx = x + [0.08, 0.9, 0.78][k] * w, cy = y + h * 0.84;
          ctx.strokeStyle = dark('#4a3028', 0.6); ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(cx, y + h); ctx.quadraticCurveTo(cx + 10, cy, cx - 6, cy - 40); ctx.stroke();
          for (let j = 0; j < 11; j++) {
            ctx.fillStyle = css(mix(j % 3 ? '#f6c1d2' : '#f9d6e2', '#2a1c26', n * 0.78));
            ctx.beginPath(); ctx.arc(cx - 6 + (R(j + k * 9) - 0.5) * 60, cy - 46 + (R(j + 4 + k) - 0.5) * 34, 12 + R(j) * 5, 0, TAU); ctx.fill();
          }
        }
        if (D) {
          ctx.fillStyle = css(mix('#fbd4e0', '#2a1c26', n * 0.78));
          for (let j = 0; j < 10; j++) { const ph = (t * 0.05 + R(j)) % 1; ctx.fillRect(x + ((R(j + 3) + ph * 0.3) % 1) * w, y + ph * h, 3, 2); }
        }
        break;
      }
      case 'waterfall': {
        if (S) {
          ctx.fillStyle = haze('#5a6a5a', 0.15);
          ctx.fillRect(X - 50, HZ - 60, 100, h);
          const g = ctx.createLinearGradient(0, HZ - 60, 0, y + h);
          g.addColorStop(0, css(mix('#dff3f8', '#26303c', n * 0.8)));
          g.addColorStop(1, css(mix('#a9d8e6', '#18222e', n * 0.8)));
          ctx.fillStyle = g;
          ctx.fillRect(X - 14, HZ - 60, 28, h);
        }
        if (D) {
          ctx.fillStyle = `rgba(255,255,255,${0.5 - n * 0.35})`;
          for (let k = 0; k < 6; k++) ctx.fillRect(X - 12 + k * 5, HZ - 60 + ((t * 80 + k * 30) % 120), 2, 14);
        }
        break;
      }
      case 'pool': {
        if (S) { ctx.fillStyle = css(mix('#5fa6a0', '#0d2a2a', n * 0.7)); ctx.fillRect(x + w * 0.1, y + h * 0.84, w * 0.8, h * 0.16); }
        if (D) {
          ctx.fillStyle = 'rgba(255,190,110,0.7)';
          for (let k = 0; k < 6; k++) { const fx = x + w * (0.15 + ((R(k) + t * 0.01) % 0.7)), fy = y + h * (0.88 + R(k + 3) * 0.08); ctx.beginPath(); ctx.ellipse(fx, fy, 5, 2, 0, 0, TAU); ctx.fill(); }
        }
        break;
      }
      case 'storks': {
        if (!D || n > 0.5) break;
        ctx.strokeStyle = 'rgba(40,40,50,0.7)';
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 4; k++) {
          const gx = x + ((R(k + 70) + t * 0.015 * (1 + k * 0.2)) % 1) * w, gy = y + h * (0.18 + k * 0.06) + Math.sin(t + k) * 5, fl = Math.sin(t * 4 + k) * 4;
          ctx.beginPath(); ctx.moveTo(gx - 9, gy - fl); ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy); ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 9, gy - fl); ctx.stroke();
        }
        break;
      }
      case 'balloons': {
        if (!D) break;
        const show = env.hour > 5.5 && env.hour < 11 ? 1 : n < 0.3 ? 0.5 : 0;
        const cols = [['#e85d4a', '#f6c65b'], ['#4aa3df', '#ffffff'], ['#f08bb0', '#ffe08a'], ['#7bc67b', '#f6c65b']];
        for (let i = 0; i < 4; i++) {
          if (R(i + 40) > show + 0.05) continue;
          const bx = x + ((R(i) + t * 0.004 * (1 + i * 0.2)) % 1.1) * w, by = y + h * (0.15 + R(i + 5) * 0.3) + Math.sin(t * 0.4 + i) * 3, s = 0.6 + R(i + 8) * 0.5;
          ctx.fillStyle = cols[i][0];
          ctx.beginPath(); ctx.arc(bx, by, 16 * s, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(bx + 6 * s, by + 22 * s); ctx.lineTo(bx - 6 * s, by + 22 * s); ctx.closePath(); ctx.fill();
          ctx.fillStyle = cols[i][1];
          ctx.beginPath(); ctx.ellipse(bx, by, 6 * s, 16 * s, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.15)';
          ctx.beginPath(); ctx.arc(bx + sd * 4 * s, by + 2 * s, 13 * s, sd > 0 ? -1.2 : Math.PI - 0.4, sd > 0 ? 1.6 : Math.PI + 1.2); ctx.fill();
          ctx.strokeStyle = 'rgba(60,40,30,0.6)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(bx - 5 * s, by + 21 * s); ctx.lineTo(bx - 4 * s, by + 25 * s); ctx.moveTo(bx + 5 * s, by + 21 * s); ctx.lineTo(bx + 4 * s, by + 25 * s); ctx.stroke();
          ctx.fillStyle = '#7a5a3a'; ctx.fillRect(bx - 4 * s, by + 25 * s, 8 * s, 6 * s);
        }
        break;
      }
      case 'cable': {
        if (S) { ctx.strokeStyle = dark('#333', 0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, HZ - 40); ctx.lineTo(x + w, y + h * 0.85); ctx.stroke(); }
        if (D) {
          const ph = (t * 0.03) % 1, cx = x + ph * w, cy = HZ - 40 + ph * (y + h * 0.85 - HZ + 40);
          ctx.fillStyle = dark('#e85d4a', 0.6); ctx.fillRect(cx - 7, cy + 2, 14, 11);
          ctx.fillStyle = dark('#cfe0ea', 0.6); ctx.fillRect(cx - 5, cy + 4, 10, 4);
        }
        break;
      }
      default: break;
    }
  }

  // ---------- şehir: iki sıra (arka puslu, ön detaylı), yan gölgeli evler ----------
  function drawCity(st) {
    const PAL = {
      anadolu: [['#eadcc2', '#b5543c'], ['#efe4cf', '#a8483a'], ['#e2d2b2', '#c0603f'], ['#f2e8d6', '#9c4a36']],
      karadeniz: [['#f1ebe0', '#6a4a35'], ['#e8dfcf', '#5a3d2b'], ['#d9c3a0', '#6a4a35'], ['#f6f1e8', '#7a5038']],
      akdeniz: [['#fbfaf5', '#fbfaf5'], ['#f6f1e6', '#f6f1e6'], ['#fffefb', '#e9e2d4']],
      beton: [['#d9d6cf', '#9aa0a6'], ['#cfc8bc', '#8f9499'], ['#e5ddd0', '#a3a8ad'], ['#e8d8c4', '#9a9a9a'], ['#c9d0d4', '#8a9096']],
      tas: [['#d9b98a', '#c9a674'], ['#e2c597', '#cfae7c'], ['#cfae7c', '#bf9a66']],
      renkli: [['#e8b04a', '#8a4a3a'], ['#d9705a', '#6a3a2a'], ['#7fb0c9', '#5a3d2b'], ['#a4c98a', '#6a4a35'], ['#f2d6a8', '#8a4a3a']],
      yali: [['#f4efe6', '#8a5a44'], ['#e9dccb', '#7a4a3a'], ['#f8f3ea', '#9a6a52'], ['#e7d2c2', '#7a4a3a']],
      safranbolu: [['#fbf8f2', '#8a4a32'], ['#f4efe6', '#7a4230']],
      alpine: [['#a8774e', '#5a3a24'], ['#b98a5e', '#4e3220'], ['#9a6a44', '#5a3a24']],
    }[st] || [['#e9dcc2', '#b5543c']];
    const flat = st === 'akdeniz' || st === 'tas' || st === 'beton';
    const treeCol = st === 'akdeniz' ? '#4f7a4a' : st === 'karadeniz' ? '#3f6f3f' : '#5d8a4a';
    const gTone = win ? '#eef2f5' : has('steppe') ? '#c9ae78' : '#88ad6c';
    const band = (topY, botY, hz) => {
      if (water) return;
      ctx.fillStyle = haze(gTone, hz);
      ctx.beginPath(); ctx.moveTo(x - 4, botY);
      for (let px = x - 4; px <= x + w + 4; px += 8) ctx.lineTo(px, topY + Math.sin(px * 0.05 + seed) * 2 + vn(px * 0.03, 77) * 4);
      ctx.lineTo(x + w + 4, botY); ctx.fill();
    };
    if (!water && (st === 'tas' || st === 'karadeniz')) {
      ctx.fillStyle = haze(win ? '#e4eaee' : st === 'tas' ? '#b9a07a' : '#6f9a5e', 0.25);
      ctx.beginPath(); ctx.ellipse(x + w / 2, HZ + 40, w * 0.48, 64, 0, Math.PI, 0); ctx.fill();
    }
    for (const row of [0, 1]) {
      const sc = row ? 1 : 0.62, hz = row ? 0.05 : 0.38;
      if (row) band(HZ + 24, HZ + 40, 0.3);
      const count = Math.round((st === 'beton' ? 8 : 12) * (row ? 1 : 1.35));
      for (let i = 0; i < count; i++) {
        const sd0 = row * 100 + i * 3.7;
        const k = (i + R(sd0) * 0.6) / count;
        let bw = (st === 'beton' ? 30 + R(sd0 + 1) * 22 : st === 'alpine' ? 34 + R(sd0 + 1) * 12 : 24 + R(sd0 + 1) * 16) * sc;
        let bh = (st === 'beton' ? 46 + R(sd0 + 3) * 70 : st === 'tas' ? 22 + R(sd0 + 3) * 12 : st === 'yali' ? 30 + R(sd0 + 3) * 10 : 20 + R(sd0 + 3) * 14) * sc;
        if (st === 'beton' && !row) bh *= 1.5;
        const hx = x + k * w - bw / 2;
        const lift = st === 'tas' || st === 'karadeniz' ? (1 - Math.abs(k - 0.5) * 2) * 40 * R(sd0 + 4) : 0;
        const base = water ? WT - (row ? 1 : 9) - R(sd0 + 6) * 4 - lift * 0.3 : HZ + (row ? 30 : 16) + R(sd0 + 6) * (row ? 12 : 6) - lift;
        const pal = PAL[(i + row) % PAL.length];
        const wall = haze(pal[0], hz), roofC = haze(pal[1], hz);
        // ağaç (evin arkasında)
        if (st !== 'beton' && R(sd0 + 8) < 0.45) {
          const tx = hx + (R(sd0 + 9) < 0.5 ? -4 : bw + 4);
          if (st === 'akdeniz' || st === 'tas') cypress(tx, base, sc * (0.8 + R(sd0) * 0.4), '#3f6a3a', hz);
          else if (st === 'alpine') pine(tx, base, sc * 0.9, '#2f5a3e', hz);
          else tree(tx, base, sc * (0.8 + R(sd0) * 0.4), treeCol, hz);
        }
        const top = base - bh;
        // gövde + taban (zemine kadar uzar)
        ctx.fillStyle = wall;
        ctx.fillRect(hx, top, bw, base - top + (water ? 0 : 14));
        if (st === 'beton') {
          // balkon şeritleri + pencere ızgarası
          const fl = Math.max(2, Math.floor(bh / (10 * sc)));
          for (let f = 0; f < fl; f++) {
            const fy = top + 4 * sc + f * (bh - 6 * sc) / fl;
            ctx.fillStyle = `rgba(0,0,0,${0.08 + 0.05 * (1 - n)})`;
            ctx.fillRect(hx, fy + (bh / fl) * 0.7, bw, 1.4 * sc);
            const cols = Math.max(2, Math.floor(bw / (8 * sc)));
            for (let c = 0; c < cols; c++) {
              const wx = hx + 3 * sc + c * (bw - 6 * sc) / cols, lit = litA && R(sd0 + f * 7 + c * 3) < 0.45;
              ctx.fillStyle = lit ? `rgba(255,212,140,${litA * (0.7 + R(f + c) * 0.3)})` : n > 0.4 ? haze('#2a3242', hz) : haze('#8aa6b8', hz + 0.1);
              ctx.fillRect(wx, fy, Math.max(1.5, (bw - 6 * sc) / cols - 2.5 * sc), (bh / fl) * 0.5);
            }
          }
          ctx.fillStyle = roofC;
          ctx.fillRect(hx - 1, top - 3 * sc, bw + 2, 3 * sc);
          if (R(sd0 + 11) < 0.5) { ctx.fillStyle = haze('#8a9096', hz); ctx.fillRect(hx + bw * 0.6, top - 8 * sc, 7 * sc, 5 * sc); }
          if (R(sd0 + 12) < 0.3) { ctx.fillStyle = haze('#555', hz); ctx.fillRect(hx + bw * 0.25, top - 14 * sc, 1, 11 * sc); }
          sideShade(hx, top, bw, base - top, 0.28);
          continue;
        }
        // ahşap çatkı (safranbolu/karadeniz) ve çıkma
        if (st === 'safranbolu' || st === 'karadeniz') {
          ctx.fillStyle = haze('#6a4a35', hz);
          ctx.fillRect(hx, top + bh * 0.48, bw, 1.6 * sc);
          ctx.fillRect(hx, top, 1.6 * sc, bh); ctx.fillRect(hx + bw - 1.6 * sc, top, 1.6 * sc, bh);
          ctx.fillRect(hx + bw / 2 - 0.8 * sc, top + bh * 0.48, 1.6 * sc, bh * 0.52);
          ctx.beginPath(); ctx.moveTo(hx, top + bh * 0.48); ctx.lineTo(hx + bw / 2, base); ctx.lineTo(hx + bw, top + bh * 0.48); ctx.lineWidth = 1 * sc; ctx.strokeStyle = haze('#6a4a35', hz); ctx.stroke();
        }
        if (st === 'alpine') {
          ctx.fillStyle = `rgba(60,30,10,${0.18})`;
          for (let p = 0; p < bh; p += 4 * sc) ctx.fillRect(hx, top + p, bw, 1);
          ctx.fillStyle = haze('#f2ece2', hz);
          ctx.fillRect(hx - 2 * sc, top + bh * 0.42, bw + 4 * sc, 2.5 * sc);
        }
        // pencereler
        const wc = Math.max(1, Math.floor(bw / (11 * sc))), wr = st === 'yali' ? 2 : bh > 26 * sc ? 2 : 1;
        for (let r = 0; r < wr; r++) for (let c = 0; c < wc; c++) {
          const ww = 4.5 * sc, wh = 6 * sc;
          const wx = hx + (c + 0.5) * (bw / wc) - ww / 2, wy = top + 5 * sc + r * (bh * 0.45);
          const lit = litA && R(sd0 + r * 5 + c * 2) < 0.55;
          if (st === 'tas') { // kemerli pencere
            ctx.fillStyle = lit ? `rgba(255,205,130,${litA})` : haze('#6a5240', hz);
            ctx.beginPath(); ctx.moveTo(wx, wy + wh); ctx.lineTo(wx, wy + ww / 2); ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); ctx.lineTo(wx + ww, wy + wh); ctx.fill();
            continue;
          }
          ctx.fillStyle = st === 'akdeniz' ? haze('#2f6fb3', hz) : haze(st === 'alpine' ? '#f2ece2' : '#7a5a44', hz);
          ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
          ctx.fillStyle = lit ? `rgba(255,210,140,${litA})` : n > 0.4 ? haze('#1e2634', hz) : haze('#9fc0d4', hz + 0.1);
          ctx.fillRect(wx, wy, ww, wh);
          if (!lit && n < 0.4) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(wx, wy, ww * 0.4, wh * 0.5); }
        }
        // kapı (ön sıra)
        if (row && !water && R(sd0 + 13) < 0.6) {
          ctx.fillStyle = st === 'akdeniz' ? haze('#2f6fb3', hz) : haze('#5a3a26', hz);
          const dw = 5 * sc, dx = hx + bw * (0.3 + R(sd0 + 14) * 0.4);
          ctx.fillRect(dx, base - 9 * sc, dw, 9 * sc);
        }
        // begonvil
        if (st === 'akdeniz' && R(sd0 + 15) < 0.35) {
          ctx.fillStyle = dark('#d84a8a', 0.7);
          for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.arc(hx + (R(sd0 + j) < 0.5 ? 0 : bw) + (R(j + sd0) - 0.5) * 6, top + 4 + R(j + 2) * bh * 0.6, 2.4 * sc, 0, TAU); ctx.fill(); }
        }
        // yan gölge
        sideShade(hx, top, bw, base - top, 0.26);
        // çatı
        if (flat) {
          ctx.fillStyle = roofC;
          ctx.fillRect(hx - 1, top - 3 * sc, bw + 2, 3.5 * sc);
          if (st === 'akdeniz' && R(sd0 + 16) < 0.3) dome(hx + bw / 2, top - 3 * sc, 6 * sc, haze('#2f6fd0', hz));
        } else {
          const rh = (st === 'karadeniz' || st === 'safranbolu' || st === 'alpine' ? 17 : 11) * sc, ov = (st === 'alpine' ? 6 : 3.5) * sc;
          ctx.fillStyle = roofC;
          ctx.beginPath();
          ctx.moveTo(hx - ov, top); ctx.lineTo(hx + bw * 0.22, top - rh); ctx.lineTo(hx + bw * 0.78, top - rh); ctx.lineTo(hx + bw + ov, top); ctx.closePath(); ctx.fill();
          // gölgeli çatı yarısı
          ctx.fillStyle = `rgba(0,0,0,${shA * 0.9})`;
          ctx.beginPath();
          if (sd > 0) { ctx.moveTo(hx + bw * 0.78, top - rh); ctx.lineTo(hx + bw + ov, top); ctx.lineTo(hx + bw * 0.6, top); }
          else { ctx.moveTo(hx + bw * 0.22, top - rh); ctx.lineTo(hx - ov, top); ctx.lineTo(hx + bw * 0.4, top); }
          ctx.fill();
          // kiremit çizgileri
          ctx.strokeStyle = `rgba(0,0,0,${0.1 * (1 - n)})`; ctx.lineWidth = 0.7;
          ctx.beginPath(); for (let r = 1; r < 3; r++) { const yy = top - rh * r / 3; ctx.moveTo(hx - ov + (bw * 0.22 + ov) * r / 3, yy); ctx.lineTo(hx + bw + ov - (bw * 0.22 + ov) * r / 3, yy); } ctx.stroke();
          // saçak gölgesi
          ctx.fillStyle = 'rgba(0,0,0,0.16)';
          ctx.fillRect(hx, top, bw, 1.8 * sc);
          // kar
          if (win) {
            ctx.fillStyle = css(mix('#f6f9fc', '#2a3242', n * 0.75));
            ctx.beginPath(); ctx.moveTo(hx - ov, top - 0.5); ctx.lineTo(hx + bw * 0.22, top - rh); ctx.lineTo(hx + bw * 0.78, top - rh); ctx.lineTo(hx + bw + ov, top - 0.5); ctx.lineTo(hx + bw + ov - 2, top - 3 * sc); ctx.lineTo(hx - ov + 2, top - 3 * sc); ctx.closePath(); ctx.fill();
          }
          // baca
          if (R(sd0 + 17) < (st === 'alpine' || st === 'karadeniz' ? 0.8 : 0.4)) {
            ctx.fillStyle = haze('#8a5a44', hz);
            ctx.fillRect(hx + bw * 0.68, top - rh - 2 * sc, 4 * sc, rh * 0.7);
          }
        }
      }
    }
    band(HZ + 40, HZ + 60, 0.15);
  }
}
