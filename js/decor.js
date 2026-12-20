// Akvaryum içi süs ve bitki çizimleri.
import { TAU, seeded, mix, css } from './util.js';

export function drawDecor(ctx, d, x, y, k, t, night = 0, glowPass = false) {
  const r = seeded(d.seed);
  const sway = (ph, sp = 0.8) => Math.sin(t * sp + ph);
  const dim = (c, amt = 0.45) => css(mix(c, '#08142a', night * amt));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (d.type) {
    case 'cave': {
      if (glowPass) break;
      const w = 70 * k, h = 48 * k;
      const g = ctx.createLinearGradient(0, y - h, 0, y);
      g.addColorStop(0, dim('#9b9488'));
      g.addColorStop(1, dim('#5f5a52'));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, y);
      ctx.quadraticCurveTo(x - w * 0.55, y - h * 0.9, x - w * 0.1, y - h);
      ctx.quadraticCurveTo(x + w * 0.4, y - h * 1.1, x + w * 0.5, y);
      ctx.fill();
      ctx.fillStyle = 'rgba(15,20,25,0.85)';
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.2, h * 0.45, 0, Math.PI, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.ellipse(x - w * 0.2, y - h * 0.7, w * 0.12, h * 0.12, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = dim('#5c8a4c');
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x - w * 0.3 + i * w * 0.12, y - h * 0.92 + Math.sin(i) * 4, 4 * k, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'chest': {
      if (glowPass) {
        if (d.open > 0) {
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(x, y - 24 * k, 0, x, y - 24 * k, 50 * k);
          g.addColorStop(0, `rgba(255,220,140,${0.5 * d.open})`);
          g.addColorStop(1, 'rgba(255,220,140,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x - 60 * k, y - 80 * k, 120 * k, 120 * k);
        }
        break;
      }
      const w = 46 * k, h = 26 * k;
      ctx.fillStyle = dim('#6b4528');
      ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = dim('#c9a14a');
      ctx.fillRect(x - w / 2, y - h, w, 3 * k);
      ctx.fillRect(x - 3 * k, y - h, 6 * k, h);
      // kapak
      ctx.save();
      ctx.translate(x - w / 2, y - h);
      ctx.rotate(-(d.open || 0) * 1.1);
      ctx.fillStyle = dim('#7d5230');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.quadraticCurveTo(w, -h * 0.7, w / 2, -h * 0.7);
      ctx.quadraticCurveTo(0, -h * 0.7, 0, 0);
      ctx.fill();
      ctx.fillStyle = dim('#c9a14a');
      ctx.fillRect(w / 2 - 3 * k, -h * 0.7, 6 * k, h * 0.7);
      ctx.restore();
      if (d.open > 0.3) {
        ctx.fillStyle = '#fff4f8';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(x - 12 * k + i * 8 * k, y - h - 2 * k, 4 * k, 0, TAU);
          ctx.fill();
        }
      }
      break;
    }
    case 'ship': {
      if (glowPass) break;
      const w = 150 * k, h = 70 * k;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.12);
      ctx.fillStyle = dim('#5a4030');
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h * 0.5);
      ctx.lineTo(w / 2, -h * 0.7);
      ctx.quadraticCurveTo(w * 0.42, 0, w * 0.2, h * 0.1);
      ctx.lineTo(-w * 0.35, h * 0.1);
      ctx.quadraticCurveTo(-w * 0.5, -h * 0.1, -w / 2, -h * 0.5);
      ctx.fill();
      ctx.strokeStyle = dim('#3d2a1e');
      ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-w / 2 + 8, -h * 0.5 + i * h * 0.15);
        ctx.lineTo(w / 2 - 12, -h * 0.68 + i * h * 0.17);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(10,15,20,0.7)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-w * 0.25 + i * w * 0.2, -h * 0.35, 5 * k, 0, TAU);
        ctx.fill();
      }
      // kırık direk
      ctx.strokeStyle = dim('#4a3426');
      ctx.lineWidth = 6 * k;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.6);
      ctx.lineTo(w * 0.08, -h * 1.6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(230,220,200,0.35)';
      ctx.beginPath();
      ctx.moveTo(w * 0.06, -h * 1.5);
      ctx.lineTo(w * 0.35, -h * 1.2);
      ctx.lineTo(w * 0.05, -h * 0.9);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'marimo': {
      if (glowPass) break;
      const R = 15 * k;
      const by = y - R * 0.8 + Math.sin(t * 0.6 + d.seed) * 1.2;
      const g = ctx.createRadialGradient(x - R * 0.3, by - R * 0.35, R * 0.1, x, by, R);
      g.addColorStop(0, dim('#9bd36a'));
      g.addColorStop(1, dim('#2f6b2a'));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, by, R, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,255,170,0.25)';
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU, rr = R * (0.6 + r() * 0.45);
        ctx.fillRect(x + Math.cos(a) * rr, by + Math.sin(a) * rr, 1.4, 1.4);
      }
      break;
    }
    case 'pebble': {
      if (glowPass) break;
      const cols = ['#b9b2a6', '#8f8a80', '#d6cfc2', '#7d8a8c'];
      for (let i = 0; i < 4; i++) {
        const w = (8 + r() * 10) * k, h = w * (0.55 + r() * 0.2);
        const px = x + (i - 1.5) * 12 * k + r() * 4, py = y - h * 0.5 + i % 2 * 3 * k;
        const g = ctx.createLinearGradient(px, py - h, px, py + h);
        const c = cols[i];
        g.addColorStop(0, dim(mix(c, '#ffffff', 0.25)));
        g.addColorStop(1, dim(mix(c, '#000000', 0.25)));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(px, py, w, h, r() * 0.4 - 0.2, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'grass': {
      if (glowPass) break;
      const n = 8;
      for (let i = 0; i < n; i++) {
        const bx = x + (i - n / 2) * 4 * k;
        const H = (80 + r() * 90) * k;
        const ph = r() * TAU;
        const sw = sway(ph, 0.7) * 14 * k + sway(ph * 2, 1.7) * 3 * k;
        const c = mix('#5fae5a', '#2e7a46', r());
        ctx.fillStyle = dim(c);
        const w = 3.2 * k;
        ctx.beginPath();
        ctx.moveTo(bx - w, y);
        ctx.quadraticCurveTo(bx - w + sw * 0.3, y - H * 0.55, bx + sw, y - H);
        ctx.quadraticCurveTo(bx + w + sw * 0.3, y - H * 0.55, bx + w, y);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'fern': {
      if (glowPass) break;
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.32 + sway(i + d.seed, 0.6) * 0.06;
        const L = (40 + r() * 30) * k;
        const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
        ctx.save();
        ctx.translate((x + ex) / 2, (y + ey) / 2);
        ctx.rotate(a);
        const g = ctx.createLinearGradient(-L / 2, 0, L / 2, 0);
        g.addColorStop(0, dim('#234f2c'));
        g.addColorStop(1, dim('#4f9a4c'));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, L / 2, L * 0.13, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(190,240,170,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-L / 2, 0);
        ctx.lineTo(L / 2, 0);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'redplant': {
      if (glowPass) break;
      for (let s = 0; s < 4; s++) {
        const bx = x + (s - 1.5) * 9 * k;
        const H = (70 + r() * 60) * k;
        const ph = r() * TAU;
        const segs = 9;
        let px = bx, py = y;
        ctx.strokeStyle = dim('#7d4b3a');
        ctx.lineWidth = 1.6 * k;
        ctx.beginPath();
        ctx.moveTo(px, py);
        const pts = [];
        for (let i = 1; i <= segs; i++) {
          const f = i / segs;
          const nx = bx + sway(ph + f * 2, 0.6) * 8 * k * f;
          const ny = y - H * f;
          ctx.lineTo(nx, ny);
          pts.push([nx, ny, f]);
        }
        ctx.stroke();
        for (const [nx, ny, f] of pts) {
          const c = mix('#8ab04f', '#e2553b', f);
          ctx.fillStyle = dim(c);
          const lw = (7 + 3 * (1 - f)) * k;
          ctx.beginPath();
          ctx.ellipse(nx - lw * 0.7, ny, lw, lw * 0.35, -0.5, 0, TAU);
          ctx.ellipse(nx + lw * 0.7, ny, lw, lw * 0.35, 0.5, 0, TAU);
          ctx.fill();
        }
      }
      break;
    }
    case 'wood': {
      if (glowPass) break;
      const branch = (x0, y0, a, L, w, depth) => {
        const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L;
        ctx.strokeStyle = dim(mix('#5a3d2b', '#8a6446', depth / 3));
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * L * 0.4, (y0 + y1) / 2, x1, y1);
        ctx.stroke();
        if (depth > 0) {
          branch(x1, y1, a - 0.35 - r() * 0.3, L * 0.65, w * 0.6, depth - 1);
          if (r() < 0.8) branch(x1, y1, a + 0.3 + r() * 0.3, L * 0.6, w * 0.55, depth - 1);
        }
      };
      branch(x - 30 * k, y, -0.9, 55 * k, 9 * k, 3);
      branch(x + 10 * k, y, -2.1, 45 * k, 7 * k, 2);
      break;
    }
    case 'coral':
    case 'glowcoral': {
      const glow = d.type === 'glowcoral';
      if (glowPass && !glow) break;
      const base = glow ? '#4fe6ff' : pickFrom(r, ['#ff8fa3', '#c77dff', '#ffa45c']);
      const tip = glow ? '#c9ffff' : '#ffe0e8';
      const branch = (x0, y0, a, L, w, depth) => {
        const s = sway(depth + d.seed, 0.5) * 0.04;
        const x1 = x0 + Math.cos(a + s) * L, y1 = y0 + Math.sin(a + s) * L;
        ctx.strokeStyle = glowPass ? css(base, 0.5 + 0.3 * Math.sin(t * 1.5 + depth)) : glow ? css(mix(base, '#0b2540', 0.5 + night * 0.2)) : dim(mix(base, tip, (3 - depth) / 4), 0.35);
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        if (depth > 0) {
          branch(x1, y1, a - 0.45 - r() * 0.2, L * 0.75, w * 0.72, depth - 1);
          branch(x1, y1, a + 0.4 + r() * 0.25, L * 0.72, w * 0.72, depth - 1);
        } else {
          ctx.fillStyle = glowPass ? css(tip, 0.8) : dim(tip, 0.3);
          ctx.beginPath();
          ctx.arc(x1, y1, w * 0.8, 0, TAU);
          ctx.fill();
        }
      };
      if (glowPass) ctx.globalCompositeOperation = 'lighter';
      branch(x, y, -Math.PI / 2, 30 * k, 7 * k, 3);
      break;
    }
    case 'fan': {
      if (glowPass) break;
      const c = pickFrom(r, ['#b04dd6', '#ff7a4d', '#e0457b']);
      const R = 60 * k;
      const s = sway(d.seed, 0.5) * 0.05;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s);
      ctx.strokeStyle = dim(c, 0.4);
      ctx.lineWidth = 1.4 * k;
      for (let i = 0; i <= 14; i++) {
        const a = Math.PI + (i / 14) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.6, Math.cos(a) * R, Math.sin(a) * R * 0.95);
        ctx.stroke();
      }
      for (let j = 1; j <= 4; j++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, R * j / 4, R * 0.95 * j / 4, 0, Math.PI, TAU);
        ctx.stroke();
      }
      ctx.lineWidth = 4 * k;
      ctx.strokeStyle = dim(mix(c, '#000', 0.3));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -R * 0.3);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'anemone': {
      if (glowPass) break;
      const c = pickFrom(r, ['#d36bd6', '#ff8fb8', '#9fe06b']);
      ctx.fillStyle = dim('#7a3b6e');
      ctx.beginPath();
      ctx.ellipse(x, y - 6 * k, 22 * k, 9 * k, 0, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 26; i++) {
        const u = i / 25 - 0.5;
        const bx = x + u * 40 * k;
        const H = (30 + r() * 22) * k * (1 - Math.abs(u) * 0.8);
        const sw = sway(i * 0.5 + d.seed, 1.1) * 10 * k;
        ctx.strokeStyle = dim(mix(c, '#ffffff', r() * 0.3), 0.35);
        ctx.lineWidth = 3.2 * k;
        ctx.beginPath();
        ctx.moveTo(bx, y - 8 * k);
        ctx.quadraticCurveTo(bx + sw * 0.4 + u * 20 * k, y - 8 * k - H * 0.6, bx + sw + u * 26 * k, y - 8 * k - H);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

function pickFrom(r, arr) {
  return arr[Math.floor(r() * arr.length)];
}
