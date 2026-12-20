// Balıklar: davranış (gezinme, sürü, yem arama, inci) ve prosedürel çizim.
import { SPECIES } from './data.js';
import { TAU, lerp, clamp, rand, mix, css } from './util.js';

let nextId = 1;

export class Fish {
  constructor(d) {
    this.id = d.id || nextId++;
    nextId = Math.max(nextId, this.id + 1);
    this.type = d.sp;
    this.sp = SPECIES[d.sp];
    this.name = d.name || 'Balık';
    this.hunger = d.hunger ?? 0.3;
    this.happy = d.happy ?? 0.7;
    this.size = d.size ?? rand(0.88, 1.12);
    this.u = d.u ?? rand(0.2, 0.8);
    this.v = d.v ?? rand(0.2, 0.7);
    this.z = d.z ?? rand(0.2, 1);
    this.tz = this.z;
    this.tu = rand(); this.tv = rand();
    this.vx = rand(-10, 10); this.vy = 0;
    this.face = this.vx >= 0 ? 1 : -1;
    this.ph = rand(TAU);
    this.rest = 0;
    this.retarget = rand(2, 6);
    this.pearlT = rand(6, 16);
    this.ou = rand(-1, 1); this.ov = rand(-1, 1); // sürü içi konum
    this.x = 0; this.y = 0;
    this.born = d.born ?? 0; // doğuş animasyonu için
    this.grow = d.grow ?? 1; // 0 yavru → 1 yetişkin
    this.age = d.age ?? 0;
    this.sick = d.sick ?? 0;
  }

  get stageName() { return this.grow < 0.4 ? 'Yavru' : this.grow < 0.9 ? 'Genç' : 'Yetişkin'; }

  get jelly() { return this.sp.kind === 'jelly'; }

  serialize() {
    return { id: this.id, sp: this.type, name: this.name, hunger: +this.hunger.toFixed(3), happy: +this.happy.toFixed(3), size: +this.size.toFixed(3), u: +this.u.toFixed(3), v: +this.v.toFixed(3), z: +this.z.toFixed(3), grow: +this.grow.toFixed(3), age: Math.round(this.age), sick: +this.sick.toFixed(3) };
  }

  update(dt, W) {
    const b = W.bounds, sp = this.sp, k = W.k;
    const bw = b.right - b.left, bh = b.bottom - b.top;
    this.x = b.left + this.u * bw;
    this.y = b.top + this.v * bh;
    this.hunger = clamp(this.hunger + dt * (this.jelly ? 0.0022 : this.sp.kind ? 0.0015 : 0.0035), 0, 1);
    if (this.born < 1) this.born = Math.min(1, this.born + dt * 0.6);
    this.age += dt;
    // tok ve mutlu balık büyür
    if (this.grow < 1 && this.hunger < 0.7 && this.happy > 0.45) this.grow = Math.min(1, this.grow + dt * 0.0009 * (0.5 + this.happy));

    if (this.jelly) return this.updateJelly(dt, W, bw, bh);
    if (sp.kind === 'snail') return this.updateSnail(dt, W);
    if (sp.kind === 'shrimp') return this.updateShrimp(dt, W, bw, bh);

    // hedef seçimi
    let tx, ty, speed = 38 * k * sp.speed * (1 - W.night * 0.35);
    let food = null;
    if (this.hunger > 0.12 && W.food.length) {
      let best = Infinity;
      for (const f of W.food) {
        const [fx, fy] = W.foodXY(f);
        const d = (fx - this.x) ** 2 + (fy - this.y) ** 2;
        if (d < best) { best = d; food = f; tx = fx; ty = fy; }
      }
      speed *= 1.9;
      this.rest = 0;
    }
    if (!food) {
      if (sp.school && W.schools[this.type]) {
        const s = W.schools[this.type];
        tx = b.left + s.u * bw + this.ou * 34 * k;
        ty = b.top + s.v * bh + this.ov * 22 * k;
        speed *= 1.05;
      } else {
        this.retarget -= dt;
        if (this.retarget <= 0) {
          this.retarget = rand(3, 8);
          this.tu = rand(0.03, 0.97);
          this.tv = sp.bottom ? rand(0.85, 1) : rand(0.05, 0.95);
          this.tz = rand(0.15, 1);
          if (Math.random() < (sp.bottom ? 0.45 : 0.25)) this.rest = rand(1.5, 4);
        }
        tx = b.left + this.tu * bw;
        ty = b.top + this.tv * bh;
      }
      // oksijen azsa yüzeye çıkıp hava yutar
      if (W.oxygen < 0.33 && !sp.bottom) {
        ty = b.top + 4;
        this.gasp = true;
      } else this.gasp = false;
    }
    if (this.sick > 0) speed *= 1 - this.sick * 0.45;
    if (sp.bottom && this.rest > 0 && W.eatDirt) W.eatDirt(this.x, 14 * k, dt);
    if (this.rest > 0) { this.rest -= dt; speed *= 0.12; }

    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy) || 1;
    if (!food && !sp.school && d < 20 * k) this.retarget = Math.min(this.retarget, 0.3);
    const arrive = clamp(d / (60 * k), 0.25, 1);
    const dvx = (dx / d) * speed * arrive, dvy = (dy / d) * speed * arrive * 0.7;
    const turn = clamp(dt * (food ? 2.6 : 1.4), 0, 1);
    this.vx += (dvx - this.vx) * turn;
    this.vy += (dvy - this.vy) * turn;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // yumuşak sınırlar
    this.x = clamp(this.x, b.left, b.right);
    this.y = clamp(this.y, b.top, b.bottom);
    this.u = (this.x - b.left) / bw;
    this.v = (this.y - b.top) / bh;
    this.z += (this.tz - this.z) * dt * 0.25;

    const sp2 = Math.hypot(this.vx, this.vy);
    if (Math.abs(this.vx) > 4) this.face += (Math.sign(this.vx) - this.face) * clamp(dt * 3, 0, 1);
    this.ph += dt * (3 + (sp2 / (38 * k)) * 7);
    this.swim = clamp(sp2 / (38 * k * sp.speed * 1.5), 0, 1);

    // yemek
    if (food) {
      const L = this.len(k);
      if (d < Math.max(10 * k, L * 0.45)) W.eat(this, food);
    }

    // inci üretimi
    this.pearlT -= dt * (0.35 + this.happy * 0.9);
    if (this.pearlT <= 0) {
      this.pearlT = rand(10, 15);
      if (this.happy > 0.35 && this.grow > 0.5 && this.sick < 0.4) {
        const L = this.len(k);
        W.spawnPearl(this.x + this.face * L * 0.45, this.y, sp.value);
      }
    }
  }

  updateJelly(dt, W, bw, bh) {
    const k = W.k;
    this.ph += dt * 1.6;
    const pulse = Math.max(0, Math.sin(this.ph));
    this.vy += (-pulse * 26 * k + 7 * k) * dt;
    this.vy *= 1 - dt * 0.9;
    this.retarget -= dt;
    if (this.retarget <= 0) { this.retarget = rand(6, 12); this.tu = rand(0.1, 0.9); this.tz = rand(0.2, 1); }
    const tx = W.bounds.left + this.tu * bw;
    this.vx += ((tx - this.x) * 0.02 - this.vx) * dt * 0.5;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y < W.bounds.top + 20 * k) this.vy += 30 * k * dt;
    if (this.y > W.bounds.bottom - 40 * k) this.vy -= 40 * k * dt;
    this.x = clamp(this.x, W.bounds.left, W.bounds.right);
    this.y = clamp(this.y, W.bounds.top, W.bounds.bottom);
    this.u = (this.x - W.bounds.left) / bw;
    this.v = (this.y - W.bounds.top) / bh;
    this.z += (this.tz - this.z) * dt * 0.2;
    this.tilt = clamp(this.vx / (30 * k), -0.35, 0.35);
    // yakınından geçen yemi yakalar
    for (const f of W.food) {
      const [fx, fy] = W.foodXY(f);
      if (Math.hypot(fx - this.x, fy - this.y) < 22 * k) { W.eat(this, f); break; }
    }
    this.pearlT -= dt * (0.35 + this.happy * 0.9);
    if (this.pearlT <= 0) {
      this.pearlT = rand(11, 16);
      if (this.happy > 0.35) W.spawnPearl(this.x, this.y + 10 * k, this.sp.value);
    }
  }

  // Salyangoz: ön camda gezer, yosun yer
  updateSnail(dt, W) {
    const T = W.tank.T;
    if (this.gx === undefined) { this.gx = rand(0.1, 0.9); this.gy = rand(0.4, 0.9); this.tgx = this.gx; this.tgy = this.gy; }
    this.retarget -= dt;
    if (this.retarget <= 0) {
      this.retarget = rand(4, 9);
      // en yosunlu hücreye yakın bir yer seç
      let best = -1, bi = -1;
      for (let n = 0; n < 12; n++) {
        const i = (Math.random() * W.s.algae.length) | 0;
        if (W.s.algae[i] > best) { best = W.s.algae[i]; bi = i; }
      }
      const [cx, cy] = W.tank.cellCenter(bi);
      this.tgx = clamp((cx - T.x) / T.w, 0.06, 0.94);
      this.tgy = clamp((cy - T.y) / T.h, 0.1, 0.92);
    }
    const sp = 0.012 * (this.rest > 0 ? 0 : 1);
    const dx = this.tgx - this.gx, dy = this.tgy - this.gy, d = Math.hypot(dx, dy) || 1;
    if (d > 0.01) { this.gx += (dx / d) * sp * dt; this.gy += (dy / d) * sp * dt; this.ang = Math.atan2(dy, dx); }
    this.x = T.x + this.gx * T.w;
    this.y = Math.max(T.y + this.gy * T.h, W.tank.surfY + 8);
    if (!W.tank.contains(this.x, this.y)) { this.gx = 0.5; this.gy = 0.7; }
    W.eatAlgae(this.x, this.y, dt * 0.08);
    this.ph += dt;
    this.z = 1;
    this.pearlT -= dt * (0.3 + this.happy * 0.5);
    if (this.pearlT <= 0) { this.pearlT = rand(20, 28); if (this.happy > 0.4) W.spawnPearl(this.x, this.y, 1); }
  }

  // Karides: zeminde yürür, ara ara zıplar, kiri toplar
  updateShrimp(dt, W, bw, bh) {
    const b = W.bounds;
    this.retarget -= dt;
    if (this.retarget <= 0) {
      this.retarget = rand(2, 5);
      this.tu = rand(0.05, 0.95);
      this.rest = Math.random() < 0.4 ? rand(1, 3) : 0;
      if (Math.random() < 0.15) this.vy = -rand(30, 50);
    }
    const ground = b.bottom - 2;
    const tx = b.left + this.tu * bw;
    const speed = this.rest > 0 ? 0 : 16;
    if (this.rest > 0) { this.rest -= dt; W.eatDirt(this.x, 10, dt); }
    this.vx += ((Math.sign(tx - this.x) * speed) - this.vx) * Math.min(1, dt * 3);
    if (Math.abs(tx - this.x) < 4) this.vx *= 0.8;
    this.vy = (this.vy || 0) + 40 * dt;
    this.x += this.vx * dt;
    this.y = Math.min(ground, this.y + this.vy * dt);
    if (this.y >= ground) this.vy = 0;
    if (Math.abs(this.vx) > 2) this.face = Math.sign(this.vx);
    this.u = (this.x - b.left) / bw;
    this.v = (this.y - b.top) / bh;
    this.ph += dt * (4 + Math.abs(this.vx) * 0.5);
    this.z = 0.9;
    for (const f of W.food) {
      const [fx, fy] = W.foodXY(f);
      if (Math.hypot(fx - this.x, fy - this.y) < 14) { W.eat(this, f); break; }
    }
    this.pearlT -= dt * (0.3 + this.happy * 0.5);
    if (this.pearlT <= 0) { this.pearlT = rand(20, 28); if (this.happy > 0.4) W.spawnPearl(this.x, this.y - 6, 1); }
  }

  len(k) { return this.sp.len * k * this.size * (0.45 + 0.55 * this.grow) * (0.62 + 0.38 * this.z); }

  hit(px, py, k) {
    const L = this.len(k);
    return Math.hypot(px - this.x, py - this.y) < Math.max(L * 0.65, 18);
  }

  draw(ctx, k, t, night, glowPass = false) {
    const L = this.len(k) * (0.4 + 0.6 * easeOut(this.born));
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = (0.5 + 0.5 * this.z) * this.born;
    if (this.jelly) {
      ctx.rotate(this.tilt || 0);
      drawJelly(ctx, this.sp, L, this.ph, t, night, glowPass);
    } else if (this.sp.kind === 'snail') {
      if (!glowPass) { ctx.rotate((this.ang || 0) * 0.3); drawSnail(ctx, this.sp, L, this.ph); }
    } else if (this.sp.kind === 'shrimp') {
      if (!glowPass) { ctx.scale(this.face >= 0 ? 1 : -1, 1); drawShrimp(ctx, this.sp, L, this.ph); }
    } else {
      const f = Math.sign(this.face) || 1;
      const pitch = clamp(Math.atan2(this.vy, Math.abs(this.vx) + 6), -0.5, 0.5);
      ctx.rotate(pitch * f);
      ctx.scale(f * Math.max(Math.abs(this.face), 0.14), 1);
      drawFishShape(ctx, this.sp, L, this.ph, this.swim || 0, t, night, glowPass);
      if (!glowPass && this.sick > 0.08) {
        const hh = L * this.sp.bodyH * 0.5, n = 3 + Math.round(this.sick * 12);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < n; i++) {
          const a = ((this.id * 37 + i * 53) % 100) / 100, b = ((this.id * 11 + i * 71) % 100) / 100;
          ctx.beginPath();
          ctx.arc(L * (-0.28 + a * 0.6), hh * (-0.6 + b * 1.2) * (1 - Math.abs(a - 0.4)), Math.max(1.6, L * 0.034), 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
}

const easeOut = (x) => 1 - (1 - x) ** 3;

// ---------- Çizim ----------
export function drawFishShape(ctx, sp, L, ph, swim, t, night = 0, glowPass = false) {
  const c = sp.c;
  const hh = L * sp.bodyH * 0.5;
  const dim = (col, a = 1) => css(mix(col, '#0a1a33', night * 0.35), a);

  if (glowPass) {
    if (!sp.glow) return;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = L * (0.22 - i * 0.11), y = hh * 0.45;
      const r = L * 0.09;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
      g.addColorStop(0, css(c.glow, 0.9));
      g.addColorStop(1, css(c.glow, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.2, 0, TAU);
      ctx.fill();
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.9);
    g.addColorStop(0, css(c.glow, 0.12 + night * 0.12));
    g.addColorStop(1, css(c.glow, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.9, 0, TAU);
    ctx.fill();
    return;
  }

  const wag = Math.sin(ph) * (0.16 + 0.28 * swim);
  const wag2 = Math.sin(ph - 1.1) * (0.2 + 0.3 * swim);

  // --- kuyruk ---
  ctx.save();
  ctx.translate(-0.33 * L, 0);
  ctx.rotate(wag);
  const tailCol = c.tailc || c.fin;
  let tl, ts;
  switch (sp.tail) {
    case 'fan': tl = 0.42 * L; ts = hh * 1.45; break;
    case 'flag': tl = 0.52 * L; ts = hh * 1.9; break;
    case 'veil': tl = 0.78 * L; ts = hh * 2.1; break;
    case 'round': tl = 0.26 * L; ts = hh * 0.95; break;
    default: tl = 0.32 * L; ts = hh * 1.2;
  }
  const tg = ctx.createLinearGradient(0, 0, -tl, 0);
  tg.addColorStop(0, dim(tailCol, 0.95));
  tg.addColorStop(1, dim(c.fin2 || tailCol, sp.tail === 'veil' || sp.tail === 'flag' ? 0.55 : 0.8));
  ctx.fillStyle = tg;
  ctx.beginPath();
  const w2 = wag2 * ts * 0.35;
  if (sp.tail === 'fork') {
    ctx.moveTo(0, -hh * 0.2);
    ctx.quadraticCurveTo(-tl * 0.5, -ts * 0.45, -tl, -ts + w2);
    ctx.quadraticCurveTo(-tl * 0.55, w2 * 0.5, -tl, ts + w2);
    ctx.quadraticCurveTo(-tl * 0.5, ts * 0.45, 0, hh * 0.2);
  } else {
    ctx.moveTo(0, -hh * 0.22);
    ctx.bezierCurveTo(-tl * 0.35, -ts * 0.9, -tl * 0.8, -ts + w2, -tl, -ts * 0.7 + w2);
    ctx.quadraticCurveTo(-tl * 1.12 - Math.abs(w2) * 0.3, w2, -tl, ts * 0.7 + w2);
    ctx.bezierCurveTo(-tl * 0.8, ts + w2, -tl * 0.35, ts * 0.9, 0, hh * 0.22);
  }
  ctx.closePath();
  ctx.fill();
  // yüzgeç ışınları
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = Math.max(0.6, L * 0.012);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * hh * 0.06);
    ctx.quadraticCurveTo(-tl * 0.5, i * ts * 0.2, -tl * 0.92, i * ts * 0.3 + w2);
    ctx.stroke();
  }
  ctx.restore();

  // --- sırt ve karın yüzgeçleri ---
  const finW = Math.sin(ph * 0.8) * hh * 0.12;
  ctx.fillStyle = dim(c.fin, sp.tail === 'veil' ? 0.75 : 0.85);
  ctx.beginPath();
  if (sp.longFins) {
    ctx.moveTo(0.12 * L, -hh * 0.85);
    ctx.quadraticCurveTo(-0.05 * L, -hh * 2.0, -0.42 * L + finW, -hh * 2.35);
    ctx.quadraticCurveTo(-0.22 * L, -hh * 1.0, -0.26 * L, -hh * 0.45);
    ctx.closePath();
    ctx.moveTo(0.1 * L, hh * 0.85);
    ctx.quadraticCurveTo(-0.05 * L, hh * 2.0, -0.4 * L - finW, hh * 2.3);
    ctx.quadraticCurveTo(-0.22 * L, hh * 1.0, -0.26 * L, hh * 0.45);
    ctx.closePath();
  } else if (sp.tail === 'veil') {
    ctx.moveTo(0.1 * L, -hh * 0.9);
    ctx.quadraticCurveTo(-0.1 * L, -hh * 2.0 + finW, -0.42 * L, -hh * 1.4 + finW);
    ctx.quadraticCurveTo(-0.3 * L, -hh * 0.6, -0.28 * L, -hh * 0.4);
    ctx.closePath();
    ctx.moveTo(0.12 * L, hh * 0.8);
    ctx.quadraticCurveTo(-0.1 * L, hh * 2.2 - finW, -0.46 * L, hh * 1.6 - finW);
    ctx.quadraticCurveTo(-0.3 * L, hh * 0.6, -0.26 * L, hh * 0.4);
    ctx.closePath();
  } else {
    ctx.moveTo(0.1 * L, -hh * 0.92);
    ctx.quadraticCurveTo(-0.04 * L, -hh * 1.65 + finW, -0.24 * L, -hh * 0.62);
    ctx.closePath();
    ctx.moveTo(-0.02 * L, hh * 0.9);
    ctx.quadraticCurveTo(-0.14 * L, hh * 1.35 - finW, -0.24 * L, hh * 0.55);
    ctx.closePath();
  }
  ctx.fill();

  // --- gövde ---
  ctx.beginPath();
  ctx.moveTo(0.5 * L, 0);
  ctx.bezierCurveTo(0.46 * L, -hh * 0.95, 0.12 * L, -hh * 1.12, -0.12 * L, -hh * 0.85);
  ctx.quadraticCurveTo(-0.28 * L, -hh * 0.55, -0.36 * L, -hh * 0.18);
  ctx.lineTo(-0.36 * L, hh * 0.18);
  ctx.quadraticCurveTo(-0.28 * L, hh * 0.55, -0.12 * L, hh * 0.85);
  ctx.bezierCurveTo(0.12 * L, hh * 1.1, 0.46 * L, hh * 0.9, 0.5 * L, 0);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, -hh, 0, hh);
  bg.addColorStop(0, dim(c.top));
  bg.addColorStop(0.55, dim(mix(c.top, c.bottom, 0.6)));
  bg.addColorStop(1, dim(c.bottom));
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawPattern(ctx, sp, L, hh, t, night);
  // parlaklık
  const hl = ctx.createRadialGradient(0.12 * L, -hh * 0.45, 0, 0.12 * L, -hh * 0.45, L * 0.45);
  hl.addColorStop(0, `rgba(255,255,255,${0.35 - night * 0.2})`);
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(-L, -hh * 2, L * 2, hh * 4);
  // solungaç
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = Math.max(0.6, L * 0.015);
  ctx.beginPath();
  ctx.arc(0.36 * L, 0, hh * 0.75, Math.PI * 0.7, Math.PI * 1.3);
  ctx.stroke();
  ctx.restore();

  // göğüs yüzgeci
  ctx.save();
  ctx.translate(0.14 * L, hh * 0.35);
  ctx.rotate(0.7 + Math.sin(ph * 1.4) * 0.35);
  ctx.fillStyle = dim(c.fin, 0.7);
  ctx.beginPath();
  ctx.ellipse(-L * 0.06, 0, L * 0.09, L * 0.035, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // göz
  const er = Math.max(1.3, L * 0.055);
  const ex = 0.31 * L, ey = -hh * 0.18;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#121a22';
  ctx.beginPath();
  ctx.arc(ex + er * 0.15, ey, er * 0.68, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(ex + er * 0.35, ey - er * 0.3, er * 0.25, 0, TAU);
  ctx.fill();
}

function drawPattern(ctx, sp, L, hh, t, night) {
  const c = sp.c;
  switch (sp.pattern) {
    case 'neon': {
      ctx.fillStyle = css(mix('#ff3b5c', '#0a1a33', night * 0.2), 0.9);
      ctx.beginPath();
      ctx.moveTo(-0.4 * L, hh * 0.05);
      ctx.lineTo(0.08 * L, hh * 0.1);
      ctx.lineTo(0.05 * L, hh * 1.2);
      ctx.lineTo(-0.4 * L, hh * 1.2);
      ctx.fill();
      const g = ctx.createLinearGradient(-0.35 * L, 0, 0.45 * L, 0);
      g.addColorStop(0, 'rgba(60,240,255,0.9)');
      g.addColorStop(1, 'rgba(120,200,255,0.95)');
      ctx.fillStyle = g;
      ctx.fillRect(-0.36 * L, -hh * 0.32, 0.8 * L, hh * 0.3);
      break;
    }
    case 'vstripes': {
      ctx.fillStyle = css(c.stripe, 0.78);
      for (const x of [0.3, 0.06, -0.2]) ctx.fillRect(x * L - L * 0.035, -hh * 2, L * 0.07, hh * 4);
      break;
    }
    case 'clown': {
      for (const [x, w] of [[0.27, 0.075], [0.0, 0.085], [-0.28, 0.05]]) {
        ctx.fillStyle = css(c.edge, 0.85);
        ctx.beginPath();
        ctx.ellipse(x * L, 0, w * L * 0.5 + L * 0.014, hh * 1.3, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = c.stripe;
        ctx.beginPath();
        ctx.ellipse(x * L, 0, w * L * 0.5, hh * 1.3, 0, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'tang': {
      ctx.fillStyle = css(c.stripe, 0.85);
      ctx.beginPath();
      ctx.moveTo(0.32 * L, -hh * 0.5);
      ctx.bezierCurveTo(0.1 * L, -hh * 0.95, -0.25 * L, -hh * 0.6, -0.34 * L, -hh * 0.1);
      ctx.bezierCurveTo(-0.15 * L, -hh * 0.35, 0.0, hh * 0.15, 0.2 * L, -hh * 0.05);
      ctx.bezierCurveTo(0.05 * L, -hh * 0.35, 0.25 * L, -hh * 0.35, 0.32 * L, -hh * 0.5);
      ctx.fill();
      break;
    }
    case 'cloud': {
      ctx.fillStyle = 'rgba(255,215,120,0.85)';
      ctx.fillRect(-0.36 * L, -hh * 0.12, 0.8 * L, hh * 0.18);
      ctx.fillStyle = 'rgba(255,90,70,0.6)';
      ctx.beginPath();
      ctx.ellipse(-0.3 * L, 0, 0.08 * L, hh * 0.3, 0, 0, TAU);
      ctx.fill();
      break;
    }
    case 'spots': {
      ctx.fillStyle = 'rgba(40,45,50,0.55)';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.25 - (i % 5) * 0.12), hh * (-0.35 + ((i / 5) | 0) * 0.45), L * 0.03, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'lantern': {
      ctx.fillStyle = css(c.glow, 0.7);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.22 - i * 0.11), hh * 0.45, L * 0.03, 0, TAU);
        ctx.fill();
      }
      break;
    }
  }
  if (sp === undefined) return;
  // gökkuşağı balığına ışık oyunu
  if (sp.name === 'Gökkuşağı Balığı') {
    const x = Math.sin(t * 0.8) * L * 0.4;
    const g = ctx.createLinearGradient(x - L * 0.2, 0, x + L * 0.2, 0);
    g.addColorStop(0, 'rgba(120,255,220,0)');
    g.addColorStop(0.5, 'rgba(120,255,220,0.35)');
    g.addColorStop(1, 'rgba(120,255,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-L, -hh * 2, L * 2, hh * 4);
  }
}

export function drawSnail(ctx, sp, L, ph) {
  const c = sp.c;
  // ayak
  ctx.fillStyle = 'rgba(230,205,170,0.9)';
  ctx.beginPath();
  ctx.ellipse(0, L * 0.18, L * 0.62, L * 0.2, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200,170,130,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(L * 0.45, L * 0.05);
  ctx.lineTo(L * 0.7, -L * 0.2 + Math.sin(ph * 2) * 2);
  ctx.moveTo(L * 0.4, L * 0.05);
  ctx.lineTo(L * 0.58, -L * 0.26 + Math.cos(ph * 2) * 2);
  ctx.stroke();
  // kabuk
  const g = ctx.createRadialGradient(-L * 0.1, -L * 0.15, L * 0.05, 0, 0, L * 0.5);
  g.addColorStop(0, c.bottom);
  g.addColorStop(1, c.top);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, L * 0.45, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = c.fin;
  ctx.lineWidth = Math.max(1, L * 0.06);
  ctx.beginPath();
  for (let a = 0; a < TAU * 2.2; a += 0.2) {
    const r = L * 0.42 * (1 - a / (TAU * 2.4));
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    a ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.arc(-L * 0.15, -L * 0.2, L * 0.1, 0, TAU);
  ctx.fill();
}

export function drawShrimp(ctx, sp, L, ph) {
  const c = sp.c;
  // bacaklar
  ctx.strokeStyle = css(c.fin, 0.8);
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const x = L * (0.15 - i * 0.1), sw = Math.sin(ph * 3 + i) * 2;
    ctx.beginPath();
    ctx.moveTo(x, L * 0.08);
    ctx.lineTo(x + sw, L * 0.3);
    ctx.stroke();
  }
  // gövde (bükülü bölümler)
  for (let i = 0; i < 6; i++) {
    const f = i / 5;
    const x = L * (0.3 - f * 0.65), y = -Math.sin(f * Math.PI) * L * 0.12;
    ctx.fillStyle = css(i % 2 ? c.top : c.bottom, 0.88);
    ctx.beginPath();
    ctx.ellipse(x, y, L * (0.16 - f * 0.05), L * (0.13 - f * 0.04), -f * 0.6, 0, TAU);
    ctx.fill();
  }
  // kuyruk yelpazesi
  ctx.fillStyle = css(c.top, 0.85);
  ctx.beginPath();
  ctx.moveTo(-L * 0.36, 0);
  ctx.lineTo(-L * 0.55, -L * 0.1);
  ctx.lineTo(-L * 0.55, L * 0.12);
  ctx.fill();
  // antenler
  ctx.strokeStyle = css(c.top, 0.7);
  ctx.beginPath();
  ctx.moveTo(L * 0.4, -L * 0.05);
  ctx.quadraticCurveTo(L * 0.8, -L * 0.4 + Math.sin(ph) * 3, L * 1.1, -L * 0.1);
  ctx.moveTo(L * 0.4, -L * 0.02);
  ctx.quadraticCurveTo(L * 0.9, -L * 0.25, L * 1.0, L * 0.1 + Math.cos(ph) * 3);
  ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(L * 0.38, -L * 0.08, Math.max(1, L * 0.04), 0, TAU);
  ctx.fill();
}

export function drawJelly(ctx, sp, L, ph, t, night, glowPass) {
  const c = sp.c;
  const pulse = Math.max(0, Math.sin(ph));
  const R = L * 0.5;
  const bw = R * (1 - 0.14 * pulse), bh = R * 0.85 * (1 + 0.1 * pulse);
  if (glowPass) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, -bh * 0.3, 0, 0, -bh * 0.3, R * 2.4);
    g.addColorStop(0, css(c.glow, 0.18 + night * 0.25));
    g.addColorStop(1, css(c.glow, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -bh * 0.3, R * 2.4, 0, TAU);
    ctx.fill();
    return;
  }
  // dokunaçlar
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const u = i / 8 - 0.5;
    const x0 = u * bw * 1.7;
    ctx.strokeStyle = css(mix(c.top, c.bottom, i / 8), 0.4);
    ctx.lineWidth = Math.max(0.8, L * 0.02);
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    const len = L * (1.2 + 0.4 * Math.sin(i * 1.7));
    for (let s = 1; s <= 8; s++) {
      const f = s / 8;
      ctx.lineTo(x0 + Math.sin(ph * 1.2 - f * 4 + i) * L * 0.08 * f + u * L * 0.2 * f, f * len);
    }
    ctx.stroke();
  }
  // ağız kolları
  for (let i = 0; i < 3; i++) {
    const x0 = (i - 1) * bw * 0.35;
    ctx.strokeStyle = css(c.fin, 0.55);
    ctx.lineWidth = L * 0.07;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.quadraticCurveTo(x0 + Math.sin(ph + i) * L * 0.12, L * 0.4, x0 + Math.sin(ph * 0.8 + i * 2) * L * 0.1, L * 0.75);
    ctx.stroke();
  }
  // çan
  const g = ctx.createRadialGradient(0, -bh * 0.5, 0, 0, -bh * 0.3, R * 1.2);
  g.addColorStop(0, css(c.fin, 0.75));
  g.addColorStop(0.6, css(c.top, 0.45));
  g.addColorStop(1, css(c.bottom, 0.25));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-bw, 0);
  ctx.bezierCurveTo(-bw, -bh * 1.35, bw, -bh * 1.35, bw, 0);
  ctx.quadraticCurveTo(0, -bh * 0.18, -bw, 0);
  ctx.fill();
  ctx.strokeStyle = css('#ffffff', 0.35);
  ctx.lineWidth = 1;
  ctx.stroke();
  // iç halka
  ctx.strokeStyle = css(c.glow, 0.5);
  ctx.lineWidth = Math.max(1, L * 0.03);
  ctx.beginPath();
  ctx.ellipse(0, -bh * 0.45, bw * 0.4, bh * 0.25, 0, 0, TAU);
  ctx.stroke();
}
