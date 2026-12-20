// Gerçek hava durumu (Open-Meteo, anahtarsız ve ücretsiz) + seçilebilir şehir manzaraları.
export const CITIES = [
  { id: 'dag', name: 'Dağ Evi', sub: 'Uludağ eteklerinde küçük bir köy', lat: 40.07, lon: 29.12, view: 'gen', recipe: 'mtn:snow|hills|forest|city:alpine' },
  { id: 'istanbul', name: 'İstanbul', sub: 'Boğaz, kubbeler ve vapurlar', lat: 41.03, lon: 29.0, view: 'gen', recipe: 'sea|city:yali|mosque:6@0.22|dome:hagia@0.46|galata@0.78|maiden@0.6|boats' },
  { id: 'kapadokya', name: 'Kapadokya', sub: 'Peri bacaları ve sabah balonları', lat: 38.64, lon: 34.83, view: 'gen', recipe: 'mtn|steppe|city:tas|chimneys|balloons' },
  { id: 'paris', name: 'Paris', sub: 'Çatı katından demir kule', lat: 48.86, lon: 2.35, view: 'gen', recipe: 'green|city:yali|eiffel@0.62' },
  { id: 'tokyo', name: 'Tokyo', sub: 'Uzakta karlı dağ, ışıl ışıl şehir', lat: 35.68, lon: 139.69, view: 'gen', recipe: 'peak:snow@0.28|city:beton|tvtower@0.74|cherry' },
  { id: 'newyork', name: 'New York', sub: 'Gökdelenler ve sarı ışıklar', lat: 40.71, lon: -74.0, view: 'gen', recipe: 'lake|city:beton|statue@0.84|boats' },
  { id: 'reykjavik', name: 'Reykjavik', sub: 'Renkli evler, gece kuzey ışıkları', lat: 64.15, lon: -21.94, view: 'gen', recipe: 'mtn:snow|sea|city:renkli|boats' },
  { id: 'sahil', name: 'Ege Sahili', sub: 'Deniz feneri ve beyaz evler', lat: 37.03, lon: 27.43, view: 'gen', recipe: 'hills|sea|city:akdeniz|lighthouse@0.82|boats' },
];
CITIES.forEach((c) => (c.group = ['newyork', 'paris', 'tokyo', 'reykjavik'].includes(c.id) ? 'world' : 'one'));
// 81 il, İstanbul'dan kareler ve dünyadan birkaç yer (tarifle çizilir)
const MORE = [{"id":"tr-adana","name":"Adana","sub":"Taşköprü, Seyhan ve altı minare","lat":37,"lon":35.32,"view":"gen","recipe":"mtn|river|city:beton|mosque:6@0.66|arch:5@0.3","group":"tr"},{"id":"tr-adiyaman","name":"Adıyaman","sub":"Nemrut'un taş başları","lat":37.76,"lon":38.28,"view":"gen","recipe":"mtn|steppe|heads@0.5","group":"tr"},{"id":"tr-afyonkarahisar","name":"Afyonkarahisar","sub":"Kayanın üstünde kale","lat":38.76,"lon":30.54,"view":"gen","recipe":"steppe|rock@0.45|castle@0.47|city:anadolu","group":"tr"},{"id":"tr-agri","name":"Ağrı","sub":"Ağrı Dağı'nın karlı zirvesi","lat":39.72,"lon":43.05,"view":"gen","recipe":"steppe|peak:snow@0.5|city:anadolu|storks","group":"tr"},{"id":"tr-amasya","name":"Amasya","sub":"Yeşilırmak kıyısında yalı boyu","lat":40.65,"lon":35.83,"view":"gen","recipe":"mtn|river|city:karadeniz|castle@0.75","group":"tr"},{"id":"tr-ankara","name":"Ankara","sub":"Anıtkabir, kale ve kule","lat":39.93,"lon":32.86,"view":"gen","recipe":"hills|steppe|city:beton|mausoleum@0.3|tvtower@0.62|castle@0.86","group":"tr"},{"id":"tr-antalya","name":"Antalya","sub":"Yivli minare, Kaleiçi ve deniz","lat":36.89,"lon":30.71,"view":"gen","recipe":"mtn|sea|city:akdeniz|minaret@0.3|boats|palms","group":"tr"},{"id":"tr-artvin","name":"Artvin","sub":"Dağlar, ormanlar ve Çoruh","lat":41.18,"lon":41.82,"view":"gen","recipe":"mtn|forest|river|city:karadeniz","group":"tr"},{"id":"tr-aydin","name":"Aydın","sub":"Antik sütunlar ve zeytinlikler","lat":37.85,"lon":27.85,"view":"gen","recipe":"hills|green|columns@0.45|orchard|city:akdeniz","group":"tr"},{"id":"tr-balikesir","name":"Balıkesir","sub":"Ayvalık koyları","lat":39.65,"lon":27.88,"view":"gen","recipe":"hills|forest|sea|city:akdeniz|boats","group":"tr"},{"id":"tr-bilecik","name":"Bilecik","sub":"Ormanlı tepeler, küçük cami","lat":40.14,"lon":29.98,"view":"gen","recipe":"hills|forest|city:anadolu|mosque:1@0.6","group":"tr"},{"id":"tr-bingol","name":"Bingöl","sub":"Yüzen adalar gölü","lat":38.88,"lon":40.5,"view":"gen","recipe":"mtn:snow|lake|island@0.4|island@0.7","group":"tr"},{"id":"tr-bitlis","name":"Bitlis","sub":"Nemrut krater gölü","lat":38.4,"lon":42.12,"view":"gen","recipe":"mtn:snow|lake|city:tas|castle@0.3","group":"tr"},{"id":"tr-bolu","name":"Bolu","sub":"Abant gölü ve çamlar","lat":40.74,"lon":31.61,"view":"gen","recipe":"mtn|lake|forest|chalet@0.78","group":"tr"},{"id":"tr-burdur","name":"Burdur","sub":"Göller bölgesinde sessiz göl","lat":37.72,"lon":30.29,"view":"gen","recipe":"mtn|lake|steppe|forest|city:anadolu","group":"tr"},{"id":"tr-bursa","name":"Bursa","sub":"Uludağ ve Yeşil Türbe","lat":40.19,"lon":29.06,"view":"gen","recipe":"mtn:snow|green|city:anadolu|mosque:2@0.38|dome:green@0.65","group":"tr"},{"id":"tr-canakkale","name":"Çanakkale","sub":"Boğaz, saat kulesi ve tahta at","lat":40.15,"lon":26.41,"view":"gen","recipe":"sea|city:anadolu|clock:stone@0.28|horse@0.68|boats","group":"tr"},{"id":"tr-cankiri","name":"Çankırı","sub":"Tepedeki kale","lat":40.6,"lon":33.62,"view":"gen","recipe":"steppe|hills|castle@0.6|city:anadolu","group":"tr"},{"id":"tr-corum","name":"Çorum","sub":"Saat kulesi meydanı","lat":40.55,"lon":34.95,"view":"gen","recipe":"steppe|hills|city:anadolu|clock@0.5","group":"tr"},{"id":"tr-denizli","name":"Denizli","sub":"Pamukkale travertenleri","lat":37.78,"lon":29.09,"view":"gen","recipe":"mtn|travertine|columns@0.75","group":"tr"},{"id":"tr-diyarbakir","name":"Diyarbakır","sub":"Surlar ve On Gözlü Köprü","lat":37.91,"lon":40.24,"view":"gen","recipe":"river|walls|arch:10@0.5|city:tas","group":"tr"},{"id":"tr-edirne","name":"Edirne","sub":"Selimiye'nin dört minaresi","lat":41.68,"lon":26.56,"view":"gen","recipe":"green|river|city:anadolu|mosque:4@0.5|arch:4@0.5","group":"tr"},{"id":"tr-elazig","name":"Elazığ","sub":"Harput kalesi ve Hazar gölü","lat":38.68,"lon":39.22,"view":"gen","recipe":"mtn|lake|city:anadolu|castle@0.7","group":"tr"},{"id":"tr-erzincan","name":"Erzincan","sub":"Karlı dağlar ve ova","lat":39.75,"lon":39.49,"view":"gen","recipe":"mtn:snow|steppe|city:anadolu","group":"tr"},{"id":"tr-erzurum","name":"Erzurum","sub":"Çifte Minareli Medrese","lat":39.9,"lon":41.27,"view":"gen","recipe":"mtn:snow|steppe|city:anadolu|twin@0.5","group":"tr"},{"id":"tr-eskisehir","name":"Eskişehir","sub":"Porsuk ve renkli Odunpazarı","lat":39.78,"lon":30.52,"view":"gen","recipe":"green|river|city:renkli|boats","group":"tr"},{"id":"tr-gaziantep","name":"Gaziantep","sub":"Kale ve taş evler","lat":37.07,"lon":37.38,"view":"gen","recipe":"hills|steppe|castle@0.5|city:tas","group":"tr"},{"id":"tr-giresun","name":"Giresun","sub":"Giresun adası ve fındıklık","lat":40.91,"lon":38.39,"view":"gen","recipe":"mtn|forest|sea|island@0.7|city:karadeniz","group":"tr"},{"id":"tr-gumushane","name":"Gümüşhane","sub":"Vadide akan dere","lat":40.46,"lon":39.48,"view":"gen","recipe":"mtn|forest|river|city:karadeniz","group":"tr"},{"id":"tr-hakkari","name":"Hakkari","sub":"Cilo dağlarının zirveleri","lat":37.57,"lon":43.74,"view":"gen","recipe":"mtn:snow|peak:snow@0.6|river|city:anadolu","group":"tr"},{"id":"tr-hatay","name":"Hatay","sub":"Asi kıyısında taş evler","lat":36.2,"lon":36.16,"view":"gen","recipe":"mtn|river|city:tas|mosque:1@0.6","group":"tr"},{"id":"tr-isparta","name":"Isparta","sub":"Gül bahçeleri ve göl","lat":37.76,"lon":30.55,"view":"gen","recipe":"mtn|green|lake|city:anadolu|flowers","group":"tr"},{"id":"tr-mersin","name":"Mersin","sub":"Kızkalesi ve palmiyeler","lat":36.8,"lon":34.63,"view":"gen","recipe":"mtn|sea|city:beton|seacastle@0.62|palms","group":"tr"},{"id":"tr-izmir","name":"İzmir","sub":"Konak saat kulesi ve körfez","lat":38.42,"lon":27.14,"view":"gen","recipe":"hills|sea|city:beton|clock@0.4|palms|boats","group":"tr"},{"id":"tr-kars","name":"Kars","sub":"Kale ve karlı ova","lat":40.6,"lon":43.1,"view":"gen","recipe":"mtn:snow|steppe|castle@0.5|city:tas","group":"tr"},{"id":"tr-kastamonu","name":"Kastamonu","sub":"Kale ve ahşap evler","lat":41.38,"lon":33.78,"view":"gen","recipe":"mtn|forest|castle@0.5|city:karadeniz","group":"tr"},{"id":"tr-kayseri","name":"Kayseri","sub":"Erciyes'in eteğinde şehir","lat":38.73,"lon":35.48,"view":"gen","recipe":"peak:snow@0.4|steppe|city:beton|castle@0.78","group":"tr"},{"id":"tr-kirklareli","name":"Kırklareli","sub":"Istranca ormanları","lat":41.73,"lon":27.22,"view":"gen","recipe":"hills|forest|city:anadolu","group":"tr"},{"id":"tr-kirsehir","name":"Kırşehir","sub":"Bozkırda kümbet","lat":39.15,"lon":34.16,"view":"gen","recipe":"steppe|hills|city:anadolu|dome@0.5","group":"tr"},{"id":"tr-kocaeli","name":"Kocaeli","sub":"Körfez ve köprü","lat":40.77,"lon":29.92,"view":"gen","recipe":"mtn|sea|bridge|city:beton","group":"tr"},{"id":"tr-konya","name":"Konya","sub":"Mevlana'nın yeşil kubbesi","lat":37.87,"lon":32.48,"view":"gen","recipe":"steppe|city:anadolu|mosque:2@0.25|dome:green@0.6","group":"tr"},{"id":"tr-kutahya","name":"Kütahya","sub":"Çini şehri ve kalesi","lat":39.42,"lon":29.98,"view":"gen","recipe":"mtn|forest|castle@0.5|city:anadolu","group":"tr"},{"id":"tr-malatya","name":"Malatya","sub":"Kayısı bahçeleri","lat":38.35,"lon":38.31,"view":"gen","recipe":"mtn|green|orchard|city:anadolu","group":"tr"},{"id":"tr-manisa","name":"Manisa","sub":"Spil Dağı ve camiler","lat":38.61,"lon":27.43,"view":"gen","recipe":"mtn|green|city:anadolu|mosque:2@0.4","group":"tr"},{"id":"tr-kahramanmaras","name":"Kahramanmaraş","sub":"Karlı dağlar ve kale","lat":37.58,"lon":36.94,"view":"gen","recipe":"mtn:snow|castle@0.5|city:anadolu","group":"tr"},{"id":"tr-mardin","name":"Mardin","sub":"Mezopotamya'ya bakan taş evler","lat":37.31,"lon":40.74,"view":"gen","recipe":"steppe|city:tas|mosque:1@0.4","group":"tr"},{"id":"tr-mugla","name":"Muğla","sub":"Bodrum'un beyaz evleri","lat":37.22,"lon":28.36,"view":"gen","recipe":"mtn|sea|city:akdeniz|boats|palms","group":"tr"},{"id":"tr-mus","name":"Muş","sub":"Muş lalesi ve ova","lat":38.75,"lon":41.51,"view":"gen","recipe":"mtn:snow|green|city:anadolu|flowers:red","group":"tr"},{"id":"tr-nevsehir","name":"Nevşehir","sub":"Peri bacaları ve balonlar","lat":38.62,"lon":34.71,"view":"gen","recipe":"mtn|steppe|city:tas|chimneys|balloons","group":"tr"},{"id":"tr-nigde","name":"Niğde","sub":"Aladağlar ve ova","lat":37.97,"lon":34.68,"view":"gen","recipe":"mtn:snow|steppe|city:anadolu","group":"tr"},{"id":"tr-ordu","name":"Ordu","sub":"Boztepe teleferiği","lat":40.98,"lon":37.88,"view":"gen","recipe":"mtn|forest|sea|city:karadeniz|cable","group":"tr"},{"id":"tr-rize","name":"Rize","sub":"Çay bahçeleri ve deniz","lat":41.02,"lon":40.52,"view":"gen","recipe":"mtn|sea|tea|city:karadeniz","group":"tr"},{"id":"tr-sakarya","name":"Sakarya","sub":"Sapanca gölü","lat":40.78,"lon":30.4,"view":"gen","recipe":"hills|lake|city:anadolu|forest","group":"tr"},{"id":"tr-samsun","name":"Samsun","sub":"Sahil ve anıt","lat":41.29,"lon":36.33,"view":"gen","recipe":"sea|city:beton|statue@0.4|boats","group":"tr"},{"id":"tr-siirt","name":"Siirt","sub":"Vadide taş evler","lat":37.93,"lon":41.94,"view":"gen","recipe":"mtn|river|city:tas","group":"tr"},{"id":"tr-sinop","name":"Sinop","sub":"Deniz feneri ve kale","lat":42.03,"lon":35.15,"view":"gen","recipe":"sea|city:anadolu|castle@0.3|lighthouse@0.8|boats","group":"tr"},{"id":"tr-sivas","name":"Sivas","sub":"Çifte Minareli ve karlı dağlar","lat":39.75,"lon":37.02,"view":"gen","recipe":"mtn:snow|steppe|city:anadolu|twin@0.5","group":"tr"},{"id":"tr-tekirdag","name":"Tekirdağ","sub":"Bağlar ve deniz","lat":40.98,"lon":27.51,"view":"gen","recipe":"hills|sea|vineyard|city:anadolu","group":"tr"},{"id":"tr-tokat","name":"Tokat","sub":"Kale ve saat kulesi","lat":40.31,"lon":36.55,"view":"gen","recipe":"mtn|castle@0.4|city:anadolu|clock@0.72","group":"tr"},{"id":"tr-trabzon","name":"Trabzon","sub":"Kayalıkta Sümela","lat":41,"lon":39.72,"view":"gen","recipe":"mtn|forest|cliffmon@0.45|river","group":"tr"},{"id":"tr-tunceli","name":"Tunceli","sub":"Munzur vadisi","lat":39.11,"lon":39.55,"view":"gen","recipe":"mtn:snow|forest|river|city:karadeniz","group":"tr"},{"id":"tr-sanliurfa","name":"Şanlıurfa","sub":"Balıklıgöl ve kale sütunları","lat":37.17,"lon":38.79,"view":"gen","recipe":"steppe|castle@0.6|columns:two@0.6|city:tas|pool","group":"tr"},{"id":"tr-usak","name":"Uşak","sub":"Ovada sakin bir şehir","lat":38.68,"lon":29.41,"view":"gen","recipe":"steppe|hills|city:anadolu","group":"tr"},{"id":"tr-van","name":"Van","sub":"Van gölü ve Akdamar","lat":38.5,"lon":43.38,"view":"gen","recipe":"peak:snow@0.75|lake|island@0.4|castle@0.15","group":"tr"},{"id":"tr-yozgat","name":"Yozgat","sub":"Çamlık ve saat kulesi","lat":39.82,"lon":34.81,"view":"gen","recipe":"hills|forest|city:anadolu|clock@0.5","group":"tr"},{"id":"tr-zonguldak","name":"Zonguldak","sub":"Ormanlı yamaçlar ve deniz","lat":41.45,"lon":31.79,"view":"gen","recipe":"mtn|forest|sea|city:beton","group":"tr"},{"id":"tr-aksaray","name":"Aksaray","sub":"Hasan Dağı ve Ihlara","lat":38.37,"lon":34.03,"view":"gen","recipe":"peak:snow@0.6|steppe|chimneys","group":"tr"},{"id":"tr-bayburt","name":"Bayburt","sub":"Çoruh ve kale","lat":40.26,"lon":40.23,"view":"gen","recipe":"mtn|river|city:anadolu|castle@0.5","group":"tr"},{"id":"tr-karaman","name":"Karaman","sub":"Bozkırda kale","lat":37.18,"lon":33.22,"view":"gen","recipe":"mtn|steppe|city:anadolu|castle@0.5","group":"tr"},{"id":"tr-kirikkale","name":"Kırıkkale","sub":"Kızılırmak kıyısı","lat":39.85,"lon":33.51,"view":"gen","recipe":"hills|river|city:beton","group":"tr"},{"id":"tr-batman","name":"Batman","sub":"Malabadi köprüsü","lat":37.88,"lon":41.13,"view":"gen","recipe":"mtn|green|city:tas|river|arch:1@0.5","group":"tr"},{"id":"tr-sirnak","name":"Şırnak","sub":"Cudi dağları","lat":37.52,"lon":42.46,"view":"gen","recipe":"mtn:snow|river|city:tas","group":"tr"},{"id":"tr-bartin","name":"Bartın","sub":"Amasra koyu","lat":41.63,"lon":32.34,"view":"gen","recipe":"forest|sea|city:karadeniz|boats","group":"tr"},{"id":"tr-ardahan","name":"Ardahan","sub":"Çıldır gölü","lat":41.11,"lon":42.7,"view":"gen","recipe":"mtn:snow|lake|steppe|city:tas|storks","group":"tr"},{"id":"tr-igdir","name":"Iğdır","sub":"Ağrı'nın gölgesinde bahçeler","lat":39.92,"lon":44.04,"view":"gen","recipe":"peak:snow@0.4|green|city:anadolu|orchard","group":"tr"},{"id":"tr-yalova","name":"Yalova","sub":"Termal ormanlar ve deniz","lat":40.65,"lon":29.27,"view":"gen","recipe":"forest|sea|city:yali","group":"tr"},{"id":"tr-karabuk","name":"Karabük","sub":"Safranbolu evleri","lat":41.2,"lon":32.62,"view":"gen","recipe":"mtn|forest|city:safranbolu","group":"tr"},{"id":"tr-kilis","name":"Kilis","sub":"Zeytinlikler ve cami","lat":36.72,"lon":37.12,"view":"gen","recipe":"steppe|orchard|city:tas|mosque:1@0.5","group":"tr"},{"id":"tr-osmaniye","name":"Osmaniye","sub":"Ormanlı dağlar ve kale","lat":37.07,"lon":36.25,"view":"gen","recipe":"mtn|forest|city:anadolu|castle@0.5","group":"tr"},{"id":"tr-duzce","name":"Düzce","sub":"Ormanda şelale","lat":40.84,"lon":31.16,"view":"gen","recipe":"mtn|forest|waterfall@0.5","group":"tr"},{"id":"ist-galata","name":"İstanbul · Galata","sub":"Galata Kulesi ve Haliç","lat":41.03,"lon":28.97,"view":"gen","recipe":"sea|city:anadolu|mosque:4@0.18|galata@0.62|boats","group":"ist"},{"id":"ist-kiz","name":"İstanbul · Kız Kulesi","sub":"Üsküdar'dan Kız Kulesi","lat":41.02,"lon":29,"view":"gen","recipe":"sea|bridge|maiden@0.5|boats","group":"ist"},{"id":"ist-ortakoy","name":"İstanbul · Ortaköy","sub":"Köprü altında cami","lat":41.05,"lon":29.03,"view":"gen","recipe":"sea|bridge|mosque:2@0.4|city:yali","group":"ist"},{"id":"ist-sultanahmet","name":"İstanbul · Sultanahmet","sub":"Altı minare ve kubbeler","lat":41,"lon":28.98,"view":"gen","recipe":"sea|city:anadolu|mosque:6@0.32|dome:hagia@0.74","group":"ist"},{"id":"ist-adalar","name":"İstanbul · Adalar","sub":"Fayton sesi, köşkler, martılar","lat":40.87,"lon":29.09,"view":"gen","recipe":"sea|island@0.3|city:yali|boats|storks","group":"ist"},{"id":"venedik","name":"Venedik","sub":"Kanallar ve gondollar","lat":45.44,"lon":12.33,"view":"gen","recipe":"lake|canal|gondola@0.5","group":"world"},{"id":"santorini","name":"Santorini","sub":"Mavi kubbeler ve ege","lat":36.39,"lon":25.46,"view":"gen","recipe":"sea|city:akdeniz|bluedome@0.3|bluedome@0.7|boats","group":"world"},{"id":"alpler","name":"İsviçre Alpleri","sub":"Karlı zirveler ve dağ evi","lat":46.62,"lon":8.04,"view":"gen","recipe":"mtn:snow|peak:snow@0.6|green|forest|chalet@0.3","group":"world"},{"id":"kyoto","name":"Kyoto","sub":"Pagoda ve sakura","lat":35.01,"lon":135.77,"view":"gen","recipe":"hills|green|pagoda@0.55|cherry","group":"world"},{"id":"londra","name":"Londra","sub":"Saat kulesi ve nehir","lat":51.5,"lon":-0.12,"view":"gen","recipe":"lake|city:renkli|bigclock@0.7|boats","group":"world"},{"id":"kahire","name":"Kahire","sub":"Piramitler ve çöl","lat":30.04,"lon":31.24,"view":"gen","recipe":"steppe|pyramids|palms","group":"world"}];
for (const c of MORE) if (c.id !== 'tr-istanbul') CITIES.push(c);
export const CITY_GROUPS = [['one', 'Öne çıkanlar'], ['ist', 'İstanbul'], ['tr', 'Türkiye · 81 il'], ['world', 'Dünya']];

const KEY = 'sakinsular.wx';
const FRESH = 20 * 60000;

export function codeToWeather(code, cloud) {
  const c = code ?? 0;
  const w = { rain: 0, snow: 0, cloud: Math.min(1, (cloud ?? 0) / 100), storm: 0, fog: 0 };
  if (c === 1) w.cloud = Math.max(w.cloud, 0.2);
  if (c === 2) w.cloud = Math.max(w.cloud, 0.5);
  if (c === 3) w.cloud = Math.max(w.cloud, 0.9);
  if (c === 45 || c === 48) { w.fog = 0.8; w.cloud = Math.max(w.cloud, 0.6); }
  if (c >= 51 && c <= 57) { w.rain = 0.35; w.cloud = Math.max(w.cloud, 0.8); }
  if (c >= 61 && c <= 67) { w.rain = c >= 65 ? 1 : c >= 63 ? 0.75 : 0.5; w.cloud = Math.max(w.cloud, 0.9); }
  if (c >= 80 && c <= 82) { w.rain = 0.5 + (c - 80) * 0.25; w.cloud = Math.max(w.cloud, 0.85); }
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) { w.snow = c >= 75 || c === 86 ? 1 : 0.6; w.cloud = Math.max(w.cloud, 0.85); }
  if (c >= 95) { w.rain = 1; w.storm = 1; w.cloud = 1; }
  return w;
}

export function wxName(c) {
  if (c == null) return '';
  if (c === 0) return 'Açık';
  if (c <= 2) return 'Parçalı bulutlu';
  if (c === 3) return 'Kapalı';
  if (c === 45 || c === 48) return 'Sisli';
  if (c <= 57) return 'Çiseliyor';
  if (c <= 67) return 'Yağmurlu';
  if (c <= 77) return 'Karlı';
  if (c <= 82) return 'Sağanak';
  if (c <= 86) return 'Kar sağanağı';
  return 'Gök gürültülü';
}

export function wxIcon(c, night) {
  if (c == null) return night ? '🌙' : '☀';
  if (c >= 95) return '⛈';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return '❄';
  if (c >= 51) return '🌧';
  if (c === 45 || c === 48) return '🌫';
  if (c === 3) return '☁';
  if (c >= 1) return night ? '☁' : '⛅';
  return night ? '🌙' : '☀';
}

export class Weather {
  constructor() {
    this.data = null;
    this.loading = false;
    this.err = null;
    try { this.data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  }

  city(s) {
    const c = s.city || (s.city = { id: 'dag', real: true, cityTime: false });
    return CITIES.find((x) => x.id === c.id) || CITIES[0];
  }

  // veri bu şehir için ve yeterince taze mi
  fresh(s, maxAge = FRESH) {
    const d = this.data;
    return d && d.city === this.city(s).id && Date.now() - d.at < maxAge;
  }

  async refresh(s, force = false) {
    if (this.loading || (!force && this.fresh(s))) return;
    if (s.city && s.city.real === false) return;
    const c = this.city(s);
    this.loading = true;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,cloud_cover,is_day,wind_speed_10m&daily=sunrise,sunset&timezone=auto&forecast_days=1`;
      const r = await fetch(url);
      if (!r.ok) throw new Error('http ' + r.status);
      const j = await r.json();
      const cur = j.current || {};
      this.data = {
        city: c.id, at: Date.now(), code: cur.weather_code, temp: cur.temperature_2m, cloud: cur.cloud_cover,
        wind: cur.wind_speed_10m, isDay: cur.is_day, offset: j.utc_offset_seconds || 0,
        sunrise: j.daily && j.daily.sunrise ? j.daily.sunrise[0] : null, sunset: j.daily && j.daily.sunset ? j.daily.sunset[0] : null,
      };
      localStorage.setItem(KEY, JSON.stringify(this.data));
      this.err = null;
    } catch (e) {
      this.err = String(e.message || e);
    }
    this.loading = false;
  }

  // şehrin yerel saati (saat cinsinden, ondalıklı)
  cityHour(now = new Date()) {
    if (!this.data) return null;
    const utc = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
    return (((utc + this.data.offset / 3600) % 24) + 24) % 24;
  }

  // ekranda kullanılacak hava (veri yoksa null)
  current(s) {
    if (!this.fresh(s, 3 * 3600000)) return null;
    const d = this.data, w = codeToWeather(d.code, d.cloud);
    w.temp = d.temp;
    w.code = d.code;
    w.wind = d.wind || 0;
    w.winter = d.temp != null && (d.temp <= 1.5 || w.snow > 0) ? 1 : 0;
    return w;
  }
}
