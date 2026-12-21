// İlk açılışta kısa kullanım turu: ilgili düğmeyi aydınlatıp bir cümleyle anlatır.
const STEPS = [
  { ico: '👋', t: 'Hoş geldin!', d: 'Burası senin çalışma köşen. 30 saniyede neyin nerede olduğunu göstereyim.' },
  { el: 'dkToday', ico: '🌅', t: 'Bugün', d: 'Günün 3 işini yaz, bitirdikçe işaretle. Her gün uğradıkça serin büyür, haftalık grafiğin dolar.' },
  { el: 'dkFocus', ico: '⏱', t: 'Odak sayacı', d: 'Pomodoro ve diğer teknikler. Bir işe odaklan, sonra mola ver. Uygulamayı kapatsan bile süre doğru sayılır.' },
  { el: 'dkRadio', ico: '🎧', t: 'Sesler', d: 'Yağmur, şömine, kafe… ya da lo-fi ve canlı radyolar. Hepsi tek yerde, birlikte de çalar. Telefon kilitliyken de sürer.' },
  { el: 'btnZen', ico: '🪟', t: 'Pencereyi izle', d: 'Oda kaybolur, manzara ve sayaç kalır. 🌙 düğmesiyle ekranı karartıp pilini koruyabilirsin.' },
  { el: 'dkEdit', ico: '🛋', t: 'Odam', d: 'Masanı, duvarını, manzaranı değiştir; çerçeveye kendi fotoğrafını koy. Odaya iki parmakla yakınlaşıp bakabilirsin.' },
  { el: 'btnSet', ico: '⚙', t: 'Ayarlar', d: 'Ana ekrana kurma, kilit ekranında süre, pil ve yedek alma burada.' },
  { ico: '🌱', t: 'Hazırsın', d: 'Odaya dokunarak da keşfedebilirsin: laptop, takvim, kitaplar, kedi… Hadi günün ilk işini yazalım.', last: true },
];

export class Tour {
  constructor(onDone) {
    this.onDone = onDone;
    this.i = 0;
    const el = document.createElement('div');
    el.id = 'tour';
    el.innerHTML = '<div class="tr-spot" id="trSpot"></div><div class="tr-card" id="trCard"><span class="tr-ico" id="trIco"></span><b id="trT"></b><p id="trD"></p><div class="tr-foot"><span class="tr-dots" id="trDots"></span><button id="trSkip">Geç</button><button class="main" id="trNext">İleri</button></div></div>';
    document.body.appendChild(el);
    this.el = el;
    el.querySelector('#trNext').onclick = () => this.go(1);
    el.querySelector('#trSkip').onclick = () => this.end(false);
    window.addEventListener('resize', () => { if (this.on) this.show(); });
    window.addEventListener('keydown', (e) => {
      if (!this.on) return;
      if (e.key === 'Escape') this.end(false);
      if (e.key === 'ArrowRight' || e.key === 'Enter') this.go(1);
      if (e.key === 'ArrowLeft') this.go(-1);
    });
  }
  start() { this.i = 0; this.on = true; this.el.classList.add('open'); this.show(); }
  go(d) {
    if (STEPS[this.i].last && d > 0) return this.end(true);
    this.i = Math.max(0, Math.min(STEPS.length - 1, this.i + d));
    this.show();
  }
  end(finished) {
    this.on = false;
    this.el.classList.remove('open');
    this.onDone && this.onDone(finished);
  }
  show() {
    const st = STEPS[this.i], $ = (id) => this.el.querySelector('#' + id);
    $('trIco').textContent = st.ico; $('trT').textContent = st.t; $('trD').textContent = st.d;
    $('trNext').textContent = st.last ? 'Başlayalım' : 'İleri';
    $('trSkip').style.visibility = st.last ? 'hidden' : '';
    $('trDots').innerHTML = STEPS.map((_, k) => `<i class="${k === this.i ? 'on' : ''}"></i>`).join('');
    const spot = $('trSpot'), card = $('trCard'), target = st.el && document.getElementById(st.el);
    const r = target && target.offsetParent !== null ? target.getBoundingClientRect() : null;
    if (!r || !r.width) {
      spot.classList.add('none');
      spot.style.cssText = `left:${innerWidth / 2}px;top:${innerHeight / 2}px;width:0;height:0`;
      card.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%)';
      return;
    }
    spot.classList.remove('none');
    const p = 6;
    spot.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + p * 2}px;height:${r.height + p * 2}px`;
    // kartı hedefin karşı tarafına koy
    const cw = Math.min(320, innerWidth - 24);
    const left = Math.max(12, Math.min(innerWidth - cw - 12, r.left + r.width / 2 - cw / 2));
    const below = r.top < innerHeight / 2;
    card.style.cssText = below ? `left:${left}px;top:${r.bottom + 16}px;width:${cw}px` : `left:${left}px;bottom:${innerHeight - r.top + 16}px;width:${cw}px`;
  }
}
