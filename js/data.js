// Oyunun tüm içerik verisi.

export const ROOM = { W: 2400, FLOOR: 820, CX: 1250, TX: 690 };
// Yatay oda yerleşimi: ortada pencere önünde çalışma masası
export const LAYOUT = {
  WIN: { x: 985, y: 90, w: 530, h: 390 },
  DESK: { x: 940, w: 620, top: 592 },
  BOARD: { x: 1606, y: 150, w: 184, h: 400 },
  SHELF_X: 1830, ARM_X: 40, CAT_X: 760, LAMP_X: 452, FRAMES_X: 232, CLOCK_X: 2010, MONSTERA_X: 2292, MACRAME_X: 906,
};

// Kademeler = akvaryumlar. Ölçüler dünya biriminde (yaklaşık cm*4).
export const TANKS = [
  {
    name: 'Fanus', liters: 6, text: 'Her şey küçük bir cam fanusla başlar.',
    w: 220, h: 200, standH: 320, bowl: true,
    water: ['#d4f4ee', '#86cfc8', '#3f9198'],
    capFish: 2, capDecor: 3, slots: ['air'], cost: 40,
    goals: [
      { text: 'Balıklarına 5 yem yedir', metric: 'feeds', target: 5 },
      { text: 'Bir su değişimi yap', metric: 'waterChanges', target: 1 },
      { text: 'Camdaki yosunu sil (%8)', metric: 'wiped', target: 8 },
      { text: 'İkinci bir balık edin', metric: 'fish', target: 2 },
    ],
  },
  {
    name: 'Başlangıç Akvaryumu', liters: 60, text: 'Fanustan küçük, şık bir cam akvaryuma geçiş: filtre, ısıtıcı, ışık.',
    w: 300, h: 200, standH: 300,
    water: ['#c5f1ea', '#5fbac0', '#226d84'],
    capFish: 7, capDecor: 6, slots: ['filter', 'heater', 'light', 'air', 'glass', 'moon'], cost: 140,
    goals: [
      { text: 'Bir filtre tak', metric: 'filter', target: 1 },
      { text: 'Bir ısıtıcı tak', metric: 'heater', target: 1 },
      { text: '4 canlıya ulaş', metric: 'fish', target: 4 },
      { text: '3 bitki ya da süs yerleştir', metric: 'decor', target: 3 },
    ],
  },
  {
    name: 'Bitkili Akvaryum', liters: 120, text: 'Çerçevesiz optik cam, güçlü ışık ve yeşil bir orman.',
    w: 320, h: 210, standH: 300,
    water: ['#b2efdc', '#45a89b', '#114f5c'],
    capFish: 10, capDecor: 9, slots: ['filter', 'heater', 'light', 'air', 'feeder', 'glass', 'moon', 'ctrl'], cost: 380,
    goals: [
      { text: 'Aydınlatma tak ve 3 bitki dik', metric: 'plants', target: 3 },
      { text: '4 farklı tür besle', metric: 'species', target: 4 },
      { text: 'Filtre süngerini temizle', metric: 'filterCleans', target: 1 },
      { text: 'Mutluluğu %75 üstüne çıkar', metric: 'happy', target: 75 },
    ],
  },
  {
    name: 'Resif Akvaryumu', liters: 200, text: 'Taşma kutusu, sump ve asılı LED: mercanlar için teknoloji.',
    w: 330, h: 215, standH: 300, reef: true,
    water: ['#a6f3ff', '#2fb4d8', '#0a4d88'],
    capFish: 14, capDecor: 11, slots: ['filter', 'heater', 'light', 'air', 'feeder', 'wave', 'glass', 'moon', 'ctrl'], cost: 850,
    goals: [
      { text: 'Bir dalga pompası tak', metric: 'wave', target: 1 },
      { text: '3 mercan yerleştir', metric: 'coral', target: 3 },
      { text: '8 canlıya ulaş', metric: 'fish', target: 8 },
      { text: 'Bu akvaryumda 150 inci topla', metric: 'pearls', target: 150 },
    ],
  },
  {
    name: 'Denizanası Akvaryumu', liters: 250, text: 'Akıllı kontrol, yumuşak akıntı ve gece ay ışığı.',
    w: 340, h: 220, standH: 300, deep: true,
    water: ['#7fc6e6', '#2f78ad', '#133f70'],
    capFish: 16, capDecor: 12, slots: ['filter', 'heater', 'light', 'air', 'feeder', 'wave', 'glass', 'moon', 'ctrl'], cost: 0,
    goals: [
      { text: '3 denizanası', metric: 'jelly', target: 3 },
      { text: 'Tüm türleri keşfet', metric: 'discovered', target: 0 },
      { text: '10 canlıya ulaş', metric: 'fish', target: 10 },
    ],
  },
];

// temp: rahat ettiği sıcaklık aralığı (°C)
export const SPECIES = {
  goldfish: {
    name: 'Japon Balığı', desc: 'Soğuk suyu sever, ısıtıcı istemez.', temp: [16, 24],
    stage: 0, price: 20, len: 34, bodyH: 0.52, tail: 'fan', speed: 0.75, value: 1, load: 1.2,
    c: { top: '#ff7426', bottom: '#ffd59a', fin: '#ffa35a' },
  },
  cloud: { breed: true,
    name: 'Bulut Balığı', desc: 'Dağ derelerinden, serin suda neşeli.', temp: [16, 24],
    stage: 0, price: 18, len: 22, bodyH: 0.3, tail: 'fork', speed: 1.1, value: 1, load: 0.5,
    c: { top: '#8c7a5c', bottom: '#f3e6d0', fin: '#ff6a4a' }, pattern: 'cloud',
  },
  guppy: { breed: true,
    name: 'Lepistes', desc: 'Tropikal; rengârenk kuyruk.', temp: [22, 28],
    stage: 1, price: 18, len: 21, bodyH: 0.36, tail: 'flag', speed: 1.05, value: 1, load: 0.5,
    c: { top: '#8a9ab3', bottom: '#e3e9f0', fin: '#ff5fa2', fin2: '#62b9ff' },
  },
  neon: {
    name: 'Neon Tetra', desc: 'Sürü halinde parıldar. Tropikal.', temp: [22, 27],
    stage: 1, price: 16, len: 18, bodyH: 0.3, tail: 'fork', speed: 1.25, value: 1, school: true, load: 0.4,
    c: { top: '#3a4868', bottom: '#eef3f8', fin: '#d5dde8' }, pattern: 'neon',
  },
  cory: { breed: true,
    name: 'Koridoras', desc: 'Dipte yaşar, zemini temizler.', temp: [21, 27],
    stage: 1, price: 30, len: 22, bodyH: 0.42, tail: 'fork', speed: 0.7, value: 1, bottom: true, load: 0.6,
    c: { top: '#9aa0a0', bottom: '#e6e2d8', fin: '#c9c5bb' }, pattern: 'spots',
  },
  snail: {
    name: 'Nerita Salyangozu', desc: 'Camdaki yosunu yer.', temp: [20, 28],
    stage: 1, price: 25, len: 16, kind: 'snail', speed: 0.2, value: 1, load: 0.2,
    c: { top: '#6b4a2e', bottom: '#d9b27a', fin: '#2a1d12' },
  },
  betta: {
    name: 'Beta', desc: 'İpek gibi yüzgeçler. Sıcak su ister.', temp: [24, 30],
    stage: 1, price: 55, len: 30, bodyH: 0.42, tail: 'veil', speed: 0.55, value: 2, load: 0.8,
    c: { top: '#3446d8', bottom: '#7b34cf', fin: '#d93f86', fin2: '#4a5cff' },
  },
  shrimp: { breed: true,
    name: 'Kiraz Karides', desc: 'Zemindeki kiri ve yosunu toplar.', temp: [20, 28],
    stage: 2, price: 22, len: 14, kind: 'shrimp', speed: 0.4, value: 1, load: 0.15,
    c: { top: '#e2372f', bottom: '#ff8a70', fin: '#ffb3a3' },
  },
  angel: {
    name: 'Melek Balığı', desc: 'Zarif ve uzun yüzgeçli.', temp: [24, 29],
    stage: 2, price: 85, len: 30, bodyH: 1.0, tail: 'fork', speed: 0.5, value: 3, longFins: true, load: 1.4,
    c: { top: '#c9d2da', bottom: '#f5f7f9', fin: '#e6ebef', stripe: '#2b3038' }, pattern: 'vstripes',
  },
  rainbow: {
    name: 'Gökkuşağı Balığı', desc: 'Işıkla rengi değişen sırt.', temp: [23, 28],
    stage: 2, price: 70, len: 28, bodyH: 0.5, tail: 'fork', speed: 1, value: 2, load: 1,
    c: { top: '#3f7bd9', bottom: '#ffb04a', fin: '#ff7656' }, pattern: 'rainbow',
  },
  clown: { breed: true,
    name: 'Palyaço Balığı', desc: 'Anemonun en sadık dostu.', temp: [24, 28],
    stage: 3, price: 120, len: 27, bodyH: 0.52, tail: 'round', speed: 0.85, value: 4, load: 1,
    c: { top: '#ff6512', bottom: '#ff9a3c', fin: '#ff7a1e', stripe: '#ffffff', edge: '#1b1b1b' }, pattern: 'clown',
  },
  tang: {
    name: 'Mavi Cerrah', desc: 'Resifin mavi neşesi.', temp: [24, 28],
    stage: 3, price: 160, len: 34, bodyH: 0.64, tail: 'fork', speed: 0.9, value: 5, load: 1.6,
    c: { top: '#1f5ed6', bottom: '#3d8cff', fin: '#163d9e', tailc: '#ffd23f', stripe: '#0b1d4a' }, pattern: 'tang',
  },
  lantern: {
    name: 'Işıltı Balığı', desc: 'Karanlıkta kendi ışığını taşır.', temp: [18, 26],
    stage: 4, price: 140, len: 20, bodyH: 0.34, tail: 'fork', speed: 1.15, value: 4, school: true, glow: true, load: 0.5,
    c: { top: '#1c2c48', bottom: '#4a6a8f', fin: '#5f8fbf', glow: '#7ff8ff' }, pattern: 'lantern',
  },
  jelly: {
    name: 'Denizanası', desc: 'Nefes alır gibi yüzer.', temp: [18, 26],
    stage: 4, price: 220, len: 32, kind: 'jelly', speed: 0.4, value: 6, load: 0.6,
    c: { top: '#ffb3e6', bottom: '#9ad8ff', fin: '#ffd6f3', glow: '#ff9be8' },
  },
};

export const DECOR = {
  marimo: { name: 'Yosun Topu', desc: 'Yumuşacık, suyu tazeler.', stage: 0, price: 12, tag: 'plant', clean: 1 },
  pebble: { name: 'Dere Taşları', desc: 'Pürüzsüz, doğal bir köşe.', stage: 0, price: 8, tag: 'rock' },
  cave: { name: 'Taş Mağara', desc: 'Utangaç balıklar için sığınak.', stage: 0, price: 25, tag: 'rock' },
  grass: { name: 'Su Çimi', desc: 'Akıntıyla salınan uzun yapraklar.', stage: 1, price: 22, tag: 'plant', clean: 1 },
  fern: { name: 'Java Eğreltisi', desc: 'Gölgeli, dingin yapraklar.', stage: 1, price: 34, tag: 'plant', clean: 1.3 },
  chest: { name: 'Hazine Sandığı', desc: 'Ara ara açılır. Dokun, belki inci çıkar!', stage: 1, price: 90, tag: 'fun' },
  redplant: { name: 'Kızıl Ludwigia', desc: 'Yeşile sıcak bir dokunuş.', stage: 2, price: 48, tag: 'plant', clean: 1.4 },
  wood: { name: 'Kök Dal', desc: 'Doğal bir saklanma yeri.', stage: 2, price: 55, tag: 'wood' },
  ship: { name: 'Batık Gemi', desc: 'Klasik bir akvaryum hikâyesi.', stage: 2, price: 140, tag: 'fun' },
  coral: { name: 'Dal Mercan', desc: 'Resifin iskeleti.', stage: 3, price: 80, tag: 'coral', clean: 0.8 },
  fan: { name: 'Yelpaze Mercan', desc: 'Akıntıya açılan dantel.', stage: 3, price: 95, tag: 'coral', clean: 0.8 },
  anemone: { name: 'Anemon', desc: 'Palyaço balıkları bayılır.', stage: 3, price: 115, tag: 'coral', clean: 0.6 },
  glowcoral: { name: 'Işıldayan Mercan', desc: 'Derinlerin fenerleri.', stage: 4, price: 180, tag: 'coral', clean: 1, glow: true },
};

// Zemin ve arka fon (akvaryum içi stiller)
export const STYLES = {
  sub_sand: { cat: 'substrate', name: 'Dere Kumu', price: 0, stage: 0, c: ['#efe3c8', '#cdb991'] },
  sub_gravel: { cat: 'substrate', name: 'Renkli Çakıl', price: 30, stage: 0, c: ['#c9b8a0', '#8a7a66'], pebbles: true },
  sub_black: { cat: 'substrate', name: 'Siyah Kum', price: 60, stage: 1, c: ['#4a4a4e', '#1c1c20'] },
  sub_white: { cat: 'substrate', name: 'Aragonit', price: 80, stage: 3, c: ['#fbf6ec', '#d9cdb6'] },
  bg_clear: { cat: 'backdrop', name: 'Şeffaf Arka', price: 0, stage: 1 },
  bg_black: { cat: 'backdrop', name: 'Siyah Fon', price: 40, stage: 1 },
  bg_blue: { cat: 'backdrop', name: 'Okyanus Fonu', price: 60, stage: 1 },
  bg_plants: { cat: 'backdrop', name: 'Bitki Fonu', price: 90, stage: 2 },
};

// slot: aynı anda bir tanesi çalışır
export const EQUIP = {
  air: { name: 'Hava Motoru', desc: 'Oksijeni artırır, kabarcık perdesi.', slot: 'air', stage: 0, price: 25 },
  sponge: { name: 'Sünger Filtre', desc: 'Basit ve sessiz. Hafif temizlik.', slot: 'filter', stage: 1, price: 30, power: 0.7 },
  hob: { name: 'Askılı Filtre', desc: 'Kenara asılır, şelale gibi akar.', slot: 'filter', stage: 1, price: 75, power: 1.1 },
  canister: { name: 'Dış Filtre', desc: 'Güçlü ve gizli. Büyük tanklar için.', slot: 'filter', stage: 2, price: 230, power: 1.8 },
  sump: { name: 'Sump Sistemi', desc: 'Resif için profesyonel filtrasyon.', slot: 'filter', stage: 3, price: 600, power: 2.6 },
  heater: { name: 'Isıtıcı', desc: 'Suyu 25°C\'de sabit tutar.', slot: 'heater', stage: 1, price: 45 },
  light: { name: 'LED Aydınlatma', desc: 'Bitkiler büyür, renkler canlanır.', slot: 'light', stage: 1, price: 60, power: 1 },
  prolight: { name: 'Tam Spektrum LED', desc: 'Bitki ve mercan için güçlü ışık.', slot: 'light', stage: 2, price: 240, power: 1.7 },
  hanglight: { name: 'Asılı LED Modül', desc: 'Tavandan sarkan şık modüller. En güçlü ışık.', slot: 'light', stage: 2, price: 320, power: 1.9 },
  optiwhite: { name: 'Optik Beyaz Cam', desc: 'Çerçevesiz, kristal berraklığında cam.', slot: 'glass', stage: 1, price: 150 },
  moonlight: { name: 'Ay Işığı LED', desc: 'Gece suya yumuşak mavi bir ışık. Balıklar huzurla dinlenir.', slot: 'moon', stage: 1, price: 70 },
  smart: { name: 'Akıllı Kontrol', desc: 'Işığı gün ışığına göre kendisi açıp kapatır. Duvardaki ekranda canlı veriler.', slot: 'ctrl', stage: 2, price: 260 },
  feeder: { name: 'Otomatik Yemlik', desc: 'Sen yokken balıkları besler.', slot: 'feeder', stage: 2, price: 150 },
  wave: { name: 'Dalga Pompası', desc: 'Mercanlar için akıntı yaratır.', slot: 'wave', stage: 3, price: 300 },
};

// Oda: cat=wall/stand/rug/curtain tek seçimlik stil; obj=yerleştirilebilir eşya
export const ROOMITEMS = {
  wall_sage: { cat: 'wall', name: 'Adaçayı Duvar', price: 0, stage: 0, color: '#cbd5c0' },
  wall_cream: { cat: 'wall', name: 'Krem Duvar', price: 40, stage: 0, color: '#ece2cf' },
  wall_sky: { cat: 'wall', name: 'Gök Mavisi', price: 60, stage: 0, color: '#c4d8e2' },
  wall_terra: { cat: 'wall', name: 'Kiremit', price: 80, stage: 1, color: '#d9ad94' },
  wall_navy: { cat: 'wall', name: 'Gece Laciverti', price: 120, stage: 1, color: '#33405a' },
  stand_oak: { cat: 'stand', name: 'Meşe Sehpa', price: 0, stage: 0, wood: ['#c99a6b', '#9c7048'] },
  stand_white: { cat: 'stand', name: 'Beyaz Lake', price: 60, stage: 0, wood: ['#f2efe9', '#cfc9bf'] },
  stand_walnut: { cat: 'stand', name: 'Ceviz Dolap', price: 120, stage: 1, wood: ['#7a5236', '#4e321f'] },
  stand_black: { cat: 'stand', name: 'Mat Siyah', price: 150, stage: 1, wood: ['#3a3a3e', '#1e1e22'] },
  cab_classic: { cat: 'cabinet', name: 'Klasik Kapaklı', desc: 'Sade iki kapaklı dolap.', price: 0, stage: 0 },
  cab_fluted: { cat: 'cabinet', name: 'Oluklu Konsol', desc: 'Dikey oluklu kapaklar, ince pirinç ayaklar.', price: 140, stage: 1 },
  cab_open: { cat: 'cabinet', name: 'Açık Raflı', desc: 'Raflarda kitaplar, sepetler ve filtren görünür.', price: 160, stage: 1 },
  cab_modern: { cat: 'cabinet', name: 'Kulpsuz + LED', desc: 'Bas-aç kapaklar, altında sıcak LED şerit.', price: 180, stage: 1 },
  cab_metal: { cat: 'cabinet', name: 'Çelik Çerçeve', desc: 'Siyah çelik iskelet, ahşap raflar.', price: 220, stage: 2 },
  cab_float: { cat: 'cabinet', name: 'Asma Konsol', desc: 'Duvara asılı, altı ferah.', price: 260, stage: 2 },
  curtain_linen: { cat: 'curtain', name: 'Keten Perde', price: 0, stage: 0, color: '#efe8da' },
  curtain_blue: { cat: 'curtain', name: 'Mavi Perde', price: 40, stage: 0, color: '#8fb3c9' },
  curtain_terra: { cat: 'curtain', name: 'Hardal Perde', price: 40, stage: 0, color: '#d9a44a' },
  rug_none: { cat: 'rug', name: 'Halısız', price: 0, stage: 0 },
  rug_round: { cat: 'rug', name: 'Krem Halı', price: 50, stage: 0 },
  rug_kilim: { cat: 'rug', name: 'Kilim', price: 140, stage: 1 },
  armchair: { cat: 'obj', name: 'Okuma Koltuğu', desc: 'Dokun, otur ve sadece izle.', price: 120, stage: 0 },
  floorlamp: { cat: 'obj', name: 'Ayaklı Lamba', desc: 'Akşamları sıcak bir ışık.', price: 90, stage: 0 },
  monstera: { cat: 'obj', name: 'Deve Tabanı', desc: 'Odaya taze bir yeşil.', price: 70, stage: 0 },
  painting: { cat: 'obj', name: 'Deniz Tablosu', desc: 'Duvarda sakin bir ufuk.', price: 60, stage: 1 },
  fairy: { cat: 'obj', name: 'Işık Zinciri', desc: 'Gece tavanda yıldızlar.', price: 80, stage: 1 },
  candles: { cat: 'obj', name: 'Mumlar', desc: 'Pervazda titreyen küçük alevler.', price: 40, stage: 0 },
  macrame: { cat: 'obj', name: 'Askılı Sarmaşık', desc: 'Tavandan sarkan yeşil bir şelale.', price: 60, stage: 0 },
  frames: { cat: 'obj', name: 'Fotoğraf Duvarı', desc: 'Anılarla dolu küçük çerçeveler.', price: 50, stage: 0 },
  pouf: { cat: 'obj', name: 'Puf ve Battaniye', desc: 'Örgü puf, sepette yumuşak bir battaniye.', price: 70, stage: 0 },
  wallshelf: { cat: 'obj', name: 'Duvar Rafı', desc: 'Kupalar, küçük bir saksı ve kokulu mum.', price: 60, stage: 0 },
  pendant: { cat: 'obj', name: 'Sarkıt Lamba', desc: 'Akvaryumun üstünde sıcak bir ışık.', price: 80, stage: 0 },
  cat: { cat: 'obj', name: 'Tekir Kedi', desc: 'Minderinde uyur, odak turun bitince uyanıp gerinir.', price: 0, stage: 0 },
};

export const NAMES = [
  'Pamuk', 'Limon', 'Boncuk', 'Damla', 'Zeytin', 'Fıstık', 'Tarçın', 'Bulut', 'Minnoş', 'Mercan',
  'Lokum', 'Kehribar', 'Sakız', 'Yakamoz', 'Çiçek', 'Badem', 'Gofret', 'Pırıl', 'Dalga', 'Köpük',
  'Nar', 'Kiraz', 'Mavi', 'Safir', 'İnci', 'Fındık', 'Şeker', 'Simit', 'Tomurcuk', 'Ayva',
];
