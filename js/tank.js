// Akvaryum: sehpa, cam, su, ekipmanlar, yosun, kir, kabarcık.
import { ROOM, TANKS, EQUIP, STYLES, ROOMITEMS } from './data.js';
import { TAU, lerp, clamp, rand, seeded, mix, css } from './util.js';
import { roundRect } from './room.js';

export const ALG_W = 22, ALG_H = 12;
const F = ROOM.FLOOR;

export class Tank {
  constructor() {
    this.particles = Array.from({ length: 60 }, () => ({ u: Math.random(), v: Math.random(), z: Math.random(), s: rand(0.6, 1.6), ph: rand(TAU) }));
    this.rays = Array.from({ length: 6 }, (_, i) => ({ u: (i + 0.5) / 6 + rand(-0.05, 0.05), w: rand(0.05, 0.12), ph: rand(TAU), sp: rand(0.08, 0.2) }));
    this.bubbles = [];
    this.ripples = [];
    this.airT = 0;
    this.k = 1;
    this.stage = -1;
  }

  layout(stage, L) {
    const d = TANKS[stage];
    if (this.stage !== stage) {
      this.stage = stage;
      this.bubbles = [];
      const r = seeded(77 + stage * 13);
      this.far = Array.from({ length: 12 }, () => ({ u: r(), s: 0.6 + r() * 0.9, kind: r() < 0.55 ? 'rock' : 'weed', ph: r() * TAU, d: r() }));
    }
    const w = d.w, h = d.h;
    const bottom = F - d.standH;
    const T = (this.T = { x: ROOM.TX - w / 2, y: bottom - h, w, h, bowl: !!d.bowl });
    this.def = d;
    if (T.bowl) {
      T.cx = ROOM.TX;
      T.ry = h * 0.52;
      T.rx = w / 2;
      T.cy = T.y + h - T.ry;
      this.waterBottom = T.cy + T.ry * 0.96;
      this.surfFull = T.y + h * 0.22;
    } else {
      this.waterBottom = T.y + h;
      this.surfFull = T.y + h * 0.07;
    }
    const depth = this.waterBottom - this.surfFull;
    this.surfY = this.surfFull + (1 - L) * depth * 0.9;
    this.sandH = T.bowl ? h * 0.15 : h * 0.13;
    this.sandTop = this.waterBottom - this.sandH;
    const mx = T.bowl ? w * 0.2 : w * 0.05;
    this.bounds = {
      left: T.x + mx, right: T.x + w - mx,
      top: this.surfY + 10, bottom: this.sandTop + this.sandH * 0.2,
    };
    this.standTop = bottom;
  }

  path(ctx, inset = 0) {
    const T = this.T;
    ctx.beginPath();
    if (T.bowl) {
      const rx = T.rx - inset, ry = T.ry - inset;
      const cutY = T.y + inset + 2;
      const s0 = clamp((cutY - T.cy) / ry, -0.999, 0.999);
      const ar = Math.asin(s0);
      ctx.ellipse(T.cx, T.cy, rx, ry, 0, ar, Math.PI - ar);
      ctx.closePath();
    } else {
      ctx.rect(T.x + inset, T.y + inset, T.w - inset * 2, T.h - inset * 2);
    }
  }

  // Mevcut yola ekler (karartma deliği için)
  pathInto(ctx) {
    const T = this.T;
    if (T.bowl) {
      const s0 = clamp((T.y + 2 - T.cy) / T.ry, -0.999, 0.999);
      const ar = Math.asin(s0);
      ctx.moveTo(T.cx + T.rx * Math.cos(ar), T.cy + T.ry * Math.sin(ar));
      ctx.ellipse(T.cx, T.cy, T.rx, T.ry, 0, ar, Math.PI - ar);
      ctx.closePath();
    } else ctx.rect(T.x, T.y, T.w, T.h);
  }

  contains(x, y) {
    const T = this.T;
    if (T.bowl) return ((x - T.cx) / T.rx) ** 2 + ((y - T.cy) / T.ry) ** 2 <= 1 && y >= T.y;
    return x >= T.x && x <= T.x + T.w && y >= T.y && y <= T.y + T.h;
  }
  inWater(x, y) { return this.contains(x, y) && y >= this.surfY; }
  hitStand(x, y) {
    const T = this.T;
    return x >= T.x - 40 && x <= T.x + T.w + 40 && y >= T.y - 40 && y <= F + 10;
  }
  hitHood(x, y) {
    const T = this.T;
    return !T.bowl && x >= T.x && x <= T.x + T.w && y >= T.y - 30 && y <= T.y + T.h * 0.08;
  }
  algaeIndex(x, y) {
    const T = this.T;
    const i = Math.floor(((x - T.x) / T.w) * ALG_W), j = Math.floor(((y - T.y) / T.h) * ALG_H);
    if (i < 0 || j < 0 || i >= ALG_W || j >= ALG_H) return -1;
    return j * ALG_W + i;
  }
  cellCenter(idx) {
    const T = this.T;
    const i = idx % ALG_W, j = (idx / ALG_W) | 0;
    return [T.x + ((i + 0.5) / ALG_W) * T.w, T.y + ((j + 0.5) / ALG_H) * T.h];
  }

  palette(i, s) {
    const d = this.def;
    return d.water[i];
  }

  brightness(env) {
    const s = env.s;
    if (s.equip.on.light && s.tankLight) return 1;
    const day = (1 - env.night) * (s.room.curtainOpen ? 0.85 : 0.55);
    const lamp = s.room.objs.floorlamp && s.room.lampOn ? 0.45 : 0;
    return Math.max(day, lamp, 0.18);
  }

  // ---------- Dış: sehpa, kova, dış ekipman ----------
  drawStand(ctx, env) {
    const s = env.s, T = this.T;
    const wood = ROOMITEMS[s.room.style.stand].wood;
    const top = this.standTop;
    if (T.bowl) {
      this.drawSideTable(ctx, env, wood, top);
    } else {
      this.drawCabinet(ctx, env, wood, top, s.room.style.cabinet || 'cab_classic', T.x - 12, T.w + 24);
    }
    this.drawExternal(ctx, env);
    if (!T.bowl && s.equip.on.ctrl === 'smart') this.drawSmartPanel(ctx, env, T.x + 6, this.standTop + 30);
  }

  drawSmartPanel(ctx, env, px, py) {
    const s = env.s, pw = 96, ph = 62;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    roundRect(ctx, px + 4, py + 5, pw, ph, 8);
    ctx.fill();
    ctx.fillStyle = '#15191d';
    roundRect(ctx, px, py, pw, ph, 8);
    ctx.fill();
    ctx.fillStyle = '#0c2a33';
    roundRect(ctx, px + 5, py + 5, pw - 10, ph - 10, 5);
    ctx.fill();
    ctx.font = '700 11px Nunito, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ff0dc';
    ctx.fillText(`${s.water.T.toFixed(1)}°C`, px + 11, py + 21);
    ctx.fillStyle = '#ffd08a';
    ctx.fillText(`O₂ ${Math.round(s.water.O * 100)}`, px + 56, py + 21);
    ctx.strokeStyle = '#8ff0dc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 13; i++) {
      const gx = px + 11 + i * 5.6, gy = py + 42 - Math.sin(env.t * 0.5 + i * 0.7) * 4 - (1 - s.water.P) * 5;
      i ? ctx.lineTo(gx, gy) : ctx.moveTo(gx, gy);
    }
    ctx.stroke();
    ctx.fillStyle = s.tankLight ? '#ffe9a8' : '#556';
    ctx.beginPath();
    ctx.arc(px + pw - 12, py + ph - 12, 3, 0, TAU);
    ctx.fill();
  }

  // ---------- Akvaryum dolabı: 6 model ----------
  drawCabinet(ctx, env, wood, top, model, x, w) {
    const s = env.s, h = F - top, cx = x + w / 2;
    const light = css(mix(wood[0], '#ffffff', 0.16)), mid = wood[0], dark = wood[1];
    const darker = css(mix(dark, '#000000', 0.3));
    const metal = '#25272b';
    // yer gölgesi
    const sg = ctx.createRadialGradient(cx, F, 20, cx, F, w * 0.6);
    sg.addColorStop(0, 'rgba(0,0,0,0.2)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(cx, F + 2, w * 0.6, 18, 0, 0, TAU);
    ctx.fill();
    const panel = (px, py, pw, ph, grad = true) => {
      if (grad) {
        const g = ctx.createLinearGradient(0, py, 0, py + ph);
        g.addColorStop(0, mid);
        g.addColorStop(1, css(mix(mid, dark, 0.55)));
        ctx.fillStyle = g;
      } else ctx.fillStyle = mid;
      ctx.fillRect(px, py, pw, ph);
    };
    const grain = (px, py, pw, ph, n = 7) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.strokeStyle = 'rgba(70,40,20,0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const gx = px + ((i + 0.5) / n) * pw;
        ctx.beginPath();
        ctx.moveTo(gx, py);
        ctx.bezierCurveTo(gx + 6, py + ph * 0.3, gx - 6, py + ph * 0.6, gx + 3, py + ph);
        ctx.stroke();
      }
      ctx.restore();
    };
    const slab = (sx, sy, sw, th = 16) => {
      ctx.fillStyle = light;
      ctx.fillRect(sx, sy, sw, th);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(sx, sy, sw, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(sx, sy + th - 3, sw, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.fillRect(sx + 6, sy + th, sw - 12, 5);
    };
    const knob = (kx, ky) => {
      ctx.fillStyle = '#c9a25a';
      ctx.beginPath();
      ctx.arc(kx, ky, 4.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.7)';
      ctx.beginPath();
      ctx.arc(kx - 1.3, ky - 1.3, 1.6, 0, TAU);
      ctx.fill();
    };

    if (model === 'cab_fluted') {
      const legH = 34, by = top + 14, bh = h - 14 - legH;
      for (const lx of [x + 22, x + w - 30]) {
        ctx.fillStyle = '#b88a45';
        ctx.beginPath();
        ctx.moveTo(lx, by + bh);
        ctx.lineTo(lx + 8, by + bh);
        ctx.lineTo(lx + 6, F);
        ctx.lineTo(lx + 2, F);
        ctx.fill();
      }
      panel(x, by, w, bh);
      const doors = w > 420 ? 3 : 2, dw = (w - 16) / doors;
      for (let i = 0; i < doors; i++) {
        const dx = x + 8 + i * dw;
        for (let f = 0; f < dw - 8; f += 9) {
          const fg = ctx.createLinearGradient(dx + 4 + f, 0, dx + 13 + f, 0);
          fg.addColorStop(0, 'rgba(255,255,255,0.12)');
          fg.addColorStop(0.5, 'rgba(255,255,255,0)');
          fg.addColorStop(1, 'rgba(0,0,0,0.14)');
          ctx.fillStyle = fg;
          ctx.fillRect(dx + 4 + f, by + 12, Math.min(9, dw - 8 - f), bh - 24);
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(dx + 3, by + 10, dw - 6, bh - 20);
        knob(i < doors / 2 ? dx + dw - 14 : dx + 14, by + bh / 2);
      }
      slab(x - 8, top, w + 16, 16);
    } else if (model === 'cab_open' || model === 'cab_metal') {
      const isMetal = model === 'cab_metal';
      const s1 = top + 16 + (h - 30) * 0.48;
      if (!isMetal) {
        // arka panel ve yan tablalar
        ctx.fillStyle = darker;
        ctx.fillRect(x + 10, top + 14, w - 20, h - 30);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(x + 10, top + 14, w - 20, 10);
        panel(x, top + 10, 16, h - 18);
        panel(x + w - 16, top + 10, 16, h - 18);
        grain(x, top + 10, 16, h - 18, 2);
        grain(x + w - 16, top + 10, 16, h - 18, 2);
        if (w > 420) panel(cx - 7, top + 14, 14, h - 30);
      } else {
        ctx.fillStyle = 'rgba(40,40,44,0.10)';
        ctx.fillRect(x + 10, top + 14, w - 20, h - 30);
      }
      // raflar
      this.cabinetStuff(ctx, env, x + 18, s1, w - 36, s1 - top - 26, 'mid');
      this.cabinetStuff(ctx, env, x + 18, F - 18, w - 36, F - s1 - 34, 'low');
      if (isMetal) {
        slab(x + 4, s1, w - 8, 12);
        slab(x + 4, F - 26, w - 8, 12);
        ctx.fillStyle = metal;
        for (const px of [x, x + w - 8]) ctx.fillRect(px, top + 8, 8, h - 8);
        ctx.fillRect(x, top + 8, w, 6);
        ctx.fillRect(x, s1 + 12, w, 4);
        ctx.fillRect(x, F - 14, w, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (const px of [x, x + w - 8]) ctx.fillRect(px + 1, top + 8, 2, h - 8);
        // çapraz destek
        ctx.strokeStyle = 'rgba(37,39,43,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 8, top + 18);
        ctx.lineTo(x + w - 8, s1);
        ctx.moveTo(x + w - 8, top + 18);
        ctx.lineTo(x + 8, s1);
        ctx.stroke();
      } else {
        slab(x + 10, s1, w - 20, 12);
        ctx.fillStyle = dark;
        ctx.fillRect(x, F - 16, w, 16);
      }
      slab(x - 8, top, w + 16, 16);
    } else if (model === 'cab_modern') {
      const plinth = 22;
      panel(x, top + 14, w, h - 14 - plinth);
      grain(x, top + 14, w, h - 14 - plinth, 9);
      ctx.fillStyle = darker;
      ctx.fillRect(x + 14, F - plinth, w - 28, plinth);
      const doors = w > 420 ? 3 : 2, dw = (w - 8) / doors;
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i < doors; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 4 + i * dw, top + 24);
        ctx.lineTo(x + 4 + i * dw, F - plinth - 6);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x + 6, top + 24);
      ctx.lineTo(x + w - 6, top + 24);
      ctx.stroke();
      // kapak üstü tutamak oyuğu
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 4, top + 24, w - 8, 4);
      // LED şerit
      const lg = ctx.createLinearGradient(0, F - plinth, 0, F + 36);
      lg.addColorStop(0, `rgba(255,212,150,${0.35 + (env.night || 0) * 0.4})`);
      lg.addColorStop(1, 'rgba(255,212,150,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(x + 14, F - plinth, w - 28, plinth + 36);
      ctx.fillStyle = '#ffe2b0';
      ctx.fillRect(x + 14, F - plinth, w - 28, 2);
      slab(x - 4, top, w + 8, 14);
    } else if (model === 'cab_float') {
      const bh = Math.min(170, h * 0.55);
      // duvar bağlantı gölgesi
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 10, top + 18, w - 6, bh + 10);
      panel(x, top + 14, w, bh);
      // dikey çıta kaplama
      for (let f = x + 8; f < x + w - 8; f += 12) {
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.fillRect(f, top + 26, 2, bh - 22);
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(f + 2, top + 26, 3, bh - 22);
      }
      ctx.fillStyle = darker;
      ctx.fillRect(x, top + 14 + bh - 6, w, 6);
      // gizli LED alt ışığı
      const lg = ctx.createLinearGradient(0, top + 14 + bh, 0, top + bh + 110);
      lg.addColorStop(0, `rgba(255,214,160,${0.18 + (env.night || 0) * 0.35})`);
      lg.addColorStop(1, 'rgba(255,214,160,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(x + 10, top + 14 + bh, w - 20, 96);
      slab(x - 4, top, w + 8, 14);
      // altta: sepetler ve kitap yığını
      this.cabinetStuff(ctx, env, x + 20, F, w - 40, 120, 'floor');
    } else {
      // klasik kapaklı
      panel(x, top + 14, w, h - 28);
      grain(x, top + 14, w, h - 28, 10);
      ctx.fillStyle = darker;
      ctx.fillRect(x + 10, F - 16, w - 20, 16);
      const doors = w > 420 ? 3 : 2, dw = (w - 28) / doors;
      for (let i = 0; i < doors; i++) {
        const dx = x + 14 + i * dw;
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 2;
        ctx.strokeRect(dx + 4, top + 30, dw - 8, h - 62);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(dx + 13, top + 39, dw - 26, h - 80);
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        ctx.fillRect(dx + 14, top + 40, dw - 28, h - 82);
        knob(i < doors / 2 ? dx + dw - 20 : dx + 20, top + h / 2 - 6);
      }
      slab(x - 6, top, w + 12, 15);
    }
  }

  // Açık raf / asma konsol altı eşyaları
  cabinetStuff(ctx, env, x, base, w, room, kind) {
    const on = env.s.equip.on;
    const hasCan = on.filter === 'canister' || on.filter === 'sump';
    let px = x + 6;
    if (kind === 'low' || kind === 'floor') {
      // hasır sepetler
      const bw = Math.min(110, w * 0.32), bh = Math.min(room - 10, 74);
      const n = hasCan && kind === 'low' ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const bx = px + i * (bw + 12);
        const g = ctx.createLinearGradient(0, base - bh, 0, base);
        g.addColorStop(0, '#d8b77d');
        g.addColorStop(1, '#a8834d');
        ctx.fillStyle = g;
        roundRect(ctx, bx, base - bh, bw, bh, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(90,60,30,0.3)';
        ctx.lineWidth = 1.5;
        for (let k = 1; k < 5; k++) {
          ctx.beginPath();
          ctx.moveTo(bx + 3, base - bh + (k * bh) / 5);
          ctx.lineTo(bx + bw - 3, base - bh + (k * bh) / 5);
          ctx.stroke();
        }
        if (i === 0) {
          // battaniye ucu
          ctx.fillStyle = '#c96f5a';
          ctx.beginPath();
          ctx.ellipse(bx + bw * 0.5, base - bh, bw * 0.42, 9, 0, Math.PI, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          for (let k = 0; k < 5; k++) ctx.fillRect(bx + bw * 0.14 + k * bw * 0.15, base - bh - 6, 3, 6);
        }
      }
      if (kind === 'floor') {
        // kitap yığını
        const bx = x + w - 90;
        [['#7b8f6a', 76], ['#d9cbb0', 70], ['#3f5f7a', 80]].forEach(([c, bw2], i) => {
          ctx.fillStyle = c;
          ctx.fillRect(bx + (i % 2) * 4, base - 14 * (i + 1), bw2, 13);
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(bx + (i % 2) * 4, base - 14 * (i + 1) + 2, bw2, 2);
        });
      } else if (hasCan) {
        // dolap içi filtre
        const fx = x + w - 70;
        if (on.filter === 'sump') {
          ctx.fillStyle = 'rgba(190,230,235,0.35)';
          ctx.fillRect(x + bw + 30, base - 66, w - bw - 40, 66);
          ctx.strokeStyle = 'rgba(255,255,255,0.6)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + bw + 30, base - 66, w - bw - 40, 66);
          ctx.fillStyle = 'rgba(70,150,180,0.35)';
          ctx.fillRect(x + bw + 31, base - 44, w - bw - 42, 43);
        } else {
          const g = ctx.createLinearGradient(fx - 28, 0, fx + 28, 0);
          g.addColorStop(0, '#2a2d33');
          g.addColorStop(0.5, '#4a4f58');
          g.addColorStop(1, '#22252a');
          ctx.fillStyle = g;
          roundRect(ctx, fx - 28, base - Math.min(110, room - 8), 56, Math.min(110, room - 8), 10);
          ctx.fill();
          ctx.fillStyle = '#5c86b8';
          ctx.fillRect(fx - 30, base - Math.min(110, room - 8), 60, 12);
          ctx.fillStyle = env.s.water.filterH > 0.3 ? '#7dff9a' : '#ffb35a';
          ctx.beginPath();
          ctx.arc(fx, base - 40, 3, 0, TAU);
          ctx.fill();
        }
      }
      return;
    }
    // orta raf: kitaplar, yem kavanozları, küçük saksı
    const books = [['#c46a4d', 16, 70], ['#8aa59b', 20, 78], ['#e8dcc4', 14, 66], ['#4e6b5a', 18, 74], ['#b9853a', 15, 70]];
    for (const [c, bw, bh] of books) {
      const hh = Math.min(bh, room - 6);
      ctx.fillStyle = c;
      ctx.fillRect(px, base - hh, bw, hh);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(px, base - hh + 8, bw, 2);
      px += bw + 2;
    }
    // eğik kitap
    ctx.save();
    ctx.translate(px + 4, base);
    ctx.rotate(0.25);
    ctx.fillStyle = '#6b4c7a';
    ctx.fillRect(0, -Math.min(68, room - 8), 16, Math.min(68, room - 8));
    ctx.restore();
    // yem kavanozları
    const jx = x + w * 0.5;
    for (let i = 0; i < 2; i++) {
      const jxx = jx + i * 34;
      ctx.fillStyle = 'rgba(230,240,240,0.55)';
      roundRect(ctx, jxx, base - 40, 26, 40, 5);
      ctx.fill();
      ctx.fillStyle = i ? '#d9883a' : '#b5532f';
      ctx.fillRect(jxx + 3, base - 24, 20, 22);
      ctx.fillStyle = i ? '#3f8f98' : '#2f6f6a';
      ctx.fillRect(jxx - 1, base - 46, 28, 8);
    }
    // küçük saksı
    const sx = x + w - 34;
    ctx.fillStyle = '#e9e4da';
    ctx.beginPath();
    ctx.moveTo(sx - 16, base);
    ctx.lineTo(sx + 16, base);
    ctx.lineTo(sx + 19, base - 28);
    ctx.lineTo(sx - 19, base - 28);
    ctx.fill();
    ctx.fillStyle = '#5f9a52';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.45 + Math.sin(env.t * 0.7 + i) * 0.04;
      ctx.save();
      ctx.translate(sx, base - 28);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(16, 0, 16, 5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  // Fanus için zarif yuvarlak yan sehpa
  drawSideTable(ctx, env, wood, top) {
    const T = this.T, cx = ROOM.TX, tw = T.w * 1.45, rx = tw / 2;
    const light = css(mix(wood[0], '#ffffff', 0.18)), mid = wood[0], dark = wood[1];
    const darker = css(mix(dark, '#000000', 0.25));
    // yer gölgesi
    const sg = ctx.createRadialGradient(cx, F, 10, cx, F, rx * 1.1);
    sg.addColorStop(0, 'rgba(0,0,0,0.18)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(cx, F, rx * 1.1, 18, 0, 0, TAU);
    ctx.fill();
    const leg = (x1, y1, x2, y2, w1, w2, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x1 - w1 / 2, y1);
      ctx.lineTo(x1 + w1 / 2, y1);
      ctx.lineTo(x2 + w2 / 2, y2);
      ctx.lineTo(x2 - w2 / 2, y2);
      ctx.closePath();
      ctx.fill();
      // pirinç ayak ucu
      const k = 16 / Math.max(1, y2 - y1);
      const bx = x2 + (x1 - x2) * k, by = y2 - 16;
      ctx.fillStyle = '#c9a25a';
      ctx.beginPath();
      ctx.moveTo(bx - w2 / 2 - 0.5, by);
      ctx.lineTo(bx + w2 / 2 + 0.5, by);
      ctx.lineTo(x2 + w2 / 2, y2);
      ctx.lineTo(x2 - w2 / 2, y2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.5)';
      ctx.fillRect(bx - w2 / 2, by, 1.5, 14);
    };
    // arka ayaklar
    leg(cx - rx * 0.22, top + 12, cx - rx * 0.34, F - 16, 11, 6, darker);
    leg(cx + rx * 0.22, top + 12, cx + rx * 0.34, F - 16, 11, 6, darker);
    // alt raf
    const sy = top + (F - top) * 0.6, srx = rx * 0.62;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(cx, sy + 6, srx, 11, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.ellipse(cx, sy, srx, 11, 0, 0, TAU);
    ctx.fill();
    // raftaki kitaplar ve vazo
    const bk = [['#7b8f6a', 38, 9], ['#c97b5a', 42, 8], ['#e8dcc4', 34, 7]];
    let by = sy + 2;
    bk.forEach(([c, bw, bh], i) => {
      ctx.fillStyle = c;
      roundRect(ctx, cx - 40 + i * 3 - bw / 2, by - bh, bw, bh, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(cx - 40 + i * 3 + bw / 2 - 4, by - bh + 2, 3, bh - 4);
      by -= bh;
    });
    ctx.fillStyle = '#dfe6e3';
    ctx.beginPath();
    ctx.moveTo(cx + 22, sy + 2);
    ctx.quadraticCurveTo(cx + 14, sy - 18, cx + 26, sy - 30);
    ctx.lineTo(cx + 34, sy - 30);
    ctx.quadraticCurveTo(cx + 46, sy - 18, cx + 38, sy + 2);
    ctx.fill();
    ctx.strokeStyle = '#7d9a74';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 30, sy - 30);
    ctx.quadraticCurveTo(cx + 24, sy - 52, cx + 16, sy - 60);
    ctx.moveTo(cx + 30, sy - 30);
    ctx.quadraticCurveTo(cx + 38, sy - 50, cx + 46, sy - 56);
    ctx.stroke();
    ctx.fillStyle = '#9cbf8a';
    for (const [lx, ly, a] of [[17, -60, -0.6], [45, -56, 0.6], [22, -46, -0.9], [40, -44, 0.9]]) {
      ctx.beginPath();
      ctx.ellipse(cx + lx, sy + ly, 6, 3, a, 0, TAU);
      ctx.fill();
    }
    // ön ayaklar
    leg(cx - rx * 0.42, top + 16, cx - rx * 0.62, F, 14, 7, dark);
    leg(cx + rx * 0.42, top + 16, cx + rx * 0.62, F, 14, 7, dark);
    // ayak bağlantı kuşağı
    ctx.fillStyle = darker;
    ctx.beginPath();
    ctx.ellipse(cx, top + 14, rx * 0.82, 12, 0, 0, Math.PI);
    ctx.lineTo(cx - rx * 0.82, top + 8);
    ctx.ellipse(cx, top + 8, rx * 0.82, 12, 0, Math.PI, 0, true);
    ctx.fill();
    // tabla kenarı (kalınlık)
    const eg = ctx.createLinearGradient(0, top, 0, top + 18);
    eg.addColorStop(0, mid);
    eg.addColorStop(1, dark);
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.ellipse(cx, top + 6, rx, 20, 0, 0, Math.PI);
    ctx.lineTo(cx - rx, top);
    ctx.ellipse(cx, top, rx, 20, 0, Math.PI, 0, true);
    ctx.fill();
    // tabla yüzeyi
    const tg = ctx.createLinearGradient(cx - rx, top - 20, cx + rx, top + 20);
    tg.addColorStop(0, light);
    tg.addColorStop(0.55, mid);
    tg.addColorStop(1, css(mix(wood[0], '#000000', 0.08)));
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(cx, top, rx, 20, 0, 0, TAU);
    ctx.fill();
    // ahşap damarları
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, top, rx - 3, 18, 0, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = 'rgba(80,50,25,0.12)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.2 + i * 8, top + 2, rx * (0.25 + i * 0.13), 5 + i * 2.2, 0.02, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    // kenar parlaması
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, top, rx - 1, 19, 0, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();
    // fanus altlığı (keçe)
    ctx.fillStyle = 'rgba(60,70,70,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, top + 1, T.w * 0.3, 7, 0, 0, TAU);
    ctx.fill();
  }

  // Keman yapraklı incir, örgü sepet saksıda
  drawFig(ctx, env, x) {
    const t = env.t, base = F;
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(x, base, 70, 12, 0, 0, TAU);
    ctx.fill();
    // gövde
    ctx.strokeStyle = '#7a5a3c';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, base - 90);
    ctx.bezierCurveTo(x + 6, base - 180, x - 10, base - 250, x + 4, base - 360);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 2, base - 210);
    ctx.quadraticCurveTo(x - 30, base - 250, x - 46, base - 300);
    ctx.moveTo(x + 2, base - 250);
    ctx.quadraticCurveTo(x + 30, base - 280, x + 44, base - 330);
    ctx.stroke();
    // yapraklar
    const leaves = [
      [4, -368, 0, 1.15], [-22, -350, -0.7, 1], [26, -345, 0.7, 1], [-48, -306, -1.1, 0.95], [46, -330, 1.0, 0.95],
      [-14, -300, -0.4, 1], [16, -285, 0.5, 1.05], [-40, -260, -1.3, 0.9], [36, -240, 1.25, 0.9], [-10, -230, -0.2, 0.95],
      [14, -195, 0.9, 0.85], [-22, -180, -1.0, 0.85], [8, -150, 0.3, 0.8],
    ];
    leaves.forEach(([lx, ly, a, sc], i) => {
      const sway = Math.sin(t * 0.8 + i * 0.9) * 0.05;
      ctx.save();
      ctx.translate(x + lx, base + ly);
      ctx.rotate(a + sway);
      ctx.scale(sc * 1.35, sc * 1.35);
      const shade = i % 3 === 0 ? '#3f6e3a' : i % 3 === 1 ? '#4f8546' : '#5e9652';
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-20, -2, -22, -30, -10, -40);
      ctx.bezierCurveTo(-4, -46, 4, -46, 10, -40);
      ctx.bezierCurveTo(22, -30, 20, -2, 0, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(210,235,190,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -40);
      for (let k = 0; k < 4; k++) {
        ctx.moveTo(0, -6 - k * 8);
        ctx.lineTo(-9 + k, -12 - k * 8);
        ctx.moveTo(0, -6 - k * 8);
        ctx.lineTo(9 - k, -12 - k * 8);
      }
      ctx.stroke();
      ctx.restore();
    });
    // örgü sepet saksı
    const pw = 92, ph = 92, px = x - pw / 2, py = base - ph;
    const pg = ctx.createLinearGradient(px, 0, px + pw, 0);
    pg.addColorStop(0, '#b89062');
    pg.addColorStop(0.5, '#d4b183');
    pg.addColorStop(1, '#a37c50');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + pw, py);
    ctx.lineTo(px + pw - 8, base);
    ctx.lineTo(px + 8, base);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(90,60,30,0.3)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 9; c++) {
        const cx = px + 4 + c * 11 + (r % 2 ? 5 : 0), cy = py + 6 + r * 11;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 5, 3, r % 2 ? 0.5 : -0.5, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle = '#8f6a42';
    roundRect(ctx, px - 4, py - 6, pw + 8, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#4a3a2a';
    ctx.beginPath();
    ctx.ellipse(x, py - 3, pw / 2 - 2, 5, 0, 0, TAU);
    ctx.fill();
    ctx.lineCap = 'butt';
  }

  drawExternal(ctx, env) {
    const s = env.s, T = this.T, on = s.equip.on;
    const t = env.t;
    // hava motoru (masada ya da yerde)
    if (on.air) {
      const ax = T.bowl ? T.x - 28 : T.x - 70, ay = T.bowl ? this.standTop : F;
      ctx.fillStyle = '#e8e6e0';
      roundRect(ctx, ax - 26, ay - 24, 52, 24, 7);
      ctx.fill();
      ctx.fillStyle = '#8fb8c8';
      ctx.fillRect(ax - 18, ay - 18, 16, 4);
      ctx.strokeStyle = 'rgba(200,230,230,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax + 20, ay - 18);
      ctx.bezierCurveTo(ax + 40, ay - 120, T.x + (T.bowl ? 60 : 30), T.y - 50, T.x + (T.bowl ? T.w * 0.38 : T.w * 0.16), T.y + (T.bowl ? 6 : -2));
      ctx.stroke();
    }
    // dış filtre (yerde)
    const inside = ['cab_open', 'cab_metal'].includes(s.room.style.cabinet);
    if (on.filter === 'canister' && !inside) {
      const cx = T.x + T.w + 60;
      ctx.strokeStyle = '#3a5a55';
      ctx.lineWidth = 6;
      for (const [ox, tx] of [[-12, T.w * 0.86], [12, T.w * 0.1]]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox, F - 120);
        ctx.bezierCurveTo(cx + ox, T.y - 60, T.x + tx, T.y - 70, T.x + tx, T.y + 4);
        ctx.stroke();
      }
      const g = ctx.createLinearGradient(cx - 34, 0, cx + 34, 0);
      g.addColorStop(0, '#2a2d33');
      g.addColorStop(0.5, '#4a4f58');
      g.addColorStop(1, '#22252a');
      ctx.fillStyle = g;
      roundRect(ctx, cx - 34, F - 128, 68, 128, 12);
      ctx.fill();
      ctx.fillStyle = '#5c86b8';
      roundRect(ctx, cx - 36, F - 136, 72, 18, 6);
      ctx.fill();
      ctx.fillStyle = s.water.filterH > 0.3 ? '#7dff9a' : '#ffb35a';
      ctx.beginPath();
      ctx.arc(cx, F - 100, 3, 0, TAU);
      ctx.fill();
    }
  }

  // ---------- İç: su, arka plan, zemin ----------
  begin(ctx) {
    ctx.save();
    this.path(ctx);
    ctx.clip();
  }
  end(ctx) { ctx.restore(); }

  drawWater(ctx, env) {
    const s = env.s, T = this.T, t = env.t;
    const P = s.water.P;
    // hava kısmı
    ctx.fillStyle = 'rgba(235,250,250,0.16)';
    ctx.fillRect(T.x, T.y, T.w, this.surfY - T.y + 2);
    const bd = s.style.backdrop;
    const murk = '#76884a';
    const m = clamp(P * 0.8, 0, 0.6);
    let top = mix(this.def.water[0], murk, m), mid = mix(this.def.water[1], murk, m), bot = mix(this.def.water[2], murk, m);
    if (!T.bowl && bd === 'bg_black') { mid = mix(mid, '#0a1418', 0.45); bot = mix(bot, '#020608', 0.7); }
    if (!T.bowl && bd === 'bg_blue') { top = mix(top, '#8fe0ff', 0.3); mid = mix(mid, '#1f7fc4', 0.35); bot = mix(bot, '#0b3a78', 0.4); }
    const g = ctx.createLinearGradient(0, this.surfY, 0, this.waterBottom);
    g.addColorStop(0, css(top));
    g.addColorStop(0.5, css(mid));
    g.addColorStop(1, css(bot));
    ctx.fillStyle = g;
    ctx.fillRect(T.x, this.surfY, T.w, this.waterBottom - this.surfY + 2);
    if (!T.bowl && bd === 'bg_clear') {
      // şeffaf arka: duvar hafifçe görünür
      ctx.fillStyle = css(env.wall, 0.12);
      ctx.fillRect(T.x, this.surfY, T.w, T.h);
    }
    if (!T.bowl && (this.stage >= 2 || bd === 'bg_plants')) this.drawFar(ctx, env, bd === 'bg_plants' ? 1 : 0.6, bot);
    this.drawBackEquip(ctx, env);
    this.drawRays(ctx, env);
    this.drawSand(ctx, env);
  }

  drawFar(ctx, env, a, base) {
    const T = this.T, h = T.h, t = env.t;
    for (const f of this.far) {
      const x = T.x + f.u * T.w, y = this.sandTop + this.sandH * 0.1;
      const col = css(mix(base, this.def.water[1], 0.25 + f.d * 0.25), a * (0.35 + f.d * 0.3));
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      if (f.kind === 'rock') {
        ctx.beginPath();
        ctx.ellipse(x, y, h * 0.12 * f.s, h * 0.07 * f.s, 0, Math.PI, TAU);
        ctx.fill();
      } else {
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2, h * 0.008 * f.s);
        for (let i = 0; i < 4; i++) {
          const hh = h * (0.2 + 0.15 * f.s) * (0.7 + 0.3 * Math.sin(i * 2.3 + f.ph));
          const sw = Math.sin(t * 0.5 + f.ph + i) * h * 0.02;
          ctx.beginPath();
          ctx.moveTo(x + i * 5, y);
          ctx.quadraticCurveTo(x + i * 5 + sw * 0.4, y - hh * 0.5, x + i * 5 + sw, y - hh);
          ctx.stroke();
        }
      }
    }
  }

  drawBackEquip(ctx, env) {
    const s = env.s, T = this.T, on = s.equip.on, t = env.t;
    ctx.save();
    ctx.globalAlpha = 0.9;
    // ısıtıcı
    if (on.heater) {
      const x0 = T.x + T.w * 0.05, y0 = this.surfFull - 14, x1 = T.x + T.w * 0.09, y1 = this.sandTop - 16;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(220,240,240,0.55)';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(80,90,95,0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(lerp(x0, x1, 0.15), lerp(y0, y1, 0.15));
      ctx.lineTo(lerp(x0, x1, 0.9), lerp(y0, y1, 0.9));
      ctx.stroke();
      ctx.fillStyle = '#333';
      ctx.fillRect(x0 - 8, y0 - 10, 16, 16);
      ctx.fillStyle = env.heating ? '#ff8a3c' : '#5a6';
      ctx.beginPath();
      ctx.arc(x0, y0 - 2, 3, 0, TAU);
      ctx.fill();
    }
    // sünger filtre
    if (on.filter === 'sponge') {
      const x = T.x + T.w * 0.9, y = this.sandTop;
      ctx.fillStyle = 'rgba(220,240,240,0.4)';
      ctx.fillRect(x - 3, this.surfFull - 6, 6, y - this.surfFull - 40);
      ctx.fillStyle = s.water.filterH > 0.4 ? '#3f4448' : '#5d5a3f';
      roundRect(ctx, x - 18, y - 62, 36, 56, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i = 0; i < 18; i++) ctx.fillRect(x - 14 + (i % 4) * 8, y - 56 + ((i / 4) | 0) * 11, 3, 3);
      ctx.fillStyle = '#222';
      ctx.fillRect(x - 20, y - 8, 40, 8);
    }
    // askılı filtre: arka iç bölmesi ve emme borusu
    if (on.filter === 'hob') {
      const x = T.x + T.w * 0.7;
      ctx.fillStyle = 'rgba(40,45,50,0.55)';
      ctx.fillRect(x, T.y, 84, T.h * 0.3);
      ctx.fillStyle = 'rgba(40,45,50,0.6)';
      ctx.fillRect(x + 56, T.y + T.h * 0.3, 10, this.sandTop - T.y - T.h * 0.3 - 30);
      ctx.fillStyle = 'rgba(30,30,30,0.8)';
      roundRect(ctx, x + 51, this.sandTop - 40, 20, 34, 5);
      ctx.fill();
    }
    if (on.filter === 'canister') {
      ctx.strokeStyle = 'rgba(120,180,170,0.5)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(T.x + T.w * 0.86, T.y);
      ctx.lineTo(T.x + T.w * 0.86, this.sandTop - 30);
      ctx.stroke();
      ctx.fillStyle = 'rgba(60,80,80,0.7)';
      roundRect(ctx, T.x + T.w * 0.86 - 10, this.sandTop - 46, 20, 36, 5);
      ctx.fill();
      // püskürtme borusu
      ctx.strokeStyle = 'rgba(120,180,170,0.55)';
      ctx.beginPath();
      ctx.moveTo(T.x + T.w * 0.1, T.y);
      ctx.lineTo(T.x + T.w * 0.1, this.surfFull + 14);
      ctx.lineTo(T.x + T.w * 0.42, this.surfFull + 14);
      ctx.stroke();
    }
    if (on.filter === 'sump') {
      ctx.fillStyle = 'rgba(20,24,30,0.75)';
      ctx.fillRect(T.x + T.w - 90, T.y, 70, T.h);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 6; i++) ctx.fillRect(T.x + T.w - 84 + i * 10, T.y + 4, 4, 30);
    }
    // hava taşı
    if (on.air) {
      const ax = T.bowl ? T.x + T.w * 0.38 : T.x + T.w * 0.16;
      ctx.strokeStyle = 'rgba(200,230,230,0.6)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, T.y);
      ctx.lineTo(ax, this.sandTop - 4);
      ctx.stroke();
      ctx.fillStyle = '#6c7b86';
      roundRect(ctx, ax - 12, this.sandTop - 10, 24, 10, 4);
      ctx.fill();
    }
    // dalga pompası
    if (on.wave) {
      const x = T.x + 40, y = T.y + T.h * 0.22;
      ctx.fillStyle = '#1e2226';
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = t * 8 + (i * TAU) / 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 4; i++) {
        const off = ((t * 120 + i * 90) % 360);
        ctx.beginPath();
        ctx.moveTo(x + 30 + off, y - 10 + i * 6);
        ctx.quadraticCurveTo(x + 60 + off, y - 18 + i * 6, x + 90 + off, y - 10 + i * 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawRays(ctx, env) {
    const T = this.T, t = env.t, s = env.s;
    const lit = s.equip.on.light && s.tankLight;
    const power = lit ? (EQUIP[s.equip.on.light].power || 1) : 0;
    const str = (lit ? 0.06 + power * 0.025 : 0.05 * (1 - env.night)) * (1 - s.water.P * 0.6) * (this.def.deep ? 0.75 : 1);
    if (str < 0.004) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const y0 = this.surfY, y1 = this.waterBottom;
    for (const r of this.rays) {
      const sway = Math.sin(t * r.sp + r.ph) * 0.04;
      const x0 = T.x + (r.u + sway) * T.w, w0 = r.w * T.w * 0.5;
      const x1 = x0 + T.w * 0.06 + sway * T.w, w1 = w0 * 2.4;
      const flick = 0.65 + 0.35 * Math.sin(t * 0.7 + r.ph * 3);
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, `rgba(255,255,240,${str * flick})`);
      g.addColorStop(0.7, `rgba(255,255,240,${str * flick * 0.25})`);
      g.addColorStop(1, 'rgba(255,255,240,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 - w0, y0);
      ctx.lineTo(x0 + w0, y0);
      ctx.lineTo(x1 + w1, y1);
      ctx.lineTo(x1 - w1, y1);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSand(ctx, env) {
    const s = env.s, T = this.T;
    const st = STYLES[s.style.substrate];
    const y = this.sandTop;
    const g = ctx.createLinearGradient(0, y - this.sandH * 0.2, 0, this.waterBottom);
    g.addColorStop(0, st.c[0]);
    g.addColorStop(1, st.c[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(T.x, this.waterBottom + 4);
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      ctx.lineTo(T.x + u * T.w, y + Math.sin(u * 5.3 + 1.2) * this.sandH * 0.12 + Math.sin(u * 13.1) * this.sandH * 0.04);
    }
    ctx.lineTo(T.x + T.w, this.waterBottom + 4);
    ctx.fill();
    const r = seeded(11);
    const pc = st.pebbles ? ['#d98c6a', '#7fa8c9', '#e6d58a', '#9bc49a', '#f1efe8'] : null;
    for (let i = 0; i < (st.pebbles ? 140 : 90); i++) {
      const px = T.x + r() * T.w, py = y + this.sandH * (0.25 + r() * 0.75);
      const rr = (st.pebbles ? 2.5 + r() * 3 : 0.8 + r() * 1.8);
      ctx.fillStyle = pc ? pc[(r() * pc.length) | 0] : r() < 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(60,40,20,0.14)';
      ctx.beginPath();
      ctx.ellipse(px, py, rr * 1.4, rr, 0, 0, TAU);
      ctx.fill();
    }
    // kir
    for (const d of s.dirt) {
      const dx = T.x + T.w * (0.04 + d.u * 0.92), dy = y + this.sandH * (0.15 + 0.6 * d.d);
      ctx.fillStyle = `rgba(70,52,28,${0.55 * d.a})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3 * d.s, 2 * d.s, 0, 0, TAU);
      ctx.fill();
    }
  }

  decorPos(d) {
    const T = this.T;
    const span = T.bowl ? 0.5 : 0.88;
    return {
      x: T.x + T.w * ((1 - span) / 2 + d.u * span),
      y: this.sandTop + this.sandH * (0.18 + 0.45 * d.z),
      k: (0.75 + 0.35 * d.z) * d.s * (d.g ?? 1) * (T.bowl ? 0.7 : 1),
    };
  }

  // ---------- Kabarcıklar / parçacıklar ----------
  update(dt, env) {
    const s = env.s, T = this.T, on = s.equip.on;
    this.airT -= dt;
    const add = (x, y, r, sp = 1) => this.bubbles.push({ x, y, r, sp: sp * rand(0.8, 1.2), w: rand(TAU) });
    if (this.airT <= 0) {
      this.airT = 0.06;
      if (on.air) add((T.bowl ? T.x + T.w * 0.38 : T.x + T.w * 0.16) + rand(-6, 6), this.sandTop - 10, rand(1.5, 4.5));
      if (on.filter === 'sponge' && Math.random() < 0.6) add(T.x + T.w * 0.9 + rand(-2, 2), this.sandTop - 60, rand(1.2, 3));
      if (on.filter === 'hob' && Math.random() < 0.7) add(T.x + T.w * 0.7 - 14 + rand(-12, 12), this.surfY + rand(4, 26), rand(1, 2.6), 0.7);
    }
    for (const b of this.bubbles) {
      b.y -= dt * 60 * b.sp * (0.6 + b.r * 0.15);
      b.w += dt * 4;
    }
    this.bubbles = this.bubbles.filter((b) => b.y > this.surfY);
    for (const p of this.particles) {
      p.v += dt * 0.004 * (p.z - 0.4);
      p.u += Math.sin(env.t * 0.2 + p.ph) * dt * 0.002 + (on.wave ? dt * 0.01 : 0);
      if (p.v < 0) p.v += 1; if (p.v > 1) p.v -= 1;
      if (p.u < 0) p.u += 1; if (p.u > 1) p.u -= 1;
    }
    for (const r of this.ripples) r.t += dt;
    this.ripples = this.ripples.filter((r) => r.t < 1.2);
  }
  addBubble(x, y, r = 2) { this.bubbles.push({ x, y, r, sp: rand(0.7, 1.1), w: rand(TAU) }); }
  addRipple(x, y) { this.ripples.push({ x, y, t: 0 }); }

  drawInteriorFront(ctx, env) {
    const s = env.s, T = this.T, t = env.t, on = s.equip.on;
    // parçacıklar (kirlilikle artar)
    const n = Math.floor(this.particles.length * (0.35 + s.water.P * 0.65));
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      const x = T.x + p.u * T.w, y = this.surfY + p.v * (this.waterBottom - this.surfY);
      const a = (0.15 + 0.35 * p.z) * (0.6 + 0.4 * Math.sin(t + p.ph));
      ctx.fillStyle = s.water.P > 0.4 && i % 2 ? `rgba(150,140,90,${a})` : `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, p.s * (0.5 + p.z) * 0.9, 0, TAU);
      ctx.fill();
    }
    // kabarcıklar
    for (const b of this.bubbles) {
      const x = b.x + Math.sin(b.w) * 2.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(x, b.y, b.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    for (const r of this.ripples) {
      const k = r.t / 1.2;
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - k)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, 6 + k * 30, (6 + k * 30) * 0.3, 0, 0, TAU);
      ctx.stroke();
    }
    // su yüzeyi
    const y = this.surfY;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const u = i / 30;
      const yy = y + Math.sin(u * 9 + t * 1.6) * 1.4 + Math.sin(u * 17 - t * 2.1) * 0.8;
      i ? ctx.lineTo(T.x + u * T.w, yy) : ctx.moveTo(T.x + u * T.w, yy);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const sg = ctx.createLinearGradient(0, y, 0, y + 22);
    sg.addColorStop(0, 'rgba(255,255,255,0.22)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(T.x, y, T.w, 22);
    // askılı filtre şelalesi
    if (on.filter === 'hob') {
      const x = T.x + T.w * 0.7 - 2, flow = clamp(s.water.filterH * 1.2, 0.2, 1);
      const lip = T.y + 4;
      const g = ctx.createLinearGradient(x - 40, 0, x, 0);
      g.addColorStop(0, `rgba(230,250,255,${0.15 * flow})`);
      g.addColorStop(1, `rgba(230,250,255,${0.45 * flow})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, lip);
      ctx.quadraticCurveTo(x - 10, lip + 4, x - 22 * flow, y);
      ctx.lineTo(x - 2, y);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * flow})`;
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const k = ((t * 1.8 + i / 3) % 1);
        ctx.beginPath();
        ctx.arc(x - 12 * flow, lerp(lip, y, k), 1.5, 0, TAU);
        ctx.stroke();
      }
    }
    // ışık durumu / gece
    const b = this.brightness(env);
    if (b < 0.99) {
      ctx.fillStyle = `rgba(4,12,28,${(1 - b) * 0.62})`;
      ctx.fillRect(T.x, T.y, T.w, T.h);
    }
  }

  drawAlgae(ctx, env) {
    const s = env.s, T = this.T;
    const cw = T.w / ALG_W, ch = T.h / ALG_H;
    const r = seeded(31);
    for (let j = 0; j < ALG_H; j++) for (let i = 0; i < ALG_W; i++) {
      const v = s.algae[j * ALG_W + i];
      const jx = (r() - 0.5) * cw * 0.6, jy = (r() - 0.5) * ch * 0.6, tone = r();
      if (v < 0.03) continue;
      const x = T.x + (i + 0.5) * cw + jx, y = T.y + (j + 0.5) * ch + jy;
      ctx.fillStyle = tone < 0.6 ? `rgba(92,140,58,${v * 0.5})` : `rgba(122,128,52,${v * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(x, y, cw * 0.85, ch * 0.75, tone, 0, TAU);
      ctx.fill();
      if (v > 0.5) {
        ctx.fillStyle = `rgba(60,100,40,${(v - 0.5) * 0.5})`;
        ctx.beginPath();
        ctx.arc(x + cw * 0.2, y - ch * 0.1, cw * 0.3, 0, TAU);
        ctx.fill();
      }
    }
  }

  drawThermo(ctx, env) {
    const T = this.T, s = env.s;
    const temp = s.water.T.toFixed(1) + '°';
    if (T.bowl) {
      const x = T.cx + T.rx * 0.38, y = T.cy + 4;
      ctx.fillStyle = 'rgba(30,30,30,0.6)';
      roundRect(ctx, x, y, 14, 46, 4);
      ctx.fill();
      const f = clamp((s.water.T - 14) / 18, 0, 1);
      ctx.fillStyle = s.water.T > 26 ? '#ff7a5a' : s.water.T < 18 ? '#6fb6ff' : '#7dffb8';
      ctx.fillRect(x + 4, y + 42 - 36 * f, 6, 36 * f);
    } else {
      const x = T.x + T.w - 74, y = T.y + T.h - 38;
      ctx.fillStyle = 'rgba(14,18,22,0.85)';
      roundRect(ctx, x, y, 60, 24, 5);
      ctx.fill();
      ctx.fillStyle = '#7dffe0';
      ctx.font = '700 15px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(temp, x + 30, y + 17);
    }
  }

  // ---------- Cam ve üst donanım ----------
  drawGlass(ctx, env) {
    const s = env.s, T = this.T, t = env.t, on = s.equip.on;
    if (T.bowl) {
      this.path(ctx);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.save();
      this.path(ctx);
      ctx.clip();
      const g = ctx.createRadialGradient(T.cx - T.rx * 0.4, T.cy - T.ry * 0.3, 0, T.cx - T.rx * 0.4, T.cy - T.ry * 0.3, T.rx * 0.6);
      g.addColorStop(0, 'rgba(255,255,255,0.28)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(T.x, T.y, T.w, T.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(T.cx, T.cy, T.rx - 8, T.ry - 8, 0, Math.PI * 0.9, Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
      // ağız
      const s0 = (T.y + 2 - T.cy) / T.ry;
      const halfW = T.rx * Math.sqrt(1 - s0 * s0);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(T.cx, T.y + 2, halfW, 7, 0, 0, TAU);
      ctx.stroke();
      return;
    }
    const st = this.stage;
    // taşma kutusu (resif ve üstü): arka sağ köşede
    if (on.filter === 'sump') {
      const ox = T.x + T.w - 64, ow = 44;
      ctx.fillStyle = 'rgba(18,24,30,0.72)';
      ctx.fillRect(ox, T.y + 3, ow, T.h - 6);
      ctx.fillStyle = 'rgba(120,160,180,0.35)';
      for (let i = 0; i < 6; i++) ctx.fillRect(ox + 4 + i * 7, T.y + 10, 3, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(ox + 2, T.y + 3, 4, T.h - 6);
    }
    if (on.glass !== 'optiwhite') {
      // klasik: siyah plastik çerçeve
      ctx.strokeStyle = 'rgba(160,210,205,0.75)';
      ctx.lineWidth = 3;
      ctx.strokeRect(T.x, T.y, T.w, T.h);
      ctx.fillStyle = 'rgba(25,30,32,0.85)';
      ctx.fillRect(T.x - 2, T.y + T.h - 7, T.w + 4, 9);
      ctx.fillRect(T.x - 2, T.y - 2, T.w + 4, 6);
      ctx.fillStyle = 'rgba(25,30,32,0.5)';
      ctx.fillRect(T.x - 2, T.y, 4, T.h);
      ctx.fillRect(T.x + T.w - 2, T.y, 4, T.h);
    } else {
      // çerçevesiz optik beyaz cam: parlak pah kenarları
      ctx.strokeStyle = 'rgba(235,252,250,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(T.x + 1, T.y + 1, T.w - 2, T.h - 2);
      ctx.strokeStyle = 'rgba(150,215,210,0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(T.x + 3, T.y);
      ctx.lineTo(T.x + 3, T.y + T.h);
      ctx.moveTo(T.x + T.w - 3, T.y);
      ctx.lineTo(T.x + T.w - 3, T.y + T.h);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(T.x, T.y - 1, T.w, 2);
      ctx.fillStyle = 'rgba(180,230,225,0.35)';
      ctx.fillRect(T.x, T.y + T.h - 4, T.w, 4);
    }
    // gece ay ışığı LED'i (resif ve üstü, ışık kapalıyken)
    if (on.moon && !(on.light && s.tankLight) && env.night > 0.2) {
      ctx.fillStyle = `rgba(90,130,255,${0.16 * env.night})`;
      ctx.fillRect(T.x, this.surfY, T.w, T.y + T.h - this.surfY);
    }
    // yansıma
    const g = ctx.createLinearGradient(T.x, 0, T.x + T.w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.05, 'rgba(255,255,255,0.13)');
    g.addColorStop(0.1, 'rgba(255,255,255,0.02)');
    g.addColorStop(0.88, 'rgba(255,255,255,0)');
    g.addColorStop(0.94, 'rgba(255,255,255,0.08)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(T.x, T.y, T.w, T.h);

    // askılı filtre gövdesi (üstte)
    if (on.filter === 'hob') {
      const x = T.x + T.w * 0.7;
      ctx.fillStyle = '#2c3136';
      roundRect(ctx, x - 6, T.y - 46, 96, 52, 8);
      ctx.fill();
      ctx.fillStyle = '#3d444b';
      roundRect(ctx, x - 6, T.y - 50, 96, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#20252a';
      ctx.fillRect(x - 10, T.y - 4, 22, 8);
      ctx.fillStyle = s.water.filterH > 0.3 ? '#7dff9a' : '#ffb35a';
      ctx.beginPath();
      ctx.arc(x + 76, T.y - 22, 3, 0, TAU);
      ctx.fill();
    }
    if (on.feeder) {
      const x = T.x + T.w * 0.32;
      ctx.fillStyle = '#e9e6de';
      roundRect(ctx, x, T.y - 40, 44, 40, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,140,80,0.8)';
      ctx.beginPath();
      ctx.arc(x + 22, T.y - 20, 12, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#999';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 22, T.y - 20);
      ctx.lineTo(x + 22 + Math.cos(t * 0.3) * 10, T.y - 20 + Math.sin(t * 0.3) * 10);
      ctx.stroke();
    }
    // LED aydınlatma
    if (on.light === 'hanglight') {
      const lit = s.tankLight, n = T.w > 480 ? 3 : 2, mw = Math.min(120, T.w / (n + 0.6));
      const my = T.y - 70;
      for (let i = 0; i < n; i++) {
        const mx = T.x + (T.w / n) * (i + 0.5);
        ctx.strokeStyle = globalThis.__wallDark ? 'rgba(225,220,208,0.75)' : 'rgba(60,60,64,0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mx - mw * 0.35, my);
        ctx.lineTo(mx - 4, 18);
        ctx.moveTo(mx + mw * 0.35, my);
        ctx.lineTo(mx + 4, 18);
        ctx.stroke();
        ctx.fillStyle = '#26292d';
        roundRect(ctx, mx - mw / 2, my, mw, 14, 6);
        ctx.fill();
        ctx.fillStyle = '#3a3e44';
        ctx.fillRect(mx - mw / 2 + 8, my + 2, mw - 16, 2);
        if (lit) {
          ctx.fillStyle = on.light === 'prolight' ? '#eef4ff' : '#fff4dc';
          ctx.fillRect(mx - mw / 2 + 6, my + 12, mw - 12, 3);
          const g = ctx.createLinearGradient(0, my + 14, 0, T.y + 10);
          g.addColorStop(0, 'rgba(220,235,255,0.22)');
          g.addColorStop(1, 'rgba(220,235,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(mx - mw / 2 + 6, my + 15);
          ctx.lineTo(mx + mw / 2 - 6, my + 15);
          ctx.lineTo(mx + mw / 2 + 14, T.y);
          ctx.lineTo(mx - mw / 2 - 14, T.y);
          ctx.fill();
        }
      }
    } else if (on.light) {
      const lit = s.tankLight;
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(T.x + 14, T.y - 18, 6, 18);
      ctx.fillRect(T.x + T.w - 20, T.y - 18, 6, 18);
      ctx.fillStyle = '#2b2f33';
      roundRect(ctx, T.x + 6, T.y - 28, T.w - 12, 12, 5);
      ctx.fill();
      ctx.fillStyle = lit ? (on.light === 'prolight' ? '#f4f8ff' : '#fff6dc') : '#555';
      ctx.fillRect(T.x + 14, T.y - 17, T.w - 28, 3);
    }
  }

  // Işık sızması (karanlıkta tanktan odaya)
  drawLights(ctx, env) {
    const s = env.s, T = this.T;
    const lit = s.equip.on.light && s.tankLight;
    const glow = lit ? 0.32 : 0.08 + this.brightness(env) * 0.05;
    const c = mix(this.def.water[1], '#ffffff', 0.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cx = T.x + T.w / 2, cy = T.y + T.h * 0.5;
    const R = Math.max(T.w, T.h) * 1.2;
    const g = ctx.createRadialGradient(cx, cy, Math.min(T.w, T.h) * 0.3, cx, cy, R);
    g.addColorStop(0, css(c, glow * env.night * 0.8));
    g.addColorStop(1, css(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
  }
}
