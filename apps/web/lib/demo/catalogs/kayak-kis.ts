import { LIB as L } from "../images.library.generated";
import { tour, type DemoCatalog } from "../types";

const ULUDAG = tour({
  slug: "uludag-kayak-ve-bursa-kis-turu",
  name: "Uludağ Kayak & Bursa Kış Turu",
  short: "Türkiye'nin en köklü kayak merkezinde iki gün kayak, Bursa'da İskender ve kestane şekeri: üç günlük şehre yakın kış kaçamağı.",
  desc:
    "Uludağ, İstanbul'dan kısa mesafede kolayca ulaşılabilen, hem yeni başlayanlara hem orta seviye kayakçılara uygun pistleriyle bilinir. İlk gün dersle başlıyor, ikinci gün pist keyfini serbest bırakıyoruz.\n\nBursa'da Ulu Camii, Koza Han ve Kapalı Çarşı'yı gezip İskender kebap ve kestane şekeri tadıyoruz. Teleferikle çıkış, manzara ve akşam şömine başında sohbet turun en keyifli kısımları.",
  loc: "Bursa / Uludağ",
  cat: "Yurtiçi Kayak",
  price: 7900,
  days: 3,
  nights: 2,
  cap: 28,
  cover: L.uludagSki,
  gallery: [L.uludagSki, L.erciyes, L.sarikamis],
  inc: [
    "2 gece otel konaklaması (yarım pansiyon)",
    "Konforlu turizm aracı ve transferler",
    "2 saat başlangıç kayak dersi",
    "Teleferik gidiş-dönüş",
    "Bursa şehir turu ve rehberlik",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Kayak ekipmanı kiralama (günlük)", "Pist ve lift kartları", "Öğle yemekleri", "Bahşişler"],
  plan: [
    ["1", "Uludağ'a Çıkış", "Sabah hareket, teleferikle otele yerleşme, ısınma ve ilk kayak dersi."],
    ["2", "Pist Günü", "Tüm gün kayak veya snowboard, öğle arası dağ evinde sıcak çorba."],
    ["3", "Bursa", "Kahvaltı sonrası Bursa'ya iniş, Ulu Camii, Koza Han ve İskender tadımı. Dönüş."],
  ],
  info: "Kayak ekipmanı otelde veya pist başında kiralanabilir. Kışlık giysi, eldiven, gözlük ve güneş kremi şarttır.",
  dep: [12, 19, 26, [40, 6], 54, 68],
  child: 0.25,
});

const ERCIYES = tour({
  slug: "erciyes-kayak-ve-kapadokya-kis-turu",
  name: "Erciyes Kayak & Karlı Kapadokya",
  short: "Erciyes'in 45 km'lik pistlerinde kayak, ertesi gün karla örtülü Kapadokya'nın peri bacaları: dört günlük kış rotası.",
  desc:
    "Erciyes Kayak Merkezi, Türkiye'nin en uzun pist ağlarından birine sahip. İlk iki günümüzü kayak ve snowboard için ayırıyor, akşamları Kayseri'de yerel mantı ve pastırma tadımı yapıyoruz.\n\nÜçüncü gün kar altındaki Kapadokya'ya geçiyor; Göreme, Uçhisar ve vadi manzaralarını beyaz örtünün altında gezmek ayrı bir deneyim. Mağara otelde gece konaklama paketin parçasıdır.",
  loc: "Kayseri / Nevşehir",
  cat: "Yurtiçi Kayak",
  price: 11900,
  days: 4,
  nights: 3,
  cap: 24,
  cover: L.erciyes,
  gallery: [L.erciyes, L.uludagSki],
  inc: [
    "2 gece Erciyes otelinde yarım pansiyon, 1 gece Kapadokya mağara otelinde kahvaltılı",
    "Turizm aracı ve transferler",
    "Başlangıç kayak dersi (2 saat)",
    "Göreme ve Uçhisar rehberli gezisi",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Kayak ekipmanı kiralama", "Lift kartları", "Öğle yemekleri", "Bahşişler"],
  plan: [
    ["1", "Kayseri & Erciyes", "Havalimanı karşılama, Erciyes'e transfer, öğleden sonra pist keşfi."],
    ["2", "Pist Günü", "Tüm gün kayak ve snowboard, akşam şömine başında sohbet."],
    ["3", "Kapadokya", "Göreme Açık Hava Müzesi, Uçhisar Kalesi ve karlı vadiler; mağara otelde konaklama."],
    ["4", "Dönüş", "Serbest sabah ve havalimanına transfer."],
  ],
  info: "Kar durumuna göre pist açıklıkları değişebilir. Erciyes'te rakım 2.200 m'yi bulur; sıcak giyinin.",
  dep: [15, 29, [43, 5], 64, 78],
  child: 0.2,
});

const PALANDOKEN = tour({
  slug: "palandoken-kayak-ve-erzurum-kultur-turu",
  name: "Palandöken Kayak & Erzurum Kültür Turu",
  short: "Dünyanın en uzun sezonlu kayak merkezlerinden Palandöken'de kayak, Erzurum'un Selçuklu mirası ve cağ kebabı: beş günlük Doğu Anadolu kışı.",
  desc:
    "Palandöken, kuru ve hafif karıyla bilinen, sezonu mart ayına kadar uzayan bir merkez. Dört günümüzü kayak ve snowboard, kalan zamanı ise Erzurum'un kültür dokusuna ayırıyoruz.\n\nÇifte Minareli Medrese, Üç Kümbetler ve Erzurum Kalesi'ni gezip cağ kebabı ve Erzurum tatlılarını tadıyoruz. Serbest zaman için Konaklı kayak merkezi ve termal tesisler seçenek olarak sunulur.",
  loc: "Erzurum",
  cat: "Yurtiçi Kayak",
  price: 15600,
  days: 5,
  nights: 4,
  cap: 24,
  cover: L.palandoken,
  gallery: [L.palandoken, L.erciyes, L.sarikamis],
  inc: [
    "4 gece 5 yıldızlı kayak otelinde yarım pansiyon",
    "Havalimanı transferleri",
    "3 saat kayak dersi",
    "Erzurum şehir turu ve cağ kebabı yemeği",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["İstanbul/Ankara–Erzurum uçak bileti", "Ekipman kiralama ve lift kartı", "Öğle yemekleri", "Bahşişler"],
  plan: [
    ["1", "Erzurum'a Varış", "Havalimanı karşılama ve otele yerleşme; akşam pist başında yemek."],
    ["2", "Kayak Günü", "Sabah ders, öğleden sonra pistlerde serbest kayak."],
    ["3", "Kayak & Termal", "Gün boyu kayak; akşam termal havuzda dinlenme."],
    ["4", "Erzurum Kültür Turu", "Çifte Minareli Medrese, Üç Kümbetler, Kale ve cağ kebabı öğle yemeği."],
    ["5", "Dönüş", "Serbest sabah ve havalimanı transferi."],
  ],
  info: "Doğu Anadolu'da kış sıcaklığı -25°C'ye düşebilir. Termal giyecekler, bere ve kalın eldiven şarttır.",
  dep: [20, [34, 4], 48, 62, 76],
  child: 0.2,
});

const SARIKAMIS = tour({
  slug: "sarikamis-kayak-ve-dogu-ekspresi-kis-masali",
  name: "Sarıkamış Kış Masalı & Kars",
  short: "Kar yüklü sarıçam ormanlarında kayak, Kars'ta Rus mimarisi ve Ani Harabeleri: dört günlük Doğu Anadolu kış masalı.",
  desc:
    "Sarıkamış, sarıçam ormanlarının içinde, Türkiye'nin en kuru kar kalitesine sahip kayak merkezlerinden biri. Pistlerde kayak, akşamları sıcak çorba ve yöresel kaşar tadı.\n\nKars'ta Baltık mimarisinin kar altındaki hali, Kars Kalesi ve Ani Harabeleri'nin sessiz bozkırı programın kültür yönünü oluşturur. İsteyenler için atlı kızak turu ve kar motosikleti seçenekleri sunulur.",
  loc: "Kars",
  cat: "Yurtiçi Kayak",
  price: 13400,
  days: 4,
  nights: 3,
  cap: 22,
  cover: L.sarikamis,
  gallery: [L.sarikamis, L.karsTrain, L.ani],
  inc: [
    "3 gece otel konaklaması (kahvaltı ve akşam yemeği dahil)",
    "Ulaşım ve transferler",
    "Başlangıç kayak dersi",
    "Kars şehir turu ve Ani Harabeleri girişi",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Kars uçak bileti", "Ekipman kiralama ve lift kartı", "Kar motosikleti ve kızak turları", "Bahşişler"],
  plan: [
    ["1", "Kars'a Varış", "Karşılama ve Sarıkamış'a transfer, otele yerleşme."],
    ["2", "Sarıkamış Pistleri", "Sabah ders, öğleden sonra serbest kayak; akşam yöresel yemek."],
    ["3", "Kars & Ani", "Kars Kalesi, Baltık sokakları ve Ani Harabeleri'nde karlı ziyaret."],
    ["4", "Dönüş", "Kars Havalimanı'na transfer."],
  ],
  info: "Ani Harabeleri'ne ziyaret hava şartlarına bağlıdır. Termal çorap, bere ve eldiven mutlaka alınmalıdır.",
  dep: [18, 32, [46, 4], 60, 74],
  child: 0.2,
});

const BANSKO = tour({
  slug: "bansko-bulgaristan-kayak-turu",
  name: "Bansko Kayak Turu: Bulgaristan",
  short: "Avrupa'nın uygun fiyatlı kayak cenneti Bansko'da bir hafta sonu: modern gondolalar, 75 km pist ve tarihi kasaba atmosferi.",
  desc:
    "Bulgaristan'ın Pirin Dağları'ndaki Bansko, modern gondol sistemi, kaliteli pistleri ve uygun fiyatıyla Avrupa'nın en sevilen kayak merkezlerinden biri. Kasaba, taş sokakları ve geleneksel tavernalarıyla da keyifli.\n\nPaketimize otel, yarım pansiyon ve havalimanı transferleri dahildir. İstanbul'dan Sofya'ya kısa uçuşla, kara yoluyla Bansko'ya geçiyoruz.",
  loc: "Bansko, Bulgaristan",
  cat: "Yurtdışı Kayak",
  price: 21900,
  days: 4,
  nights: 3,
  cap: 24,
  cover: L.bansko,
  gallery: [L.bansko, L.uludagSki, L.erciyes],
  inc: [
    "İstanbul–Sofya gidiş-dönüş uçak bileti",
    "3 gece 4 yıldızlı otel (yarım pansiyon)",
    "Sofya–Bansko transferleri",
    "Rehberlik",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Ekipman ve lift kartı", "Öğle yemekleri", "Kayak dersi", "Bahşişler"],
  plan: [
    ["1", "İstanbul — Sofya — Bansko", "Uçuş, transfer ve akşam kasabada yürüyüş."],
    ["2", "Pist Günü", "Gondolla pistlere çıkış, tüm gün kayak."],
    ["3", "Pist & Termal", "Serbest kayak; akşam spa ve geleneksel taverna yemeği."],
    ["4", "Dönüş", "Sofya'ya transfer ve İstanbul'a uçuş."],
  ],
  info: "Bulgaristan'a giriş koşullarını seyahat öncesi güncel olarak kontrol edin. Hafta sonu dönemlerinde lift kuyrukları artabilir.",
  dep: [22, 36, [50, 5], 64],
  child: 0.15,
});

export const KAYAK_KIS: DemoCatalog = {
  id: "kayak-kis",
  blurb:
    "{name}, Türkiye'nin ve Bulgaristan'ın en iyi kayak merkezlerinde otel, ders ve ulaşım dahil paketlerle, her seviyeye uygun kış tatilleri sunar.",
  hero: {
    heading: "Kar, Dağ ve Sıcak Bir Şömine",
    subheading: "Uludağ'dan Palandöken'e, Sarıkamış'tan Bansko'ya: otel, ders ve ulaşım dahil kayak turları.",
  },
  about: {
    body:
      "{name} olarak kayak sezonunu sabırsızlıkla bekleyenleri, ilk kez kayak yapmak isteyenlerle bir araya getiriyoruz. Merkezleri her sezon yeniden denetliyor, otel ve ders organizasyonlarını önceden planlıyoruz.\n\nHer pakette otel, yarım pansiyon ve transferler standarttır; ders ve ekipman seçenekleri ihtiyaca göre eklenir.",
    image: L.uludagSki,
  },
  promo: {
    heading: "Şirketinizle Kayak Etkinliği",
    description: "Takım etkinlikleri, okul gezileri ve arkadaş grupları için kayak organizasyonu hazırlıyoruz.",
    image: L.erciyes,
  },
  custom: {
    heading: "Kayak Okulu & Ekipman Desteği",
    body:
      "İlk kez kayak yapacaklar için sertifikalı eğitmenlerle başlangıç dersleri, ekipman kiralama ve lift kartı organizasyonunu paketlerimize dahil edebiliyoruz.\n\nÇocuk gruplarına özel ders ve güvenlik programları da sunuyoruz.",
    image: L.sarikamis,
  },
  gallery: [
    { url: L.uludagSki, alt: "Uludağ kayak" },
    { url: L.erciyes, alt: "Erciyes teleferik" },
    { url: L.palandoken, alt: "Palandöken kayak merkezi" },
    { url: L.sarikamis, alt: "Sarıkamış karlı ormanı" },
    { url: L.bansko, alt: "Bansko kayak merkezi" },
    { url: L.ani, alt: "Ani Harabeleri" },
    { url: L.karsTrain, alt: "Doğu Ekspresi" },
    { url: L.nemrut, alt: "Nemrut Dağı'nda kış" },
  ],
  destinationsHeading: "Kayak Merkezlerimiz",
  stats: [
    { label: "Kayak Merkezi", value: "7" },
    { label: "Sezon Misafiri", value: "5.200+" },
    { label: "Kayak Eğitmeni", value: "40" },
    { label: "Memnuniyet", value: "%97" },
  ],
  whyUs: [
    { title: "Her Seviyeye Uygun", description: "Yeni başlayanlardan ileri seviyeye kadar herkese uygun pist ve ders seçenekleri." },
    { title: "Otel + Pist Kolaylığı", description: "Pistlere yakın oteller, kolay erişim ve yarım pansiyon konforu." },
    { title: "Ders ve Ekipman", description: "Sertifikalı eğitmen, kayak ve snowboard ekipmanı kiralama organizasyonu." },
    { title: "Güvenli Ulaşım", description: "Kış lastikli araçlar ve deneyimli şoförlerle yol güvenliği." },
    { title: "Hava ve Kar Takibi", description: "Pist ve kar durumunu günlük izler, programı buna göre düzenleriz." },
    { title: "Sigorta Dahil", description: "Tüm turlarda seyahat sağlık ve kaza sigortası pakete dahildir." },
  ],
  faq: [
    { question: "Hiç kayak yapmadım, katılabilir miyim?", answer: "Elbette. Paketlerimizde başlangıç dersleri sunuyoruz; sertifikalı eğitmenler ilk günden pistte sizinle olur." },
    { question: "Ekipman otelde mi kiralanır?", answer: "Evet. Çoğu otelde veya pist başında kayak/snowboard ekipmanı günlük olarak kiralanır; rezervasyon sırasında ön talep alabiliriz." },
  ],
  blogCategories: [
    { name: "Kayak Rehberi", description: "Pist, ekipman ve teknik bilgiler" },
    { name: "Merkez Tanıtımı", description: "Kayak merkezlerine yakından bakış" },
    { name: "Kış Notları", description: "Kış seyahati için ipuçları" },
  ],
  tours: [ULUDAG, ERCIYES, PALANDOKEN, SARIKAMIS, BANSKO],
  posts: [
    {
      slug: "ilk-kez-kayak-yapacaklar-icin-rehber",
      title: "İlk Kez Kayak Yapacaklar İçin 8 Başlangıç Önerisi",
      excerpt: "Doğru ekipman, ilk ders ve yaygın hatalar: kayağa yeni başlayanlar için pratik rehber.",
      cover: L.uludagSki,
      category: "Kayak Rehberi",
      tags: ["Başlangıç"],
      minutes: 4,
      daysAgo: 5,
      body:
        "İlk kayak deneyiminde birkaç basit kural keyfinizi artırır:\n\n1. **Ders alın:** Eğitmen eşliğinde ilk gün tüm temelleri öğrenirsiniz.\n2. **Doğru bot:** Ayak numarasına uygun, sıkı fakat rahat bir bot seçin.\n3. **Katmanlı giyin:** İç giyim, orta kat ve su geçirmez dış katman.\n4. **Kask:** Özellikle çocuklar için zorunlu.\n5. **Güneş koruması:** Karda UV yansıması şiddetlidir.\n6. **Dinlenme molaları:** Kas yorgunluğu kazalara neden olur.\n7. **Pist işaretleri:** Yeşil/mavi pistlerle başlayın.\n8. **Eğlenin:** İlk gün düşmek normal!",
    },
    {
      slug: "erciyes-palandoken-uludag-karsilastirma",
      title: "Erciyes, Palandöken, Uludağ: Hangi Kayak Merkezi Size Göre?",
      excerpt: "Pist uzunluğu, kar kalitesi ve ulaşım açısından Türkiye'nin üç büyük kayak merkezi.",
      cover: L.erciyes,
      category: "Merkez Tanıtımı",
      tags: ["Karşılaştırma"],
      minutes: 4,
      daysAgo: 14,
      body:
        "- **Uludağ:** İstanbul'a yakın; kısa kaçamak için ideal. Pistler orta zorlukta, bölgede sis sık.\n- **Erciyes:** Geniş pist ağı ve modern teleferikler; Kapadokya ile kombine edilebilir.\n- **Palandöken:** Kuru kar kalitesi ve uzun sezon; Doğu Anadolu kültürüyle birlikte planlanır.\n\nÜç merkezi de tek bir sezonda denemek kayak severler için güzel bir hedef.",
    },
    {
      slug: "sarikamis-kis-turu-ne-giyilir",
      title: "Sarıkamış Kış Turunda Ne Giyilmeli?",
      excerpt: "-20°C'de rahat etmek için katmanlı giyinme rehberi ve unutulmaması gereken aksesuarlar.",
      cover: L.sarikamis,
      category: "Kış Notları",
      tags: ["Hazırlık"],
      minutes: 3,
      daysAgo: 23,
      body:
        "Doğu Anadolu kışında sıcaklık -20°C'nin altına inebilir. Doğru giyinmek konforun anahtarıdır:\n\n- **İç katman:** Termal içlik (yün veya sentetik, pamuk değil)\n- **Orta katman:** Polar veya yün kazak\n- **Dış katman:** Su ve rüzgâr geçirmez mont ve pantolon\n- **Aksesuarlar:** Bere, boyunluk, kayak eldiveni, termal çorap\n- **Ayakkabı:** Kaymaz tabanlı, su geçirmez bot\n\nEksik bir parça için rezervasyon sonrası bize danışın; öneri listesi paylaşırız.",
    },
    {
      slug: "bansko-neden-populer",
      title: "Bansko Neden Bu Kadar Popüler? 5 Neden",
      excerpt: "Bulgaristan'ın Pirin Dağları'ndaki Bansko, yıllardır Türk kayakseverlerin favorilerinden.",
      cover: L.bansko,
      category: "Merkez Tanıtımı",
      tags: ["Bansko", "Bulgaristan"],
      minutes: 3,
      daysAgo: 32,
      body:
        "1. **Modern gondol sistemi:** Kuyruk sürelerini kısaltır.\n2. **Fiyat/performans:** Avrupa'nın birçok merkezine göre daha uygun.\n3. **Kasaba atmosferi:** Taş sokaklar ve geleneksel tavernalar.\n4. **Pist çeşitliliği:** Başlangıçtan ileri seviyeye.\n5. **Ulaşım:** İstanbul'dan Sofya'ya 1 saat 15 dakikalık uçuş.",
    },
  ],
  reviewPool: [
    { author: "Mert A.", rating: 5, title: "İlk kayak deneyimim harikaydı", comment: "Hiç kayak yapmamıştım; eğitmen çok sabırlıydı, ikinci gün mavi pistte rahat kaydım. Otel pist başındaydı, çok pratikti.", verified: true, daysAgo: 9, reply: "Yorumunuz için teşekkürler Mert Bey, kayak sezonunda görüşmek üzere!" },
    { author: "Cansu E.", rating: 5, comment: "Organizasyon çok iyiydi. Transferlerde bekleme olmadı, otel sıcacıktı. Akşam şömine başında sohbet çok keyifliydi.", verified: true, daysAgo: 24 },
    { author: "Kerem Y.", rating: 4, title: "Güzel ama kalabalık", comment: "Hafta sonu pistlerde kuyruk vardı ama kar kalitesi çok iyiydi. Eğitmen gerçekten iyiydi.", verified: true, daysAgo: 41 },
    { author: "Merve T.", rating: 5, comment: "Çocuklarla gittik; çocuk dersleri ve güvenlik konusunda çok titizlerdi.", verified: false, daysAgo: 58 },
    { author: "Onur D.", rating: 5, title: "Ekip ruhu için ideal", comment: "Şirket ekibiyle katıldık; ders, ekipman ve yemekler hazırdı. Herkes çok memnun kaldı.", verified: true, daysAgo: 77 },
    { author: "Pelin K.", rating: 4, comment: "Kapadokya karlı çok güzeldi; program yoğun ama dengeliydi. Tekrar katılmak isterim.", verified: true, daysAgo: 98 },
  ],
};
