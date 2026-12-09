import { DEMO_IMAGES as I } from "../images.generated";
import { type DemoCatalog, type PostSeed, type ItineraryDayBlock, type TourSeed } from "../types";

function block(id: string, dayStart: number, dayEnd: number, title: string, content: string): ItineraryDayBlock {
  return { id, dayStart, dayEnd, title, content };
}

export const KARMA_TOURS: TourSeed[] = [
  {
    id: "demo-tour-kapadokya",
    slug: "kapadokya-balon-ve-vadiler-turu",
    name: "Kapadokya Balon & Vadiler Turu",
    shortDescription: "Gün doğumunda gökyüzünde balonlar, peri bacaları arasında vadi yürüyüşleri ve mağara otelde konaklama.",
    description:
      "Kapadokya'nın masalsı manzarasını iki günde en iyi şekilde yaşamanız için tasarladık. Birinci gün Göreme Açık Hava Müzesi, Uçhisar Kalesi ve Paşabağ peri bacalarını gezer, akşam yöresel yemeklerle mağara otelinize yerleşirsiniz.\n\nİkinci gün şafak vakti balonlarla gün doğumunu gökyüzünden izlemek (hava koşullarına bağlı olarak opsiyonel) turun en unutulmaz anı olur. Ardından Kızılçukur vadisinde kısa bir yürüyüş ve Avanos'ta çömlek atölyesi ziyareti ile yolculuğu tamamlarsınız.\n\nGruplarımız en fazla 24 kişiyle sınırlıdır; böylece her misafir rehberimizle birebir ilgilenilir.",
    location: "Nevşehir",
    category: "Doğa & Macera",
    price: 6450,
    days: 2,
    nights: 1,
    capacity: 24,
    cover: I.balloons,
    gallery: [I.balloons2, I.goreme, I.uchisar, I.cappadociaAerial],
    included: [
      "Mağara otelde 1 gece kahvaltı dahil konaklama",
      "Lüks turizm aracıyla tüm transferler",
      "Profesyonel rehberlik hizmeti",
      "Göreme Açık Hava Müzesi giriş ücreti",
      "Akşam yemeği (yöresel menü)",
      "Seyahat sağlık ve kaza sigortası",
    ],
    excluded: ["Balon turu bedeli (opsiyonel, yerinde ödenir)", "Öğle yemekleri", "Kişisel harcamalar", "Ekstra içecekler"],
    itinerary: [
      block("k1", 1, 1, "Göreme & Uçhisar", "Sabah erken saatlerde hareket. Göreme Açık Hava Müzesi, Uçhisar Kalesi panoraması ve Paşabağ peri bacaları. Akşam mağara otelde yerleşme ve yöresel akşam yemeği."),
      block("k2", 2, 2, "Gün Doğumu & Vadiler", "İsteğe bağlı balon turu ile gün doğumu. Kahvaltı sonrası Kızılçukur vadisinde yürüyüş, Avanos'ta çömlek atölyesi ve dönüş yolculuğu."),
    ],
    importantInfo:
      "Balon uçuşları hava koşullarına bağlıdır; iptal halinde bedel iade edilir. Rahat yürüyüş ayakkabısı ve kat kat giyinmeniz önerilir. Hamilelik ve ciddi kalp rahatsızlığı olan misafirler için balon turu önerilmez.",
    departures: [
      { offset: 6, seatsLeft: 4 },
      { offset: 20 },
      { offset: 34, priceDelta: 400 },
      { offset: 55 },
    ],
    childDiscount: 0.2,
  },
  {
    id: "demo-tour-pamukkale",
    slug: "pamukkale-ve-hierapolis-gunubirlik-turu",
    name: "Pamukkale & Hierapolis Günübirlik Turu",
    shortDescription: "Bembeyaz travertenlerde yürüyüş, antik havuzda yüzme ve Hierapolis antik kentinde bir gün.",
    description:
      "Pamukkale'nin bembeyaz travertenleri, binlerce yıldır şifa arayanların uğrak noktası. Turumuzda travertenlerde yalın ayak yürür, Kleopatra'nın antik havuzunda (isteğe bağlı) yüzer, Hierapolis antik tiyatrosunu ve Aziz Philip Martyrionu'nu gezersiniz.\n\nGün boyu rehberiniz size bölgenin tarihini anlatır, en güzel fotoğraf noktalarını gösterir. Akşam rahat bir dönüş yolculuğu ile gününüzü tamamlarsınız.",
    location: "Denizli",
    category: "Doğa & Macera",
    price: 1950,
    days: 1,
    nights: 0,
    capacity: 40,
    cover: I.pamukkale,
    gallery: [I.pamukkale2, I.hierapolis],
    included: ["Konforlu araçla gidiş-dönüş ulaşım", "Rehberlik hizmeti", "Pamukkale & Hierapolis giriş ücreti", "Öğle yemeği (açık büfe)", "Seyahat sigortası"],
    excluded: ["Kleopatra Antik Havuzu girişi (isteğe bağlı)", "Kişisel harcamalar", "Ekstra içecekler"],
    itinerary: [
      block("p1", 1, 1, "Travertenler & Antik Kent", "Sabah hareket, travertenlerde serbest yürüyüş, Hierapolis antik tiyatrosu ve nekropol gezisi. Öğle yemeği sonrası serbest zaman ve akşam dönüş."),
    ],
    importantInfo: "Travertenlerde ayakkabı giyilmez; kaymaz terlik ve ıslak havlu getirmenizi öneririz. Güneş kremi ve şapka şarttır.",
    departures: [{ offset: 3 }, { offset: 10, seatsLeft: 6 }, { offset: 17 }, { offset: 24 }, { offset: 31 }],
    childDiscount: 0.3,
  },
  {
    id: "demo-tour-efes",
    slug: "efes-antik-kenti-ve-sirince-turu",
    name: "Efes Antik Kenti & Şirince Turu",
    shortDescription: "Celsus Kütüphanesi'nden Meryem Ana Evi'ne, ardından Şirince'nin taş sokaklarında şarap tadımı.",
    description:
      "Antik dünyanın en iyi korunmuş şehirlerinden Efes'i uzman bir rehberle adım adım keşfediyoruz: Celsus Kütüphanesi, Büyük Tiyatro, Hadrian Tapınağı ve Mermer Cadde. Öğleden sonra Meryem Ana Evi ve sevimli Şirince köyünde serbest zaman sizi bekliyor.\n\nŞirince'de yöresel meyve şaraplarını tadabilir, el yapımı zeytinyağlı ürünler satın alabilirsiniz.",
    location: "İzmir",
    category: "Kültür & Tarih",
    price: 1750,
    days: 1,
    nights: 0,
    capacity: 35,
    cover: I.celsus,
    gallery: [I.celsus2, I.sirince, I.sirince2],
    included: ["Gidiş-dönüş ulaşım", "Rehberlik", "Efes Antik Kenti giriş ücreti", "Meryem Ana Evi ziyareti", "Şirince şarap tadımı", "Seyahat sigortası"],
    excluded: ["Öğle yemeği", "Terrace Houses (Yamaç Evler) ek giriş ücreti", "Kişisel harcamalar"],
    itinerary: [
      block("e1", 1, 1, "Efes Antik Kenti", "Mermer Cadde, Celsus Kütüphanesi ve Büyük Tiyatro rehber eşliğinde gezilir."),
      block("e2", 1, 1, "Meryem Ana Evi & Şirince", "Öğleden sonra Meryem Ana Evi'ni ziyaret, ardından Şirince köyünde serbest zaman ve şarap tadımı."),
    ],
    importantInfo: "Antik kentte yürüyüş mesafesi yaklaşık 3 km'dir. Rahat ayakkabı ve güneş koruması önerilir.",
    departures: [{ offset: 4 }, { offset: 11 }, { offset: 18, seatsLeft: 3 }, { offset: 25 }, { offset: 32 }],
    childDiscount: 0.3,
  },
  {
    id: "demo-tour-istanbul",
    slug: "istanbul-bogaz-ve-tarihi-yarimada-turu",
    name: "İstanbul Boğaz & Tarihi Yarımada Turu",
    shortDescription: "Ayasofya, Sultanahmet, Galata ve Boğaz turu: iki kıtayı birleştiren şehirde 3 gün.",
    description:
      "İstanbul'u ilk kez görenler için ideal bir rota. Birinci gün Sultanahmet meydanında Ayasofya, Sultanahmet Camii ve Topkapı Sarayı; ikinci gün Boğaz'da tekne turu, Galata Kulesi ve İstiklal Caddesi; üçüncü gün ise Kapalıçarşı ve Mısır Çarşısı ile alışveriş ve serbest zaman.\n\nOtelimiz tarihi yarımadada, her şeye yürüme mesafesindedir. Deneyimli rehberimiz size şehrin hikâyelerini anlatırken zamanı sizin hızınıza göre ayarlar.",
    location: "İstanbul",
    category: "Şehir Turu",
    price: 7900,
    days: 3,
    nights: 2,
    capacity: 20,
    cover: I.bosphorus,
    gallery: [I.hagiaSophia, I.blueMosque, I.galata],
    included: ["Tarihi yarımadada 4 yıldızlı otelde 2 gece kahvaltılı konaklama", "Boğaz tekne turu", "Tüm müze giriş ücretleri", "Profesyonel rehberlik", "Havalimanı transferleri", "Seyahat sigortası"],
    excluded: ["Uçak/otobüs biletleri", "Öğle ve akşam yemekleri", "Kişisel harcamalar"],
    itinerary: [
      block("i1", 1, 1, "Sultanahmet", "Ayasofya, Sultanahmet Camii ve Topkapı Sarayı gezisi. Akşam serbest."),
      block("i2", 2, 2, "Boğaz & Galata", "Boğaz'da tekne turu, Galata Kulesi manzarası, İstiklal Caddesi'nde serbest zaman."),
      block("i3", 3, 3, "Çarşılar & Dönüş", "Kapalıçarşı ve Mısır Çarşısı, serbest zaman ve transfer."),
    ],
    importantInfo: "Müze ve camilerde kıyafet kurallarına dikkat edilmelidir. Ayasofya ziyaretinde ibadet saatleri nedeniyle program sırası değişebilir.",
    departures: [{ offset: 8 }, { offset: 22 }, { offset: 36, seatsLeft: 2 }, { offset: 50 }],
    childDiscount: 0.25,
  },
  {
    id: "demo-tour-karadeniz",
    slug: "karadeniz-yaylalari-ve-uzungol-turu",
    name: "Karadeniz Yaylaları & Uzungöl Turu",
    shortDescription: "Sümela Manastırı, Uzungöl ve Ayder Yaylası'nın bulutların arasındaki yeşil dünyasında 4 gün.",
    description:
      "Doğu Karadeniz'in sisli yaylaları, çağlayanları ve eşsiz yeşilini keşfedin. Trabzon'da Sümela Manastırı'nın dik kayalıklardaki hikâyesi, Uzungöl'de göl kenarı yürüyüşü, Rize'de çay bahçeleri ve Ayder Yaylası'nda kaplıca keyfi turun öne çıkanları.\n\nKonaklamalar yayla evlerinde ve butik otellerde, yemekler ise yöresel lezzetlerle (kuymak, muhlama, hamsi) planlanır.",
    location: "Trabzon / Rize",
    category: "Doğa & Macera",
    price: 8900,
    days: 4,
    nights: 3,
    capacity: 18,
    cover: I.uzungol,
    gallery: [I.sumela, I.ayder, I.kackar],
    included: ["3 gece konaklama (kahvaltı dahil)", "Tüm transferler", "Sümela Manastırı giriş ücreti", "Ayder kaplıca girişi", "Profesyonel rehberlik", "Seyahat sigortası"],
    excluded: ["Öğle ve akşam yemekleri", "Uçak biletleri", "Kişisel harcamalar"],
    itinerary: [
      block("g1", 1, 1, "Trabzon & Sümela", "Trabzon'a varış, Sümela Manastırı ziyareti ve akşam şehir turu."),
      block("g2", 2, 2, "Uzungöl", "Uzungöl'de göl çevresi yürüyüşü ve yöresel öğle yemeği."),
      block("g3", 3, 3, "Rize & Ayder", "Çay bahçeleri, Fırtına Deresi çağlayanları ve Ayder Yaylası'nda kaplıca keyfi."),
      block("g4", 4, 4, "Dönüş", "Serbest kahvaltı, alışveriş ve havalimanına transfer."),
    ],
    importantInfo: "Yaylalarda hava hızla değişir; su geçirmez mont ve yürüyüş botu getirin. Hava koşulları nedeniyle program sırası değişebilir.",
    departures: [{ offset: 12 }, { offset: 28, seatsLeft: 5 }, { offset: 45 }, { offset: 70 }],
    childDiscount: 0.2,
  },
  {
    id: "demo-tour-likya-kas",
    slug: "likya-yolu-ve-kas-tekne-turu",
    name: "Likya Sahili & Kaş Tekne Turu",
    shortDescription: "Kaş'ın turkuaz koyları, Kekova ve Kaputaş plajı: Likya kıyısında 5 günlük deniz tatili.",
    description:
      "Akdeniz'in en güzel köşelerinden Kaş'ta, tekneyle koy koy dolaşarak turkuaz sularda yüzmeniz için tasarlandı. Kekova batık şehri, Kaputaş plajı ve Ölüdeniz'de serbest zaman programın parçası.\n\nKonaklama Kaş merkezde butik otelde; akşamları liman çevresinde yürüyüş ve yerel restoranlar sizi bekliyor.",
    location: "Antalya / Kaş",
    category: "Deniz & Tekne",
    price: 12400,
    days: 5,
    nights: 4,
    capacity: 16,
    cover: I.kas,
    gallery: [I.kaputas, I.oludeniz, I.gulets],
    included: ["4 gece butik otelde kahvaltılı konaklama", "2 tam gün tekne turu (öğle yemeği dahil)", "Tüm kara transferleri", "Rehberlik hizmeti", "Seyahat sigortası"],
    excluded: ["Uçak biletleri", "Akşam yemekleri", "Dalış ve su sporları", "Kişisel harcamalar"],
    itinerary: [
      block("l1", 1, 1, "Kaş'a Varış", "Havalimanı transferi, otele yerleşme ve Kaş limanında akşam yürüyüşü."),
      block("l2", 2, 2, "Kekova Tekne Turu", "Kekova batık şehri ve Simena (Kaleköy) tam gün tekne turu."),
      block("l3", 3, 3, "Kaputaş & Serbest Zaman", "Kaputaş plajı ve serbest zaman."),
      block("l4", 4, 4, "Koylar Turu", "Tekneyle koylar turu, yüzme molaları ve öğle yemeği."),
      block("l5", 5, 5, "Dönüş", "Kahvaltı sonrası serbest zaman ve havalimanı transferi."),
    ],
    importantInfo: "Tekne turlarında deniz koşullarına göre rota değişebilir. Yüzme bilmeyenler için can yeleği sağlanır.",
    departures: [{ offset: 15 }, { offset: 32 }, { offset: 48, seatsLeft: 0 }, { offset: 64 }],
    childDiscount: 0.15,
  },
  {
    id: "demo-tour-mardin",
    slug: "mardin-ve-gobeklitepe-kultur-rotasi",
    name: "Mardin & Göbeklitepe Kültür Rotası",
    shortDescription: "İnsanlık tarihinin başlangıcı Göbeklitepe, Balıklıgöl ve taş sokaklarıyla Mardin'de 3 gün.",
    description:
      "Mezopotamya'nın kalbinde, binlerce yıllık uygarlıkların izinde bir yolculuk. Şanlıurfa'da Göbeklitepe'nin gizemli dikilitaşları ve Balıklıgöl; Mardin'de ise taş evler, çarşı ve Deyrulzafaran Manastırı sizi bekliyor.\n\nBölgenin eşsiz mutfağını (çiğ köfte, kaburga dolması, Mardin kebabı) tatmak da programın bir parçası.",
    location: "Şanlıurfa / Mardin",
    category: "Kültür & Tarih",
    price: 9600,
    days: 3,
    nights: 2,
    capacity: 22,
    cover: I.mardin,
    gallery: [I.gobeklitepe, I.balikligol, I.mardin2, I.mardin3],
    included: ["2 gece otelde kahvaltılı konaklama", "Tüm transferler", "Göbeklitepe ve müze giriş ücretleri", "Uzman rehber", "Seyahat sigortası"],
    excluded: ["Uçak biletleri", "Öğle ve akşam yemekleri", "Kişisel harcamalar"],
    itinerary: [
      block("m1", 1, 1, "Şanlıurfa", "Balıklıgöl ve Halfeti sokakları. Akşam Urfa sıra geceleri hakkında bilgilendirme."),
      block("m2", 2, 2, "Göbeklitepe", "Dünyanın en eski tapınak alanı Göbeklitepe ve Şanlıurfa Müzesi. Akşam Mardin'e geçiş."),
      block("m3", 3, 3, "Mardin Taş Sokakları", "Eski Mardin, Kasımiye Medresesi, Deyrulzafaran Manastırı ve serbest zaman."),
    ],
    importantInfo: "Yaz aylarında bölge sıcaklığı yüksektir; bol su ve şapka getirmenizi öneririz.",
    departures: [{ offset: 10 }, { offset: 25 }, { offset: 42 }, { offset: 60, seatsLeft: 4 }],
    childDiscount: 0.2,
  },
  {
    id: "demo-tour-bodrum",
    slug: "bodrum-gulet-mavi-tur",
    name: "Bodrum Gulet Mavi Tur",
    shortDescription: "Tam pansiyon guletle 4 gün 3 gece: koylarda yüzme, gün batımı ve özgürlük.",
    description:
      "Ege ve Akdeniz'in birleştiği koylarda, özel guletinizle sakin ve konforlu bir deniz tatili. Her sabah yeni bir koyda uyanır, gün boyu yüzme ve güneşlenme yapar, akşamları güvertede kaptanın hazırladığı yemeklerin tadını çıkarırsınız.\n\nGuletlerimizde klima, duş ve tuvalet bulunan kabinler, geniş güverte alanı ve canoe/SUP ekipmanları mevcuttur.",
    location: "Muğla / Bodrum",
    category: "Deniz & Tekne",
    price: 14800,
    days: 4,
    nights: 3,
    capacity: 12,
    cover: I.bodrumCastle,
    gallery: [I.fethiyeBay, I.gulets, I.oludeniz],
    included: ["Gulette 3 gece tam pansiyon konaklama", "Kaptan ve mürettebat", "Yakıt ve liman ücretleri", "Canoe ve SUP kullanımı", "Seyahat sigortası"],
    excluded: ["Alkollü içecekler", "Havalimanı transferi", "Kişisel harcamalar", "Bahşişler"],
    itinerary: [
      block("b1", 1, 1, "Bodrum'dan Hareket", "Öğleden sonra gulete yerleşme, ilk koyda yüzme molası ve akşam yemeği."),
      block("b2", 2, 3, "Koylar Arası Yolculuk", "Gün boyu yüzme, snorkel ve serbest zaman; her akşam farklı bir koyda demirleme."),
      block("b3", 4, 4, "Dönüş", "Kahvaltı sonrası Bodrum limanına dönüş."),
    ],
    importantInfo: "Yüzme bilmeyenler için can yeleği sağlanır. Deniz tutması olanlar için önceden ilaç almanız önerilir.",
    departures: [{ offset: 18 }, { offset: 39, seatsLeft: 2 }, { offset: 60 }, { offset: 81 }],
    childDiscount: 0.25,
  },
];

interface LegacyPost {
  slug: string;
  title: string;
  excerpt: string;
  cover: string;
  category: number;
  tags: number[];
  minutes: number;
  daysAgo: number;
  body: string;
}

const LEGACY_CATEGORIES = [
  { name: "Rota Rehberi", description: "Rota önerileri ve gezi planları" },
  { name: "Seyahat İpuçları", description: "Yola çıkmadan önce bilmeniz gerekenler" },
  { name: "Duyurular", description: "Yeni turlar ve kampanyalar" },
];
const LEGACY_TAGS = ["Kapadokya", "Yürüyüş", "Deniz", "Bütçe"];

const LEGACY_POSTS: LegacyPost[] = [
  {
    slug: "kapadokyada-balon-turu-rehberi",
    title: "Kapadokya'da Balon Turu: Bilmeniz Gereken Her Şey",
    excerpt: "Balon turu için en iyi mevsim, kıyafet önerileri ve uçuş iptal olursa neler olur? Kısa bir rehber.",
    cover: I.balloons,
    category: 0,
    tags: [0],
    minutes: 4,
    daysAgo: 4,
    body:
      "Kapadokya'da gün doğumunda gökyüzünde yüzlerce balonu görmek, Türkiye'nin en etkileyici deneyimlerinden biri.\n\n## En iyi zaman\n\nBalon uçuşları yıl boyunca yapılır; ancak **nisan–ekim** arası hava koşulları genellikle daha stabildir. Kış aylarında karla kaplı manzara ayrı bir güzellik sunar fakat iptal ihtimali artar.\n\n## Ne giymeli?\n\nGün doğumunda hava serin olabilir. Kat kat giyinmek en iyisi:\n\n- Rüzgâr geçirmeyen ince bir mont\n- Rahat yürüyüş ayakkabısı\n- Güneş gözlüğü ve şapka\n\n## Uçuş iptal olursa\n\nRüzgâr ve görüş şartları nedeniyle uçuş iptal edilebilir. Bu durumda balon bedeli iade edilir veya ertesi sabaha ertelenir. Turlarımızda programı buna göre esnek planlıyoruz.",
  },
  {
    slug: "karadenizde-yayla-yuruyusu-ipuclari",
    title: "Karadeniz Yaylalarında Yürüyüş: 7 Pratik İpucu",
    excerpt: "Sis, yağmur ve dik patikalar… Yayla yürüyüşüne çıkmadan önce bu listeye göz atın.",
    cover: I.ayder,
    category: 1,
    tags: [1],
    minutes: 3,
    daysAgo: 11,
    body:
      "Doğu Karadeniz yaylaları sisli ve değişken havasıyla bilinir. Güvenli ve keyifli bir yürüyüş için:\n\n1. Su geçirmez bir mont taşıyın.\n2. Bileği saran, kaymaz tabanlı bot giyin.\n3. Hava durumunu sabah ve öğle iki kez kontrol edin.\n4. Yanınıza yeterince su ve atıştırmalık alın.\n5. Rehberli turları tercih edin; patikalar işaretsiz olabilir.\n6. Telefonunuzun şarjını tam tutun.\n7. Yöresel yemekleri denemeyi unutmayın: kuymak ve muhlama!",
  },
  {
    slug: "ege-ve-akdeniz-koylari-gulet-rotasi",
    title: "Ege ve Akdeniz'in Saklı Koyları: Gulet Rotası",
    excerpt: "Bodrum'dan Gökova'ya, turkuaz suların en güzel koylarını sizin için derledik.",
    cover: I.fethiyeBay,
    category: 0,
    tags: [2],
    minutes: 5,
    daysAgo: 18,
    body:
      "Mavi tur, Türkiye'de deniz tatilinin en özgür biçimi. Her gün yeni bir koyda uyanmak ve istediğiniz zaman suya atlamak…\n\n## Rota önerisi\n\n**1. gün:** Bodrum – Karaada\n**2. gün:** Karaada – Gökova Körfezi\n**3. gün:** Cleopatra Adası\n\n## İpucu\n\nTemmuz ve ağustosta liman ve koylar kalabalıklaşır. **Mayıs, haziran ve eylül** hem daha sakin hem de deniz sıcaklığı açısından ideal.",
  },
  {
    slug: "butce-dostu-seyahat-planlama",
    title: "Bütçe Dostu Seyahat: Nasıl Planlanır?",
    excerpt: "Erken rezervasyon, doğru sezon ve grup avantajı ile tatil maliyetini nasıl düşürürsünüz?",
    cover: I.pamukkale2,
    category: 1,
    tags: [3],
    minutes: 3,
    daysAgo: 25,
    body:
      "Harika bir tatil için büyük bütçe gerekmez; doğru planlama yeter.\n\n## Altın kurallar\n\n- **Erken rezervasyon:** Kalkıştan 3-4 hafta önce yapılan taleplerde kampanya fırsatları sıkça oluyor.\n- **Sezon dışı seyahat:** Mayıs ve ekim ayları hem uygun hem sakin.\n- **Grup avantajı:** Arkadaşlarınızla birlikte katıldığınızda kişi başı maliyet düşer.",
  },
  {
    slug: "istanbulda-ilk-kez-gorulecek-yerler",
    title: "İstanbul'da İlk Kez Görülecek 10 Yer",
    excerpt: "İlk kez İstanbul'a gelenler için tarihi yarımadadan Boğaz'a sade bir liste.",
    cover: I.hagiaSophia,
    category: 0,
    tags: [],
    minutes: 4,
    daysAgo: 32,
    body:
      "İstanbul'da bir hafta bile az gelir. İlk ziyaretiniz için olmazsa olmazlar:\n\n1. Ayasofya\n2. Sultanahmet Camii\n3. Topkapı Sarayı\n4. Yerebatan Sarnıcı\n5. Kapalıçarşı\n6. Galata Kulesi\n7. Boğaz turu\n8. Mısır Çarşısı\n9. Çamlıca Tepesi\n10. Kadıköy'de bir akşam yürüyüşü\n\nHer birinin arasında yürüme mesafesi veya kısa toplu taşıma var; rehberli turlarla zaman kazanırsınız.",
  },
  {
    slug: "yeni-sezon-turlarimiz-yayinda",
    title: "Yeni Sezon Turlarımız Yayında",
    excerpt: "Mardin & Göbeklitepe kültür rotası ve Likya sahili tekne turu artık rezervasyona açık.",
    cover: I.kas,
    category: 2,
    tags: [2],
    minutes: 2,
    daysAgo: 40,
    body:
      "Yeni sezon programımız hazır! Mardin & Göbeklitepe kültür rotası ve Likya sahili tekne turu için kontenjanlar sınırlı.\n\nTurlar sayfamızdan kalkış tarihlerini inceleyip rezervasyon talebi oluşturabilirsiniz. Erken rezervasyon kampanyamızdan yararlanmayı unutmayın!",
  },
];

export const KARMA_POSTS: PostSeed[] = LEGACY_POSTS.map((post) => ({
  ...post,
  category: LEGACY_CATEGORIES[post.category].name,
  tags: post.tags.map((index) => LEGACY_TAGS[index]),
}));

export const KARMA_BLOG_CATEGORIES = LEGACY_CATEGORIES;

export const KARMA_CATALOG: DemoCatalog = {
  id: "karma",
  blurb:
    "{name}, Türkiye'nin dört bir yanında küçük gruplarla, deneyimli rehberlerle ve özenle planlanmış rotalarla unutulmaz seyahat deneyimleri sunar. Bu site, Turventa ile hazırlanmış örnek bir acente sitesidir.",
  hero: {
    heading: "Anadolu'nun Her Köşesinde Unutulmaz Bir Yolculuk",
    subheading: "Küçük gruplar, uzman rehberler ve özenle seçilmiş rotalarla hayalinizdeki tatili birlikte planlayalım.",
  },
  about: {
    body:
      "On beş yılı aşkın deneyimimizle Türkiye'nin dört bir yanında unutulmaz seyahat deneyimleri sunuyoruz. Küçük gruplar, profesyonel rehberler ve özenle planlanmış rotalarla her yolculuğu bir hikâyeye dönüştürüyoruz.\n\nHer turumuzu bizzat deneyimliyor, konaklama ve ulaşım seçeneklerini misafirlerimizin konforu için tek tek seçiyoruz.",
    image: I.goreme,
  },
  promo: {
    heading: "Hayalinizdeki Tatili Birlikte Planlayalım",
    description: "Grup, aile veya kurumsal seyahat planlarınız için size özel program hazırlıyoruz. Ücretsiz keşif görüşmesi için hemen ulaşın.",
    image: I.fethiyeBay,
  },
  custom: {
    heading: "Grup & Kurumsal Seyahatler",
    body:
      "Şirket gezileri, okul turları, aile buluşmaları ve özel günler için size özel programlar hazırlıyoruz. Ulaşım, konaklama, rehberlik ve aktivite planlamasını tek elden yönetiyoruz.\n\nBütçenize ve grup büyüklüğünüze göre ücretsiz teklif almak için bize yazın.",
    image: I.gulets,
  },
  gallery: [
    { url: I.balloons2, alt: "Kapadokya'da gün doğumunda balonlar" },
    { url: I.pamukkale2, alt: "Pamukkale travertenleri" },
    { url: I.kaputas, alt: "Kaputaş plajı" },
    { url: I.sumela, alt: "Sümela Manastırı" },
    { url: I.hagiaSophia, alt: "İstanbul'da tarihi yarımada" },
    { url: I.gobeklitepe, alt: "Göbeklitepe" },
    { url: I.ayder, alt: "Ayder Yaylası" },
    { url: I.oludeniz, alt: "Ölüdeniz" },
  ],
  blogCategories: LEGACY_CATEGORIES,
  tours: KARMA_TOURS,
  posts: KARMA_POSTS,
  reviewPool: [],
};
