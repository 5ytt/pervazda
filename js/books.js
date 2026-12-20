// Kitaplıktaki kitaplar. Tüm metinler bu oyun için yazıldı.
import { SPECIES, TANKS } from './data.js';

const guide = [
  {
    title: 'Başlarken',
    text: `Bir akvaryum, camın ardındaki küçük bir dünyadır. Balıklar suyun içinde yaşar ama aslında suyun kendisiyle yaşar: temiz, ılık ve oksijenli bir su, mutlu bir balık demektir.

Bu kitap sana o dünyayı nasıl dengede tutacağını anlatıyor. Acele etme. Akvaryumculuk sabır işidir.`,
  },
  {
    title: 'Yem: Az ama sık',
    text: `Balıklar yemi çok sever, ama midesi küçüktür. Bir seferde birkaç tane yem yeter.

Dibe çöken ve yenmeyen yem çürür, suyu kirletir ve zeminde kir olarak birikir. Yem atarken balıkların yetişebileceği kadar at. Tokluk göstergesine bakmak için bir balığa dokunabilirsin.`,
  },
  {
    title: 'Su değişimi',
    text: `Su zamanla kirlenir. Balık atıkları, artan yem ve çürüyen yapraklar suya karışır. Bunu gözle görürsün: su bulanıklaşır, yeşile çalar.

Fanusta bardakla kirli suyun bir kısmını al, sonra sürahiyle taze su ekle. Büyük akvaryumlarda sifonu zemine yakın gezdir: hem suyu çeker hem de çakılların arasındaki kiri toplar. Sonra kovayla doldur.

Her seferinde suyun dörtte biri ile üçte biri arası yeterlidir. Hepsini birden değiştirmek balıkları strese sokar.`,
  },
  {
    title: 'Sıcaklık',
    text: `Her balığın sevdiği bir sıcaklık vardır. Japon balığı ve bulut balığı serin suyu sever, ısıtıcıya ihtiyaç duymaz. Neon tetra, beta ve resif canlıları ise tropikal sularda yaşar ve 24–28°C ister.

Kış gecelerinde oda soğur, su da onunla birlikte soğur. Isıtıcı suyu sabit tutar. Taze su çeşmeden soğuk gelir: büyük su değişimlerinden sonra sıcaklığın biraz düştüğünü görebilirsin.`,
  },
  {
    title: 'Oksijen',
    text: `Balıklar suda çözünmüş oksijeni solur. Kalabalık bir tank, sıcak su ve kirli su oksijeni azaltır.

Oksijen azaldığında balıklar yüzeye çıkıp hava yutmaya çalışır. Bunu görürsen hava motoru tak. Filtrenin suyu dalgalandırması ve gündüz ışık alan bitkiler de oksijeni artırır.`,
  },
  {
    title: 'Filtre',
    text: `Filtre suyu sürekli dolaştırır. İçindeki süngerde yaşayan faydalı bakteriler zehirli atıkları zararsız hale getirir.

Sünger zamanla tıkanır ve akış zayıflar. Onu musluk suyuyla değil, akvaryumun kendi suyuyla durula. Böylece bakteriler ölmez. Bakım menüsünde Filtre aracını seçip basılı tut.`,
  },
  {
    title: 'Işık ve yosun',
    text: `Bitkiler ışıkla büyür, ışık arttıkça yeşillenir ve suyu temizler. Ama ışık yosunu da besler. Uzun süre açık kalan ışık ve kirli su camda yeşil lekeler bırakır.

Yosunu süngerle silebilirsin. Nerita salyangozları camda gezip yosun yer, kiraz karidesler ise zemindeki kiri toplar. Geceleri akvaryum ışığını kapatmak hem balıkları dinlendirir hem de yosunu yavaşlatır. Işığı açıp kapatmak için lambaya dokun.`,
  },
  {
    title: 'Kalabalık',
    text: `Her akvaryumun bir taşıma kapasitesi vardır. Daha çok balık daha çok atık ve daha az oksijen demektir. Balık sayısını yavaş artır ve suyun nasıl tepki verdiğini izle.

Daha büyük bir akvaryum her zaman daha kararlıdır: büyük bir su kütlesinde değişimler yavaş olur.`,
  },
  {
    title: 'Beyaz Benek',
    text: `Stres altındaki balıklarda pullarda tuz tanesi gibi küçük beyaz benekler belirebilir. Kirli su, soğuk su, düşük oksijen ve kalabalık stresin başlıca nedenleridir.

Hastalık bulaşıcıdır, hızlı davran. Bakım menüsünde İlaç aracıyla suya birkaç damla ilaç ekle. Suyu temiz tutmak ve ısıtıcıyla 27°C'nin üstüne çıkarmak da iyileşmeyi hızlandırır.

Karides ve salyangozlar ilaca hassastır. Tedavi sürerken biraz huzursuz olurlar. Kışın oda soğur, ısıtıcıyı unutma.`,
  },
  {
    title: 'Yavrular',
    text: `Bazı türler akvaryumda kendiliğinden çoğalır: lepistesler, bulut balıkları, koridoraslar, kiraz karidesler ve palyaço balıkları.

Bunun için en az iki yetişkin gerekir. Su temiz olmalı, oksijen yeterli olmalı, sıcaklık uygun olmalı ve balıklar tok ve mutlu olmalı.

Yavrular küçük doğar. Tok ve mutlu kaldıkça büyürler. Yarı boylarına ulaşınca onlar da inci vermeye başlar. Akvaryum dolarsa yeni yavru gelmez.`,
  },
];

const poems = [
  {
    title: 'Cam',
    text: `Bir cam var aramızda,
ince, sessiz, berrak.
Sen suyun içinden bakıyorsun,
ben havanın içinden.

İkimiz de aynı ışığı görüyoruz:
pencereden süzülen,
kumun üstünde titreyen,
bir an duran, sonra kaçan.`,
  },
  {
    title: 'Kabarcık',
    text: `Dipten kalkar küçük bir kabarcık,
kimseye bir şey söylemeden.
Yükselir, büyür, sallanır,
yüzeye varınca kaybolur.

Belki de bütün mesele budur:
hafif olmak,
ve yukarıya doğru
sabırla gitmek.`,
  },
  {
    title: 'Gece Akvaryumu',
    text: `Işıklar söndüğünde
balıklar yavaşlar,
bitkiler nefesini tutar,
su bir battaniye olur.

Odada yalnız saatin sesi,
bir de filtrenin
uzaktan gelen
dere şırıltısı.`,
  },
  {
    title: 'Japon Balığına',
    text: `Turuncu bir cümle gibisin
mavinin ortasında.
Ne acelen var ne derdin,
bir yemi kovalıyorsun sadece.

Bana da öğret:
küçük bir dünyada
büyük bir sakinlikle
yaşamayı.`,
  },
];

const letters = [
  {
    title: 'Birinci Mektup',
    text: `Sevgili Deniz,

Feneri devralalı bir hafta oldu. Burada günler dalgaların sayısıyla ölçülüyor. Sabah sisi kalkınca ufukta hiçbir şey olmuyor ve ben bunun ne kadar güzel olduğunu yeni fark ediyorum.

Kulenin dibinde, kayaların arasında küçük bir gölcük var. Gelgit çekilince içinde birkaç küçük balık kalıyor. Onlara isim verdim. Biraz deli olduğumu düşünebilirsin.`,
  },
  {
    title: 'İkinci Mektup',
    text: `Sevgili Deniz,

Fırtına üç gün sürdü. Lambanın camını her saat sildim, tuz bir anda kaplıyor her yeri. Geceleri ışığın döndüğünü izlerken düşündüm: bir fener kimseyi kurtarmaz aslında, sadece "buradayım" der. Gerisini gemiler kendisi yapar.

Gölcükteki balıklar fırtınadan sağ çıktı. Su bulanık ama hepsi orada.`,
  },
  {
    title: 'Üçüncü Mektup',
    text: `Sevgili Deniz,

Bugün kasabadan eski bir cam kavanoz aldım. İçine gölcükten biraz su, birkaç taş ve bir avuç yosun koydum. Pencerenin önünde duruyor. Güneş içinden geçerken masaya yeşil bir gölge düşürüyor.

Bir şeyi büyütmenin en iyi yolu, önce onun küçük halini sevmekmiş.`,
  },
  {
    title: 'Son Mektup',
    text: `Sevgili Deniz,

Bahar geldi. Kavanoz artık bir akvaryum oldu, kasabadaki çocuklar her cumartesi bakmaya geliyor. Feneri de onlara anlatıyorum: ışığın dönüşünü, gece gemilerini, sisin sesini.

Bir gün buraya gelirsen sana gölcüğü göstereceğim. Balıklar seni tanımaz ama ben onlara senden çok bahsettim.

Sevgiyle,
Fener bekçisi`,
  },
];

const breath = [
  {
    title: 'Dört-Yedi-Sekiz',
    text: `Rahat bir yere otur ve gözünü akvaryumdaki bir balığa sabitle.

Burnundan dört saniye boyunca nefes al.
Yedi saniye tut.
Sekiz saniyede ağzından yavaşça ver.

Dört kez tekrarla. Balığın yüzgeçlerinin ritmine kendi nefesini uydurmayı dene.`,
  },
  {
    title: 'Kabarcık Sayma',
    text: `Hava taşından yükselen kabarcıkları izle. Birini seç ve yüzeye varana kadar gözünle takip et. Sonra bir sonrakini.

Aklına başka şeyler gelirse onları da birer kabarcık gibi düşün: gelir, yükselir, gider. Onları tutmaya çalışma.`,
  },
  {
    title: 'İzleme Modu',
    text: `Bazen hiçbir şey yapmamak en iyisidir. Koltuğa dokun ya da göz simgesine bas: bütün düğmeler kaybolur ve sadece su kalır.

Radyoyu yağmur kanalına al, sesi biraz kıs. Beş dakika boyunca yalnızca izle.`,
  },
];

export const BOOKS = [
  { title: 'Akvaryumcunun El Kitabı', short: 'El Kitabı', color: '#2f6f6a', w: 30, h: 104, pages: () => guide },
  {
    title: 'Su Altı Atlası', short: 'Atlas', color: '#3a5a8c', w: 34, h: 110,
    pages: (s) => Object.entries(SPECIES).map(([k, sp]) => {
      const seen = s.discovered.includes(k);
      return seen
        ? { title: sp.name, species: k, text: `${sp.desc}\n\nSevdiği sıcaklık: ${sp.temp[0]}–${sp.temp[1]}°C\nİlk görüldüğü yer: ${TANKS[sp.stage].name}\nİnci değeri: ${sp.value}${sp.breed ? '\nÜreme: Su temiz ve keyifler yerindeyse yavru verir.' : ''}` }
        : { title: '???', text: `Bu sayfa henüz boş. ${TANKS[sp.stage].name} kademesine ulaşınca mağazada bu canlıyla tanışabilirsin.` };
    }),
    isNew: (s) => (s.read.atlas || 0) < s.discovered.length,
    mark: (s) => (s.read.atlas = s.discovered.length),
  },
  {
    title: 'Akvaryum Günlüğüm', short: 'Günlük', color: '#a0522d', w: 28, h: 96,
    pages: (s) => {
      const list = [...s.journal].reverse();
      const out = [];
      for (let i = 0; i < list.length; i += 6) out.push({ title: i === 0 ? 'Son kayıtlar' : 'Daha eski', text: list.slice(i, i + 6).map((e) => `${e.d}\n${e.text}`).join('\n\n') });
      return out.length ? out : [{ title: 'Boş sayfa', text: 'Henüz bir şey yazılmadı.' }];
    },
    isNew: (s) => (s.read.journal || 0) < s.journal.length,
    mark: (s) => (s.read.journal = s.journal.length),
  },
  { title: 'Kıyı Şiirleri', short: 'Şiirler', color: '#6b4c7a', w: 24, h: 92, pages: () => poems },
  { title: 'Fener Bekçisinin Mektupları', short: 'Mektuplar', color: '#b9853a', w: 30, h: 100, pages: () => letters },
  { title: 'Nefes Defteri', short: 'Nefes', color: '#4f7f5a', w: 22, h: 86, pages: () => breath },
];
