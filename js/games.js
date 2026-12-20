// Zekâ oyunları: sudoku, Türk daması, 2048, hafıza, mayın tarlası, XOX, 15 bulmacası.
const $ = (id) => document.getElementById(id);
const rint = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const GAMES = [
  { id: 'sudoku', name: 'Sudoku', ico: '🔢', desc: 'Her satır, sütun ve kutuda 1–9 bir kez.' },
  { id: 'dama', name: 'Dama', ico: '⚪', desc: 'Türk daması, bilgisayara karşı.' },
  { id: 'g2048', name: '2048', ico: '🟨', desc: 'Kaydır, aynı sayıları birleştir.' },
  { id: 'memory', name: 'Hafıza', ico: '🃏', desc: 'Eşleri bul, en az hamlede bitir.' },
  { id: 'mines', name: 'Mayın Tarlası', ico: '💣', desc: 'Sayılara bak, mayınları işaretle.' },
  { id: 'xox', name: 'XOX', ico: '❌', desc: 'Üçü yan yana: bilgisayara karşı.' },
  { id: 'fifteen', name: '15 Bulmaca', ico: '🧩', desc: 'Kaydırarak sayıları sırala.' },
];

export class Games {
  constructor(ui, game) {
    this.ui = ui;
    this.game = game;
    this.cur = null;
    this.timer = null;
    document.addEventListener('keydown', (e) => this.key(e));
  }
  get st() { const s = this.game.s; return s.games || (s.games = { best: {}, played: {} }); }
  sfx(k = 'click') { try { this.game.sfx[k](); } catch (e) {} }
  save() { this.game.save(); }

  open(id) {
    $('games').classList.add('open');
    if (id && GAMES.some((x) => x.id === id)) this.start(id); else this.menu();
  }
  close() {
    $('games').classList.remove('open');
    this.stopTimer();
    this.cur = null;
    this.save();
  }
  stopTimer() { clearInterval(this.timer); this.timer = null; }

  frame(title, body, side = '') {
    $('gmBody').innerHTML = `<div class="gm-head"><button class="gm-back" id="gmBack">‹ Oyunlar</button><b>${title}</b><span id="gmStat"></span></div>
      <div class="gm-main"><div class="gm-board" id="gmBoard">${body}</div><div class="gm-side" id="gmSide">${side}</div></div>`;
    $('gmBack').onclick = () => { this.stopTimer(); this.cur = null; this.menu(); };
  }
  stat(t) { const el = $('gmStat'); if (el) el.textContent = t; }
  win(msg, key, score, lowerBetter = true, extra = null) {
    const best = this.st.best;
    let rec = false;
    if (key != null && score != null && !(lowerBetter && score <= 0) && (best[key] == null || (lowerBetter && best[key] <= 0) || (lowerBetter ? score < best[key] : score > best[key]))) { best[key] = score; rec = true; }
    this.st.played[this.cur] = (this.st.played[this.cur] || 0) + 1;
    this.save();
    this.sfx('chime');
    const el = document.createElement('div');
    el.className = 'gm-win';
    el.innerHTML = `<div><b>${msg}</b>${rec ? '<small>Yeni rekor! ✨</small>' : ''}${extra ? `<button id="gmExtra" class="ghost">${extra[0]}</button>` : ''}<button id="gmAgain">Yeniden oyna</button></div>`;
    $('gmBoard').appendChild(el);
    $('gmAgain').onclick = () => this.start(this.cur);
    if (extra) $('gmExtra').onclick = () => { el.remove(); extra[1](); };
  }

  menu() {
    const best = this.st.best;
    const bestTxt = (g) => ({
      sudoku: best.sudoku_kolay != null || best.sudoku_orta != null || best.sudoku_zor != null ? `en iyi ${['kolay', 'orta', 'zor'].filter((k) => best['sudoku_' + k] != null).map((k) => k + ' ' + mmss(best['sudoku_' + k])).join(' · ')}` : '',
      dama: best.dama != null ? `${best.dama} galibiyet` : '',
      g2048: best.g2048 != null ? `rekor ${best.g2048}` : '',
      memory: best.memory != null ? `en az ${best.memory} hamle` : '',
      mines: best.mines != null ? `en iyi ${mmss(best.mines)}` : '',
      xox: best.xox != null ? `${best.xox} galibiyet` : '',
      fifteen: best.fifteen != null ? `en az ${best.fifteen} hamle` : '',
    }[g.id]);
    $('gmBody').innerHTML = `<div class="gm-title"><b>Oyun Kutusu</b><small>Kısa bir mola, biraz zihin jimnastiği.</small></div>
      <div class="gm-grid">${GAMES.map((g) => `<button class="gm-card" data-g="${g.id}"><span class="gm-ico">${g.ico}</span><b>${g.name}</b><small>${g.desc}</small><em>${bestTxt(g) || ''}</em></button>`).join('')}</div>`;
    $('gmBody').querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => this.start(b.dataset.g)));
  }

  start(id) {
    this.stopTimer();
    this.cur = id;
    this.sfx();
    ({ sudoku: () => this.sudoku(), dama: () => this.dama(), g2048: () => this.g2048(), memory: () => this.memory(), mines: () => this.mines(), xox: () => this.xox(), fifteen: () => this.fifteen() })[id]();
  }

  key(e) {
    if (!$('games') || !$('games').classList.contains('open')) return;
    if (e.key === 'Escape') return this.close();
    if (this.cur === 'g2048') {
      const d = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key];
      if (d) { e.preventDefault(); this.g2048Move(d); }
    }
    if (this.cur === 'sudoku' && this.sd && /^[1-9]$/.test(e.key)) this.sdPut(+e.key);
    if (this.cur === 'sudoku' && this.sd && (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0')) this.sdPut(0);
  }

  // ================= SUDOKU =================
  sudoku(level) {
    const lv = level || this.st.sdLevel || 'kolay';
    this.st.sdLevel = lv;
    const holes = { kolay: 38, orta: 47, zor: 54 }[lv];
    const sol = Array(81).fill(0);
    const ok = (g, i, v) => {
      const r = Math.floor(i / 9), c = i % 9, br = r - (r % 3), bc = c - (c % 3);
      for (let k = 0; k < 9; k++) {
        if (g[r * 9 + k] === v || g[k * 9 + c] === v) return false;
        if (g[(br + Math.floor(k / 3)) * 9 + bc + (k % 3)] === v) return false;
      }
      return true;
    };
    const fill = (g, i = 0) => {
      if (i === 81) return true;
      for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) if (ok(g, i, v)) { g[i] = v; if (fill(g, i + 1)) return true; g[i] = 0; }
      return false;
    };
    fill(sol);
    const count = (g, lim = 2) => {
      let n = 0;
      const rec = () => {
        let best = -1, bestOpts = null;
        for (let i = 0; i < 81; i++) if (!g[i]) {
          const opts = [];
          for (let v = 1; v <= 9; v++) if (ok(g, i, v)) opts.push(v);
          if (!opts.length) return;
          if (!bestOpts || opts.length < bestOpts.length) { best = i; bestOpts = opts; if (opts.length === 1) break; }
        }
        if (best < 0) { n++; return; }
        for (const v of bestOpts) { g[best] = v; rec(); g[best] = 0; if (n >= lim) return; }
      };
      rec();
      return n;
    };
    const puz = sol.slice();
    let removed = 0;
    for (const i of shuffle([...Array(81).keys()])) {
      if (removed >= holes) break;
      const keep = puz[i];
      puz[i] = 0;
      if (count(puz.slice()) !== 1) puz[i] = keep; else removed++;
    }
    this.sd = { sol, puz, cur: puz.slice(), sel: -1, notes: Array.from({ length: 81 }, () => new Set()), noteMode: false, t0: Date.now(), mistakes: 0, lv, done: false };
    const side = `<div class="seg gm-lv">${['kolay', 'orta', 'zor'].map((k) => `<button data-lv="${k}" class="${k === lv ? 'on' : ''}">${k}</button>`).join('')}</div>
      <div class="sd-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => `<button data-v="${v}">${v}</button>`).join('')}<button data-v="0">⌫</button><button id="sdNote">✎ not</button><button id="sdHint">💡</button></div>
      <p class="gm-tip">Bir kareye dokun, sonra sayı seç. "not" ile küçük notlar al.</p>`;
    this.frame('Sudoku', '<div class="sd" id="sdGrid"></div>', side);
    $('gmSide').querySelectorAll('[data-lv]').forEach((b) => (b.onclick = () => this.sudoku(b.dataset.lv)));
    $('gmSide').querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => this.sdPut(+b.dataset.v)));
    $('sdNote').onclick = () => { this.sd.noteMode = !this.sd.noteMode; $('sdNote').classList.toggle('on', this.sd.noteMode); };
    $('sdHint').onclick = () => {
      const d = this.sd;
      let i = d.sel >= 0 && !d.puz[d.sel] && d.cur[d.sel] !== d.sol[d.sel] ? d.sel : d.cur.findIndex((v, k) => v !== d.sol[k]);
      if (i < 0) return;
      d.cur[i] = d.sol[i];
      d.sel = i;
      this.sdRender();
      this.sdCheck();
    };
    this.timer = setInterval(() => this.stat(`${lv} · ${mmss((Date.now() - this.sd.t0) / 1000)} · hata ${this.sd.mistakes}`), 500);
    this.sdRender();
  }
  sdRender() {
    const d = this.sd, selV = d.sel >= 0 ? d.cur[d.sel] : 0;
    const sr = Math.floor(d.sel / 9), sc = d.sel % 9;
    $('sdGrid').innerHTML = d.cur.map((v, i) => {
      const r = Math.floor(i / 9), c = i % 9;
      const cls = ['sd-c', d.puz[i] ? 'fix' : '', i === d.sel ? 'sel' : '', d.sel >= 0 && (r === sr || c === sc || (Math.floor(r / 3) === Math.floor(sr / 3) && Math.floor(c / 3) === Math.floor(sc / 3))) ? 'rel' : '',
        v && v === selV ? 'same' : '', v && !d.puz[i] && v !== d.sol[i] ? 'bad' : '', c % 3 === 2 && c < 8 ? 'br' : '', r % 3 === 2 && r < 8 ? 'bb' : ''].join(' ');
      const inner = v ? v : d.notes[i].size ? `<span class="sd-n">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<i>${d.notes[i].has(k) ? k : ''}</i>`).join('')}</span>` : '';
      return `<button class="${cls}" data-i="${i}">${inner}</button>`;
    }).join('');
    $('sdGrid').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { d.sel = +b.dataset.i; this.sdRender(); }));
  }
  sdPut(v) {
    const d = this.sd;
    if (!d || d.done || d.sel < 0 || d.puz[d.sel]) return;
    if (d.noteMode && v) { const n = d.notes[d.sel]; n.has(v) ? n.delete(v) : n.add(v); this.sdRender(); return; }
    d.cur[d.sel] = v;
    if (v) d.notes[d.sel].clear();
    if (v && v !== d.sol[d.sel]) { d.mistakes++; this.sfx('plop'); } else this.sfx();
    this.sdRender();
    this.sdCheck();
  }
  sdCheck() {
    const d = this.sd;
    if (d.cur.every((v, i) => v === d.sol[i])) {
      d.done = true;
      this.stopTimer();
      const sec = Math.round((Date.now() - d.t0) / 1000);
      this.win(`Tebrikler! ${mmss(sec)} sürede çözdün.`, 'sudoku_' + d.lv, sec);
    }
  }

  // ================= TÜRK DAMASI =================
  dama() {
    const B = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (let c = 0; c < 8; c++) { B[1][c] = { s: 'b', k: false }; B[2][c] = { s: 'b', k: false }; B[5][c] = { s: 'w', k: false }; B[6][c] = { s: 'w', k: false }; }
    this.dm = { B, turn: 'w', sel: null, moves: [], over: false, last: null };
    this.frame('Dama', '<div class="dm" id="dmGrid"></div>', `<p class="gm-tip"><b>Türk daması:</b> Taşlar ileri ve yana bir kare gider, geriye gidemez. Yeme zorunludur; en çok taş yiyen hamle seçilmelidir. Son sıraya varan taş "dama" olur ve dört yöne istediği kadar gider.</p><p class="gm-tip">Sen beyaz taşlarla oynuyorsun; oynayabileceğin taşlar kesikli çizgiyle işaretli.</p><button class="gm-btn" id="dmNew">Yeni oyun</button>`);
    $('dmNew').onclick = () => this.dama();
    this.dmMoves();
    this.dmRender();
  }
  dmCaps(B, r, c, p, prevDir, path, caps, out) {
    const dirs = p.k ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[p.s === 'w' ? -1 : 1, 0], [0, 1], [0, -1]];
    let found = false;
    for (const [dr, dc] of dirs) {
      if (prevDir && dr === -prevDir[0] && dc === -prevDir[1]) continue;
      if (p.k) {
        let rr = r + dr, cc = c + dc;
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && !B[rr][cc]) { rr += dr; cc += dc; }
        if (!(rr >= 0 && rr < 8 && cc >= 0 && cc < 8) || B[rr][cc].s === p.s) continue;
        const er = rr, ec = cc;
        rr += dr; cc += dc;
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && !B[rr][cc]) {
          found = true;
          const cap = B[er][ec];
          B[er][ec] = null; B[r][c] = null; B[rr][cc] = p;
          this.dmCaps(B, rr, cc, p, [dr, dc], [...path, [rr, cc]], [...caps, [er, ec]], out);
          B[rr][cc] = null; B[r][c] = p; B[er][ec] = cap;
          rr += dr; cc += dc;
        }
      } else {
        const er = r + dr, ec = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
        if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
        if (!B[er][ec] || B[er][ec].s === p.s || B[lr][lc]) continue;
        found = true;
        const cap = B[er][ec];
        B[er][ec] = null; B[r][c] = null; B[lr][lc] = p;
        this.dmCaps(B, lr, lc, p, [dr, dc], [...path, [lr, lc]], [...caps, [er, ec]], out);
        B[lr][lc] = null; B[r][c] = p; B[er][ec] = cap;
      }
    }
    if (!found && caps.length) out.push({ path, caps });
  }
  dmLegal(B, side) {
    let caps = [], simple = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = B[r][c];
      if (!p || p.s !== side) continue;
      const out = [];
      this.dmCaps(B, r, c, p, null, [[r, c]], [], out);
      caps.push(...out);
      const dirs = p.k ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[side === 'w' ? -1 : 1, 0], [0, 1], [0, -1]];
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && !B[rr][cc]) {
          simple.push({ path: [[r, c], [rr, cc]], caps: [] });
          if (!p.k) break;
          rr += dr; cc += dc;
        }
      }
    }
    if (caps.length) { const mx = Math.max(...caps.map((m) => m.caps.length)); return caps.filter((m) => m.caps.length === mx); }
    return simple;
  }
  dmApply(B, m) {
    const [r0, c0] = m.path[0], [r1, c1] = m.path[m.path.length - 1];
    const p = B[r0][c0];
    B[r0][c0] = null;
    for (const [r, c] of m.caps) B[r][c] = null;
    B[r1][c1] = { ...p, k: p.k || (p.s === 'w' && r1 === 0) || (p.s === 'b' && r1 === 7) };
  }
  dmMoves() { const d = this.dm; d.moves = this.dmLegal(d.B, d.turn); }
  dmRender() {
    const d = this.dm, targets = d.sel ? d.moves.filter((m) => m.path[0][0] === d.sel[0] && m.path[0][1] === d.sel[1]).map((m) => m.path[m.path.length - 1]) : [];
    const movable = new Set(d.turn === 'w' ? d.moves.map((m) => m.path[0].join(',')) : []);
    let html = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = d.B[r][c], tgt = targets.some(([a, b]) => a === r && b === c);
      const last = d.last && d.last.some(([a, b]) => a === r && b === c);
      html += `<button class="dm-c ${(r + c) % 2 ? 'dd' : ''} ${tgt ? 'tg' : ''} ${last ? 'ls' : ''} ${d.sel && d.sel[0] === r && d.sel[1] === c ? 'sel' : ''}" data-r="${r}" data-c="${c}">${p ? `<i class="dm-p ${p.s} ${p.k ? 'k' : ''} ${movable.has(r + ',' + c) ? 'mv' : ''}"></i>` : ''}</button>`;
    }
    $('dmGrid').innerHTML = html;
    const cnt = (s) => d.B.flat().filter((p) => p && p.s === s).length;
    this.stat(`sen ${cnt('w')} · bilgisayar ${cnt('b')}${d.turn === 'b' && !d.over ? ' · düşünüyor…' : ''}`);
    $('dmGrid').querySelectorAll('.dm-c').forEach((b) => (b.onclick = () => this.dmTap(+b.dataset.r, +b.dataset.c)));
  }
  dmTap(r, c) {
    const d = this.dm;
    if (d.over || d.turn !== 'w') return;
    const p = d.B[r][c];
    if (p && p.s === 'w') {
      if (!d.moves.some((m) => m.path[0][0] === r && m.path[0][1] === c)) { this.ui.toast(d.moves[0] && d.moves[0].caps.length ? 'Yeme zorunlu! Yiyebilen taşı oynamalısın.' : 'Bu taş şu an hareket edemez.'); return; }
      d.sel = [r, c];
      this.sfx();
      return this.dmRender();
    }
    if (!d.sel) return;
    const m = d.moves.find((m) => m.path[0][0] === d.sel[0] && m.path[0][1] === d.sel[1] && m.path[m.path.length - 1][0] === r && m.path[m.path.length - 1][1] === c);
    if (!m) return;
    this.dmDo(m);
  }
  dmDo(m) {
    const d = this.dm;
    this.dmApply(d.B, m);
    d.last = m.path;
    d.sel = null;
    this.sfx(m.caps.length ? 'plop' : 'click');
    d.turn = d.turn === 'w' ? 'b' : 'w';
    this.dmMoves();
    if (!d.moves.length || !d.B.flat().some((p) => p && p.s === d.turn)) {
      d.over = true;
      this.dmRender();
      const won = d.turn === 'b';
      if (won) this.st.best.dama = (this.st.best.dama || 0) + 1;
      return this.win(won ? 'Kazandın! 🎉' : 'Bilgisayar kazandı. Bir daha?', null, null);
    }
    this.dmRender();
    if (d.turn === 'b') setTimeout(() => { if (this.dm === d) this.dmAI(); }, 550);
  }
  dmAI() {
    const d = this.dm;
    if (this.cur !== 'dama' || d.over) return;
    const val = (B) => B.flat().reduce((a, p) => a + (p ? (p.s === 'b' ? 1 : -1) * (p.k ? 3 : 1) : 0), 0);
    let best = null, bestScore = -1e9;
    for (const m of d.moves) {
      const B2 = d.B.map((row) => row.map((p) => (p ? { ...p } : null)));
      this.dmApply(B2, m);
      const replies = this.dmLegal(B2, 'w');
      let worst = 1e9;
      for (const rm of replies.slice(0, 40)) {
        const B3 = B2.map((row) => row.map((p) => (p ? { ...p } : null)));
        this.dmApply(B3, rm);
        worst = Math.min(worst, val(B3));
      }
      if (!replies.length) worst = 100;
      const [er] = m.path[m.path.length - 1];
      const score = worst * 10 + er * 0.1 + Math.random() * 0.5;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (best) this.dmDo(best);
  }

  // ================= 2048 =================
  g2048() {
    this.g = { b: Array(16).fill(0), score: 0, over: false };
    this.gAdd(); this.gAdd();
    this.frame('2048', '<div class="g48" id="g48"></div>', `<p class="gm-tip">Parmağınla kaydır ya da ok tuşlarını kullan. Aynı sayılar birleşir.</p><div class="g48-arrows"><button data-d="U">↑</button><button data-d="L">←</button><button data-d="R">→</button><button data-d="D">↓</button></div><button class="gm-btn" id="g48New">Yeni oyun</button>`);
    $('g48New').onclick = () => this.g2048();
    $('gmSide').querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => this.g2048Move(b.dataset.d)));
    let sx = 0, sy = 0;
    const el = $('g48');
    el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointerup', (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      this.g2048Move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
    });
    this.gRender();
  }
  gAdd() { const e = this.g.b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (e.length) this.g.b[e[rint(e.length)]] = Math.random() < 0.9 ? 2 : 4; }
  g2048Move(dir) {
    const g = this.g;
    if (!g || g.over) return;
    const idx = (r, c) => ({ L: r * 4 + c, R: r * 4 + 3 - c, U: c * 4 + r, D: (3 - c) * 4 + r })[dir];
    let moved = false;
    for (let r = 0; r < 4; r++) {
      const line = [0, 1, 2, 3].map((c) => g.b[idx(r, c)]).filter(Boolean);
      for (let i = 0; i < line.length - 1; i++) if (line[i] === line[i + 1]) { line[i] *= 2; g.score += line[i]; line.splice(i + 1, 1); }
      while (line.length < 4) line.push(0);
      line.forEach((v, c) => { if (g.b[idx(r, c)] !== v) moved = true; g.b[idx(r, c)] = v; });
    }
    if (!moved) return;
    this.gAdd();
    this.sfx();
    this.gRender();
    const canMove = g.b.some((v, i) => !v || (i % 4 < 3 && v === g.b[i + 1]) || (i < 12 && v === g.b[i + 4]));
    if (g.b.includes(2048) && !g.won) { g.won = true; this.win('2048! Harikasın 🎉', 'g2048', g.score, false, ['Devam et', () => {}]); this.gRender(); }
    else if (!canMove) { g.over = true; this.win(`Oyun bitti · ${g.score} puan`, 'g2048', g.score, false); this.gRender(); }
  }
  gRender() {
    const g = this.g;
    $('g48').innerHTML = g.b.map((v) => `<div class="g48-c v${v}">${v || ''}</div>`).join('');
    this.stat(`puan ${g.score} · rekor ${this.st.best.g2048 || 0}`);
  }

  // ================= HAFIZA =================
  memory() {
    const E = shuffle(['🐠', '🌙', '☕', '📚', '🌸', '🎧', '🍂', '⭐', '🐢', '🍋', '🎈', '🪴']).slice(0, 8);
    this.mm = { cards: shuffle([...E, ...E]).map((e) => ({ e, open: false, done: false })), first: null, lock: false, moves: 0, t0: Date.now() };
    this.frame('Hafıza', '<div class="mm" id="mmGrid"></div>', `<p class="gm-tip">İki kart aç, eşleri bul. Ne kadar az hamle, o kadar iyi.</p><button class="gm-btn" id="mmNew">Karıştır</button>`);
    $('mmNew').onclick = () => this.memory();
    this.mmRender();
  }
  mmRender() {
    const m = this.mm;
    $('mmGrid').innerHTML = m.cards.map((c, i) => `<button class="mm-c ${c.open || c.done ? 'open' : ''} ${c.done ? 'done' : ''}" data-i="${i}"><span class="f">${c.e}</span><span class="b">✦</span></button>`).join('');
    this.stat(`hamle ${m.moves}${this.st.best.memory ? ' · rekor ' + this.st.best.memory : ''}`);
    $('mmGrid').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => this.mmTap(+b.dataset.i)));
  }
  mmTap(i) {
    const m = this.mm, c = m.cards[i];
    if (m.lock || c.open || c.done) return;
    c.open = true;
    this.sfx();
    if (m.first == null) { m.first = i; return this.mmRender(); }
    m.moves++;
    const a = m.cards[m.first];
    if (a.e === c.e) {
      a.done = c.done = true;
      m.first = null;
      this.mmRender();
      if (m.cards.every((x) => x.done)) this.win(`Bitti! ${m.moves} hamle`, 'memory', m.moves);
    } else {
      m.lock = true;
      this.mmRender();
      setTimeout(() => { a.open = c.open = false; m.first = null; m.lock = false; if (this.mm === m && this.cur === 'memory') this.mmRender(); }, 750);
    }
  }

  // ================= MAYIN TARLASI =================
  mines() {
    const N = 9, M = 10;
    this.mn = { N, M, cells: Array.from({ length: N * N }, () => ({ m: false, o: false, f: false, n: 0 })), started: false, over: false, flag: false, t0: 0 };
    this.frame('Mayın Tarlası', '<div class="mn" id="mnGrid"></div>', `<button class="gm-btn" id="mnFlag">🚩 Bayrak modu: kapalı</button><p class="gm-tip">Dokun: kareyi aç. Basılı tut ya da bayrak modunu aç: mayını işaretle. Sayılar çevredeki mayın sayısı.</p><button class="gm-btn" id="mnNew">Yeni oyun</button>`);
    $('mnNew').onclick = () => this.mines();
    $('mnFlag').onclick = () => { this.mn.flag = !this.mn.flag; $('mnFlag').textContent = `🚩 Bayrak modu: ${this.mn.flag ? 'açık' : 'kapalı'}`; $('mnFlag').classList.toggle('on', this.mn.flag); };
    this.timer = setInterval(() => { const m = this.mn; if (m.started && !m.over) this.stat(`🚩 ${m.M - m.cells.filter((c) => c.f).length} · ${mmss((Date.now() - m.t0) / 1000)}`); }, 500);
    this.mnRender();
  }
  mnNb(i) { const N = this.mn.N, r = Math.floor(i / N), c = i % N, o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) o.push(rr * N + cc); } return o; }
  mnRender() {
    const m = this.mn;
    $('mnGrid').innerHTML = m.cells.map((c, i) => `<button class="mn-c ${c.o ? 'o' : ''} ${c.o && c.m ? 'boom' : ''} n${c.n}" data-i="${i}">${c.o ? (c.m ? '💣' : c.n || '') : c.f ? '🚩' : ''}</button>`).join('');
    if (!m.started) this.stat(`🚩 ${m.M}`);
    $('mnGrid').querySelectorAll('[data-i]').forEach((b) => {
      let tm = null, long = false;
      b.onpointerdown = () => { long = false; tm = setTimeout(() => { long = true; this.mnFlagAt(+b.dataset.i); }, 420); };
      b.onpointerup = b.onpointerleave = () => clearTimeout(tm);
      b.onclick = () => { if (long) return; m.flag ? this.mnFlagAt(+b.dataset.i) : this.mnOpen(+b.dataset.i); };
      b.oncontextmenu = (e) => { e.preventDefault(); this.mnFlagAt(+b.dataset.i); };
    });
  }
  mnFlagAt(i) { const c = this.mn.cells[i]; if (this.mn.over || c.o) return; c.f = !c.f; this.sfx(); this.mnRender(); }
  mnOpen(i) {
    const m = this.mn, c = m.cells[i];
    if (m.over || c.o || c.f) return;
    if (!m.started) {
      const safe = new Set([i, ...this.mnNb(i)]);
      const pool = shuffle([...Array(m.N * m.N).keys()].filter((k) => !safe.has(k))).slice(0, m.M);
      pool.forEach((k) => (m.cells[k].m = true));
      m.cells.forEach((cc, k) => (cc.n = this.mnNb(k).filter((j) => m.cells[j].m).length));
      m.started = true;
      m.t0 = Date.now();
    }
    if (c.m) {
      m.over = true;
      m.cells.forEach((cc) => { if (cc.m) cc.o = true; });
      this.mnRender();
      this.sfx('plop');
      return this.win('Bom! Bir dahakine 💥', null, null);
    }
    const st = [i];
    while (st.length) {
      const k = st.pop(), cc = m.cells[k];
      if (cc.o || cc.f) continue;
      cc.o = true;
      if (!cc.n) st.push(...this.mnNb(k));
    }
    this.sfx();
    this.mnRender();
    if (m.cells.every((cc) => cc.m || cc.o)) {
      m.over = true;
      const sec = Math.round((Date.now() - m.t0) / 1000);
      this.win(`Temizledin! ${mmss(sec)}`, 'mines', sec);
    }
  }

  // ================= XOX =================
  xox() {
    this.xo = { b: Array(9).fill(''), over: false, level: this.st.xoLevel || 'orta' };
    this.frame('XOX', '<div class="xo" id="xoGrid"></div>', `<div class="seg gm-lv">${['kolay', 'orta', 'zor'].map((k) => `<button data-lv="${k}" class="${k === this.xo.level ? 'on' : ''}">${k}</button>`).join('')}</div><p class="gm-tip">Sen X'sin. Üç işareti yan yana, alt alta ya da çapraz diz.</p><button class="gm-btn" id="xoNew">Yeni oyun</button>`);
    $('xoNew').onclick = () => this.xox();
    $('gmSide').querySelectorAll('[data-lv]').forEach((b) => (b.onclick = () => { this.st.xoLevel = b.dataset.lv; this.xox(); }));
    this.xoRender();
  }
  xoWin(b) { for (const [a, c, d] of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? 'draw' : null; }
  xoRender() {
    $('xoGrid').innerHTML = this.xo.b.map((v, i) => `<button class="xo-c ${v}" data-i="${i}">${v === 'X' ? '✕' : v === 'O' ? '◯' : ''}</button>`).join('');
    $('xoGrid').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => this.xoTap(+b.dataset.i)));
    this.stat(`galibiyet ${this.st.best.xox || 0}`);
  }
  xoTap(i) {
    const x = this.xo;
    if (x.over || x.b[i]) return;
    x.b[i] = 'X';
    this.sfx();
    if (this.xoEnd()) return;
    const xo0 = x;
    setTimeout(() => {
      if (this.xo !== xo0 || this.cur !== 'xox') return;
      const mm = (b, me) => {
        const w = this.xoWin(b);
        if (w === 'O') return 10; if (w === 'X') return -10; if (w === 'draw') return 0;
        let best = me ? -99 : 99;
        for (let k = 0; k < 9; k++) if (!b[k]) { b[k] = me ? 'O' : 'X'; const v = mm(b, !me); b[k] = ''; best = me ? Math.max(best, v) : Math.min(best, v); }
        return best;
      };
      const free = x.b.map((v, k) => (v ? -1 : k)).filter((k) => k >= 0);
      const err = { kolay: 0.6, orta: 0.25, zor: 0 }[x.level];
      let pick;
      if (Math.random() < err) pick = free[rint(free.length)];
      else { let bv = -99; for (const k of free) { x.b[k] = 'O'; const v = mm(x.b, false); x.b[k] = ''; if (v > bv) { bv = v; pick = k; } } }
      x.b[pick] = 'O';
      this.sfx();
      this.xoEnd();
    }, 350);
  }
  xoEnd() {
    const w = this.xoWin(this.xo.b);
    this.xoRender();
    if (!w) return false;
    this.xo.over = true;
    if (w === 'X') this.st.best.xox = (this.st.best.xox || 0) + 1;
    this.win(w === 'X' ? 'Kazandın! 🎉' : w === 'O' ? 'Bilgisayar kazandı.' : 'Berabere 🤝', null, null);
    return true;
  }

  // ================= 15 BULMACA =================
  fifteen() {
    const b = [...Array(15).keys()].map((k) => k + 1).concat(0);
    let e = 15;
    for (let k = 0; k < 220; k++) {
      const r = Math.floor(e / 4), c = e % 4, opts = [];
      if (r > 0) opts.push(e - 4); if (r < 3) opts.push(e + 4); if (c > 0) opts.push(e - 1); if (c < 3) opts.push(e + 1);
      const n = opts[rint(opts.length)];
      [b[e], b[n]] = [b[n], b[e]];
      e = n;
    }
    this.ff = { b, moves: 0 };
    this.frame('15 Bulmaca', '<div class="ff" id="ffGrid"></div>', `<p class="gm-tip">Boşluğun yanındaki taşa dokun, kaysın. 1'den 15'e sırala.</p><button class="gm-btn" id="ffNew">Karıştır</button>`);
    $('ffNew').onclick = () => this.fifteen();
    this.ffRender();
  }
  ffRender() {
    const f = this.ff;
    $('ffGrid').innerHTML = f.b.map((v, i) => `<button class="ff-c ${v ? '' : 'e'} ${v === i + 1 ? 'ok' : ''}" data-i="${i}">${v || ''}</button>`).join('');
    $('ffGrid').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => this.ffTap(+b.dataset.i)));
    this.stat(`hamle ${f.moves}${this.st.best.fifteen ? ' · rekor ' + this.st.best.fifteen : ''}`);
  }
  ffTap(i) {
    const f = this.ff, e = f.b.indexOf(0);
    const adj = (Math.abs(i - e) === 1 && Math.floor(i / 4) === Math.floor(e / 4)) || Math.abs(i - e) === 4;
    if (!adj) return;
    [f.b[e], f.b[i]] = [f.b[i], f.b[e]];
    f.moves++;
    this.sfx();
    this.ffRender();
    if (f.b.every((v, k) => v === (k === 15 ? 0 : k + 1))) this.win(`Sıraladın! ${f.moves} hamle`, 'fifteen', f.moves);
  }
}
