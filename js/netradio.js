// Orbitune'den sadeleştirilmiş internet radyosu mantığı:
// Radio Browser (yedek sunuculu), ruh hâli ile çalma, ülke/dünya karıştırma, sıra, favoriler, uyku zamanlayıcısı.
const MIRRORS = ['de1', 'de2', 'fi1', 'nl1', 'at1'].map((m) => `https://${m}.api.radio-browser.info`);
let goodMirror = null;

export const MOODS = [
  { id: 'lofi', name: 'Lo-fi', tag: 'lofi', ico: '🎧' },
  { id: 'chill', name: 'Chill', tag: 'chillout', ico: '🌙' },
  { id: 'jazz', name: 'Caz', tag: 'jazz', ico: '🎷' },
  { id: 'classical', name: 'Klasik', tag: 'classical', ico: '🎻' },
  { id: 'ambient', name: 'Ambient', tag: 'ambient', ico: '🌫' },
  { id: 'piano', name: 'Piyano', tag: 'piano', ico: '🎹' },
  { id: 'pop', name: 'Pop', tag: 'pop', ico: '✨' },
  { id: 'rock', name: 'Rock', tag: 'rock', ico: '🎸' },
  { id: 'turku', name: 'Türkü', tag: 'turkish folk', ico: '🪕' },
  { id: 'arabesk', name: 'Arabesk', tag: 'arabesk', ico: '🌹' },
  { id: 'tsm', name: 'Sanat Müziği', tag: 'turkish classical', ico: '🎶' },
  { id: 'oldies', name: 'Eskiler', tag: 'oldies', ico: '📼' },
  { id: 'news', name: 'Haber', tag: 'news', ico: '📰' },
];

const canHls = (() => { try { return !!document.createElement('audio').canPlayType('application/vnd.apple.mpegurl'); } catch (_) { return false; } })();
const fold = (s) => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '');

async function api(path) {
  const order = goodMirror ? [goodMirror, ...MIRRORS.filter((m) => m !== goodMirror)] : [...MIRRORS].sort(() => Math.random() - 0.5);
  let last;
  for (const base of order) {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), 8000);
    try {
      const res = await fetch(base + path, { signal: ctl.signal });
      clearTimeout(tm);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      goodMirror = base;
      return j;
    } catch (e) { clearTimeout(tm); last = e; }
  }
  throw last || new Error('Radyo listesine ulaşılamadı');
}

export function slim(s) {
  const tags = (s.tags || '').split(',').filter(Boolean).slice(0, 2).join(' · ');
  return { id: s.stationuuid, name: (s.name || '').trim().replace(/\s+/g, ' ').slice(0, 44), url: s.url_resolved || s.url, cc: (s.countrycode || '').toUpperCase(), tag: [s.countrycode, tags].filter(Boolean).join(' · '), hls: !!s.hls };
}
function playable(s) {
  if (!s.url || !s.name) return false;
  if (!/^https:\/\//i.test(s.url)) return false;
  if ((s.hls || /\.m3u8(\?|$)/i.test(s.url)) && !canHls) return false;
  if (/\.(pls|m3u)(\?|$)/i.test(s.url)) return false;
  return true;
}
export function cleanList(raw) {
  const seen = new Set();
  return raw.map(slim).filter((s) => {
    if (!playable(s)) return false;
    const k = fold(s.name);
    if (seen.has(s.id) || seen.has(k)) return false;
    seen.add(s.id); seen.add(k);
    return true;
  });
}
const Q = 'hidebroken=true&is_https=true';

export async function search({ name, tag, cc, limit = 40 }) {
  const p = new URLSearchParams({ limit: String(limit), order: 'clickcount', reverse: 'true' });
  if (name) p.set('name', name);
  if (tag) p.set('tag', tag);
  if (cc) p.set('countrycode', cc);
  return cleanList(await api(`/json/stations/search?${p}&${Q}`));
}
export async function byCountry(cc, limit = 80) {
  return cleanList(await api(`/json/stations/search?countrycode=${cc}&limit=${limit}&order=clickcount&reverse=true&${Q}`));
}
export async function popular(limit = 60) {
  return cleanList(await api(`/json/stations/topvote/${limit}?${Q}`));
}
export async function countries() {
  const j = await api('/json/countries?order=stationcount&reverse=true&hidebroken=true');
  return j.filter((c) => c.stationcount >= 15 && c.iso_3166_1).map((c) => ({ cc: c.iso_3166_1.toUpperCase(), name: c.name, n: c.stationcount }));
}
export function registerClick(id) { if (id) api('/json/url/' + id).catch(() => {}); }

export const randomFrom = (list, exclude = []) => {
  const pool = list.filter((s) => !exclude.includes(s.url));
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
};

export function flag(cc) {
  if (!cc || cc.length !== 2) return '🌐';
  return String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
