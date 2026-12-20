// Ayarlar yardımcıları: yedekleme, çalışma verisi dışa aktarma, uygulama olarak kurma.
const PREFIX = 'sakinsular.';
const SKIP = ['sakinsular.test2'];

const pad = (n) => String(n).padStart(2, '0');
const stamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

// ---------- Yedek ----------
export function exportBackup(game) {
  game.save();
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(PREFIX) && !SKIP.includes(k)) data[k] = localStorage.getItem(k);
  }
  const s = game.s;
  s.lastBackup = Date.now();
  game.save();
  data['sakinsular.v2'] = localStorage.getItem('sakinsular.v2') || data['sakinsular.v2'];
  const file = { app: 'calisma-kosesi', v: 1, date: new Date().toISOString(), data };
  download(`calisma-kosesi-yedek-${stamp()}.json`, JSON.stringify(file), 'application/json');
}

export function readBackup(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        if (!j || !j.data || typeof j.data !== 'object') throw new Error('biçim');
        const keys = Object.keys(j.data).filter((k) => k.startsWith(PREFIX));
        if (!keys.length) throw new Error('boş');
        resolve({ date: j.date, keys, data: j.data });
      } catch (e) { reject(e); }
    };
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

export function applyBackup(b) {
  for (const k of b.keys) {
    if (SKIP.includes(k)) continue;
    const v = b.data[k];
    if (typeof v === 'string') localStorage.setItem(k, v);
  }
}

// ---------- Çalışma verisi ----------
export function monthSummary(s, d = new Date()) {
  const log = s.focusLog || {}, pre = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-`;
  let min = 0, days = 0;
  for (const [k, v] of Object.entries(log)) if (k.startsWith(pre) && v > 0) { min += v; days++; }
  return { min, days };
}

export function exportCSV(s) {
  const log = s.focusLog || {}, today3 = s.today3 || {}, moods = s.moods || {};
  const days = new Set([...Object.keys(log), ...Object.keys(today3)]);
  const rows = [['tarih', 'odak_dakika', 'tamamlanan_is', 'planlanan_is', 'ruh_hali']];
  for (const k of [...days].sort()) {
    const L = (today3[k] || []).filter((x) => x && x.t);
    const m = moods[k];
    rows.push([k, Math.round(log[k] || 0), L.filter((x) => x.d).length, L.length, m || '']);
  }
  const csv = '\ufeff' + rows.map((r) => r.join(';')).join('\r\n');
  download(`calisma-verim-${stamp()}.csv`, csv, 'text/csv;charset=utf-8');
  return rows.length - 1;
}

// ---------- Kurulum ----------
let bip = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); bip = e; });
window.addEventListener('appinstalled', () => { bip = null; });

export function installState() {
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  return { standalone, ios, android, canPrompt: !!bip };
}

export async function promptInstall() {
  if (!bip) return false;
  bip.prompt();
  const r = await bip.userChoice.catch(() => null);
  bip = null;
  return !!(r && r.outcome === 'accepted');
}

// Tarayıcıdan verilerin silinmemesini iste (destekleyenlerde)
export async function persist() {
  try {
    if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch (e) {}
}
