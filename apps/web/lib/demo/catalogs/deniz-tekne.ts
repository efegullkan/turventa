import { DEMO_IMAGES as I } from "../images.generated";
import { LIB as L } from "../images.library.generated";
import { tour, type DemoCatalog, type PostSeed, type TourSeed } from "../types";
import { KARMA_POSTS, KARMA_TOURS } from "./karma";

function legacy(slug: string): TourSeed {
  const found = KARMA_TOURS.find((item) => item.slug === slug);
  if (!found) throw new Error(`Unknown legacy tour ${slug}`);
  return found;
}

function legacyPost(slug: string, category: string, tags: string[]): PostSeed {
  const found = KARMA_POSTS.find((item) => item.slug === slug);
  if (!found) throw new Error(`Unknown legacy post ${slug}`);
  return { ...found, category, tags };
}

const FETHIYE = tour({
  slug: "fethiye-gocek-12-adalar-mavi-tur",
  name: "Fethiye – Göcek 12 Adalar Mavi Tur",
  short: "Göcek Körfezi'nin 12 adası, Gemiler Adası, Kleopatra Hamamı ve Ölüdeniz manzarası: yedi gün altı gece tam pansiyon gulet.",
  desc:
    "Göcek'in koruma altındaki körfezi, Türkiye'nin en sakin ve en berrak sularından birine sahip. Guletimiz her sabah yeni bir koyda uyanır, gün boyu yüzme ve snorkel molalarıyla ilerler.\n\nGemiler Adası'ndaki Aziz Nikolaos kalıntıları, Kleopatra Hamamı ve Ölüdeniz Lagünü rotanın en ünlü duraklarıdır. Akşamları güvertede yöresel mutfağın en iyi örneklerini kaptanımızla birlikte tadıyoruz.",
  loc: "Muğla / Fethiye",
  cat: "Mavi Tur",
  price: 18900,
  days: 7,
  nights: 6,
  cap: 12,
  cover: I.fethiyeBay,
  gallery: [L.gemiler, I.oludeniz, L.butterflyValley, L.gokova],
  inc: [
    "Gulette 6 gece tam pansiyon konaklama",
    "Kaptan, aşçı ve mürettebat",
    "Yakıt, liman ve koy ücretleri",
    "Canoe, SUP ve snorkel ekipmanı kullanımı",
    "Klimalı kabin, duş ve tuvalet",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Alkollü içecekler", "Dalaman Havalimanı transferi", "Tekne bahşişi", "Opsiyonel dalış"],
  plan: [
    ["1", "Fethiye'den Hareket", "Öğleden sonra gulete yerleşme, ilk koyda yüzme ve akşam yemeği."],
    ["2", "Gemiler Adası", "Aziz Nikolaos kalıntıları yürüyüşü ve adada snorkel."],
    ["3", "Kleopatra Hamamı", "Kaya havuzlarında yüzme, Tersane Koyu'nda öğle yemeği."],
    ["4", "Göcek Koyları", "Zeytinli Ada, Kapı Cove ve serbest yüzme günü."],
    ["5", "Ölüdeniz Lagünü", "Kuzey koyları ve Ölüdeniz manzarası; akşam Fethiye'ye geçiş."],
    ["6", "Kelebekler Vadisi", "Vadiye kısa yürüyüş ve şelale; akşam veda yemeği."],
    ["7", "İniş", "Kahvaltı sonrası Fethiye limanında iniş."],
  ],
  info: "Deniz tutması olanlar için önceden ilaç alınması önerilir. Kabin tipleri çift kişilik olup tek kişilik kabin için ek ücret uygulanır.",
  dep: [11, 25, [39, 3], 60, 88],
  child: 0.25,
});

const DATCA = tour({
  slug: "datca-knidos-ve-bozburun-gulet-turu",
  name: "Datça, Knidos & Bozburun Gulet Turu",
  short: "Datça Yarımadası'nın bakir koyları, antik Knidos kenti ve Bozburun'un sakin limanı: beş gün dört gece lüks gulet.",
  desc:
    "Ege ve Akdeniz'in buluştuğu Datça Yarımadası, Türkiye'nin en sakin ve en korunmuş kıyılarından biri. Guletimizle Knidos'un antik limanında demirliyor, Aphrodite Tapınağı kalıntılarına yürüyüş yapıyoruz.\n\nBozburun'da yerel denizcilik kültürünü, taş evleri ve sünger avcılığı geleneğini yakından görüyoruz. Küçük grup, geniş güverte ve usta aşçımızın hazırladığı deniz ürünleri programın vazgeçilmezleri.",
  loc: "Muğla / Datça",
  cat: "Mavi Tur",
  price: 15400,
  days: 5,
  nights: 4,
  cap: 12,
  cover: L.datca,
  gallery: [L.gokova, L.marmaris, L.bozcaada],
  inc: [
    "Gulette 4 gece tam pansiyon konaklama",
    "Kaptan ve mürettebat",
    "Yakıt ve liman ücretleri",
    "Knidos antik kenti girişi",
    "SUP, canoe ve snorkel ekipmanı",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Alkollü içecekler", "Havalimanı transferi", "Bahşişler", "Opsiyonel dalış"],
  plan: [
    ["1", "Marmaris'ten Hareket", "Gulete yerleşme ve Orhaniye Koyu'nda akşam."],
    ["2", "Bozburun", "Sünger avcılığı müzesi, taş evler ve limanda balık yemeği."],
    ["3", "Knidos", "Antik kent gezisi, Aphrodite Tapınağı ve gün batımı."],
    ["4", "Datça Koyları", "Palamutbükü ve Hayıtbükü'nde yüzme; akşam Datça merkez."],
    ["5", "İniş", "Kahvaltı ve Marmaris'e dönüş."],
  ],
  info: "Knidos kalıntılarında düz yürüyüş ayakkabısı ve şapka gerekir. Dalaman ve Bodrum havalimanları kullanılabilir.",
  dep: [13, 29, 47, [68, 4], 93],
  child: 0.25,
});

const AYVALIK = tour({
  slug: "ayvalik-cunda-ve-bozcaada-ada-turu",
  name: "Ayvalık, Cunda & Bozcaada Ada Turu",
  short: "Zeytinlikleri, Rum evleri ve gün batımıyla Ayvalık–Cunda ve Bozcaada'nın bağları ile kalesi: dört günlük Kuzey Ege rotası.",
  desc:
    "Kuzey Ege'nin iki ünlü ada kasabasını tek rotada geziyoruz. Ayvalık'ta Rum Ortodoks mimarisinin izlerini, Cunda'da tarihi taş sokakları ve deniz kenarı mezeleri; Bozcaada'da bağlar, kale ve renkli şarap tadımı bizi bekliyor.\n\nİki geceyi Ayvalık'ta, bir geceyi Bozcaada'da otelde geçiriyoruz. Gün batımında Cunda'nın Şeytan Sofrası seyir terası ve ada tadımları tur boyunca en çok anılan anlar.",
  loc: "Balıkesir / Çanakkale",
  cat: "Ada & Koy",
  price: 9750,
  days: 4,
  nights: 3,
  cap: 24,
  cover: L.ayvalik,
  gallery: [L.bozcaada, L.alacati, I.kaputas],
  inc: [
    "3 gece kahvaltı dahil otel/butik pansiyon konaklaması",
    "Konforlu turizm aracı ve transferler",
    "Feribot biletleri",
    "Rehber",
    "Bozcaada şarap tadımı",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Öğle ve akşam yemekleri", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "Ayvalık", "Varış, Rum evleri ve Saatli Camii çevresi, akşam Cunda'da mezeler."],
    ["2", "Cunda", "Taksiarhis Kilisesi, Şeytan Sofrası ve zeytinyağı atölyesi."],
    ["3", "Bozcaada", "Feribotla ada, kale, bağ tadımı ve Polente Feneri'nde gün batımı."],
    ["4", "Dönüş", "Bozcaada çarşısında alışveriş ve dönüş."],
  ],
  info: "Feribot saatleri mevsime göre değişir; geç saatte dönüş planlayan misafirlere alternatif öneririz.",
  dep: [9, 23, [37, 5], 58, 79],
  child: 0.2,
});

const RODOS = tour({
  slug: "rodos-ve-simi-yunan-adalari-turu",
  name: "Rodos & Simi Yunan Adaları Turu",
  short: "Marmaris'ten feribotla Rodos'un Ortaçağ şehri ve renkli Simi limanı: pasaportla beş günlük Ege adaları gezisi.",
  desc:
    "Rodos'un surlarla çevrili Ortaçağ Şövalyeler Şehri, UNESCO listesinde ve tüm dokusu hâlâ yaşıyor. Büyük Üstat Sarayı, Şövalyeler Caddesi ve Lindos Akropolü rotanın başlıca durakları.\n\nBir gün de Simi Adası'nın pastel renkli evlerine tekneyle gidiyoruz. Güneş batarken limanda taze balık, serbest zamanlarda ise adalarda alışveriş ve kafe keyfi.",
  loc: "Rodos, Yunanistan",
  cat: "Ada & Koy",
  price: 17900,
  days: 5,
  nights: 4,
  cap: 24,
  cover: L.rhodes,
  gallery: [L.kekova, L.marmaris, L.mykonos],
  inc: [
    "Marmaris–Rodos gidiş-dönüş feribot",
    "Rodos'ta 4 gece 4 yıldızlı otel (kahvaltı dahil)",
    "Türkçe konuşan rehber",
    "Lindos ve Simi turları",
    "Seyahat sağlık sigortası",
  ],
  exc: ["Yunan vizesi ve harçları", "Yemekler", "Müze girişleri", "Bahşişler"],
  plan: [
    ["1", "Marmaris — Rodos", "Feribot yolculuğu ve Eski Şehir'de yerleşme."],
    ["2", "Şövalyeler Şehri", "Büyük Üstat Sarayı, Şövalyeler Caddesi ve surlar."],
    ["3", "Lindos", "Akropolis ve Aziz Pavlus Koyu'nda yüzme."],
    ["4", "Simi Adası", "Tekneyle günübirlik gezi, Gialos Limanı ve alışveriş."],
    ["5", "Dönüş", "Marmaris'e feribot."],
  ],
  info: "Yunan adaları için kapıda vize/e-vize koşulları değişebilir; rezervasyon sonrası güncel durumu size bildiririz.",
  dep: [17, 38, [59, 5], 87],
  child: 0.2,
});

export const DENIZ_TEKNE: DemoCatalog = {
  id: "deniz-tekne",
  blurb:
    "{name}, Ege ve Akdeniz'in en güzel koylarını özel gulet, ada kasabası ve feribot rotalarıyla; tam pansiyon ve sorunsuz organizasyonla keşfetmeniz için çalışır.",
  hero: {
    heading: "Mavi ile Yeşilin Buluştuğu Yerde Demir Atın",
    subheading: "Gulet turları, ada kasabaları ve saklı koylar: Ege ve Akdeniz'in en güzel kıyıları sizi bekliyor.",
  },
  about: {
    body:
      "{name} olarak yıllardır aynı koylara farklı misafirleri götürüyoruz ve her sezon hâlâ yeni bir şey keşfediyoruz. Guletlerimizi tek tek denetliyor, kaptanlarımızla uzun süreli çalışıyoruz.\n\nHer turumuzda tam pansiyon, güvenlik ekipmanı ve yüzme-snorkel keyfi standarttır. Grup büyüklüğünü 12 kişiyle sınırlıyoruz.",
    image: I.fethiyeBay,
  },
  promo: {
    heading: "Tüm Gulet Kiralama ve Özel Grup Turları",
    description: "Arkadaş grubunuz, ailenizle veya ekibinizle tüm guleti kiralayın; rota, menü ve tarihi birlikte belirleyelim.",
    image: I.gulets,
  },
  custom: {
    heading: "Özel Gulet Kiralama",
    body:
      "Doğum günü, evlilik teklifi, şirket kutlaması veya aile buluşması için tüm guleti özel olarak kiralayabilirsiniz.\n\nKaptan, aşçı, menü ve ekipman dahil; rotayı hava durumu ve isteğinize göre belirliyoruz.",
    image: L.gokova,
  },
  gallery: [
    { url: I.fethiyeBay, alt: "Fethiye Körfezi" },
    { url: I.oludeniz, alt: "Ölüdeniz Lagünü" },
    { url: L.kekova, alt: "Kekova batık şehir" },
    { url: L.datca, alt: "Knidos Antik Limanı" },
    { url: L.bozcaada, alt: "Bozcaada Kalesi" },
    { url: L.gemiler, alt: "Gemiler Adası" },
    { url: L.rhodes, alt: "Rodos Ortaçağ Şehri" },
    { url: I.gulets, alt: "Guletler" },
  ],
  destinationsHeading: "Demirleyeceğimiz Koylar ve Adalar",
  stats: [
    { label: "Gulet Filosu", value: "14" },
    { label: "Tecrübeli Kaptan", value: "20+" },
    { label: "Mavi Tur Rotası", value: "25+" },
    { label: "Misafir Memnuniyeti", value: "%99" },
  ],
  whyUs: [
    { title: "Tam Pansiyon", description: "Kahvaltı, öğle ve akşam yemekleri kaptan ve aşçımız tarafından hazırlanır." },
    { title: "12 Kişilik Gruplar", description: "Küçük grup, geniş güverte ve her misafire yer." },
    { title: "Klimalı Kabin", description: "Duş ve tuvaletli klimalı kabinlerde konforlu konaklama." },
    { title: "Su Sporları Ekipmanı", description: "Canoe, SUP ve snorkel ekipmanı pakete dahildir." },
    { title: "Güvenli Seyir", description: "Düzenli denetimden geçen, tam donanımlı guletler ve deneyimli kaptanlar." },
    { title: "Rota Esnekliği", description: "Hava durumuna göre koylar değiştirilir; amaç her gün en sakin koyda yüzmek." },
  ],
  faq: [
    { question: "Gulette deniz tutması yaşar mıyım?", answer: "Seyir çoğu zaman koylar arası kısa mesafelerdir; deniz sakindir. Hassas misafirlerimiz için önceden önlem tavsiyesi veririz." },
    { question: "Kabinler nasıl?", answer: "Çift kişilik klimalı kabinler, özel duş ve tuvalet. Tek kişilik kullanım için ek ücret uygulanır." },
  ],
  blogCategories: [
    { name: "Rota Önerileri", description: "Gulet ve ada rotaları" },
    { name: "Gulet Rehberi", description: "Mavi tur için ipuçları ve ekipman" },
    { name: "Koy Notları", description: "En güzel koylar ve gün batımı noktaları" },
  ],
  tours: [legacy("bodrum-gulet-mavi-tur"), FETHIYE, legacy("likya-yolu-ve-kas-tekne-turu"), DATCA, AYVALIK, RODOS],
  posts: [
    legacyPost("ege-ve-akdeniz-koylari-gulet-rotasi", "Rota Önerileri", ["Gulet", "Bodrum"]),
    {
      slug: "gulet-turuna-ne-giyilir-ne-alinir",
      title: "Gulet Turuna Ne Giyilir, Neler Alınır? Valiz Listesi",
      excerpt: "Mayo, güneş kremi, kaymaz terlik ve daha fazlası: mavi tur için kapsamlı hazırlık listesi.",
      cover: I.gulets,
      category: "Gulet Rehberi",
      tags: ["Hazırlık"],
      minutes: 3,
      daysAgo: 7,
      body:
        "Gulet turunda valiz küçük, yük hafif olmalı. Önerilen liste:\n\n- 3–4 mayo veya bikini\n- Hafif keten pantolon ve tişörtler\n- **Kaymaz tabanlı** deniz terliği veya ayakkabı\n- Güneş kremi (SPF 50) ve aftersun\n- Güneş gözlüğü ve şapka\n- İnce bir hırka (akşamları meltem serin olur)\n- Hasta olmamak için deniz tutması ilacı\n- Su geçirmez telefon kılıfı\n\nSert valiz yerine yumuşak bir sırt çantası veya bez bavul tercih edin; kabinlerde depolama alanı sınırlıdır.",
    },
    {
      slug: "fethiye-gocek-hangi-koylar",
      title: "Fethiye–Göcek Rotasında Mutlaka Görülecek 7 Koy",
      excerpt: "Gemiler, Kleopatra, Tersane, Kapı Cove… Göcek Körfezi'nin en çok sevilen koylarını sıraladık.",
      cover: L.gemiler,
      category: "Koy Notları",
      tags: ["Fethiye", "Göcek"],
      minutes: 4,
      daysAgo: 16,
      body:
        "Göcek Körfezi'nde yüzlerce koy var; guletle gidecekseniz şunlar listenizde olsun:\n\n1. **Gemiler Adası:** Aziz Nikolaos kalıntıları ve berrak su.\n2. **Kleopatra Hamamı:** Kayalıklar arasında doğal havuzlar.\n3. **Tersane Koyu:** Antik tersane kalıntılarının içinde yüzme.\n4. **Kapı Cove:** Sakin ve korunaklı, akşam demirleme için ideal.\n5. **Zeytinli Ada:** Zeytin ağaçları altında piknik.\n6. **Ölüdeniz:** Lagün manzarası.\n7. **Kelebekler Vadisi:** Şelaleli vadi.\n\nProgramımız bu koyların çoğunu rahat bir temposu içinde dolaşır.",
    },
    {
      slug: "kabin-mi-guverte-mi-gulet-secimi",
      title: "Gulet Seçerken Nelere Bakmalı? 6 Kritik Soru",
      excerpt: "Kabin tipi, mürettebat, rota esnekliği ve güvenlik: doğru guleti seçmenin püf noktaları.",
      cover: L.marmaris,
      category: "Gulet Rehberi",
      tags: ["Gulet"],
      minutes: 4,
      daysAgo: 25,
      body:
        "Bir gulet turunun kalitesi tekneye ve ekibe bağlıdır. Rezervasyon öncesi şunları sorun:\n\n1. Kabin sayısı ve tipi (klimalı mı, özel banyolu mu?)\n2. Mürettebat sayısı ve aşçı deneyimi\n3. Rota esnekliği: hava durumuna göre koy değiştirilebiliyor mu?\n4. Su sporları ekipmanı dahil mi?\n5. Güvenlik ekipmanı ve ruhsat bilgileri\n6. Yakıt ve liman ücretleri pakete dahil mi?\n\nTüm bu soruların cevabı turlarımızda programın başında şeffaf biçimde yazılıdır.",
    },
    {
      slug: "bozcaada-ve-ayvalik-bir-hafta-sonu-plani",
      title: "Bozcaada ve Ayvalık İçin Bir Hafta Sonu Planı",
      excerpt: "İki geceyle Cunda'nın mezeleri, Bozcaada'nın bağları ve gün batımı noktaları nasıl sığdırılır?",
      cover: L.bozcaada,
      category: "Rota Önerileri",
      tags: ["Bozcaada", "Ayvalık"],
      minutes: 3,
      daysAgo: 36,
      body:
        "**Cuma akşamı:** Ayvalık'ta konaklama, Cunda'da akşam yemeği.\n\n**Cumartesi:** Sabah Cunda'da Taksiarhis Kilisesi, öğleden sonra feribotla Bozcaada. Bağ tadımı ve kalede gün batımı.\n\n**Pazar:** Bozcaada çarşısında reçel ve şarap alışverişi, öğleden sonra dönüş.\n\nİki gün için küçük bir bagaj yeterli; ada sokakları taş döşeli olduğundan rahat ayakkabı seçin.",
    },
  ],
  reviewPool: [
    { author: "Deniz L.", rating: 5, title: "Gulet turu rüya gibi", comment: "Tam pansiyon yemekler çok lezzetliydi, mürettebat sıcakkanlıydı. Her akşam farklı bir koyda demirledik. Arkadaş grubumuzla çok eğlendik.", verified: true, daysAgo: 12, reply: "Güzel yorumunuz için çok teşekkür ederiz, bir sonraki turda görüşmek dileğiyle!" },
    { author: "Barış N.", rating: 4, comment: "Kamaralar küçük ama temiz. Üst güvertede geçen vakit her şeye değdi. Su sporları ekipmanı çok işimize yaradı.", verified: true, daysAgo: 27 },
    { author: "Nehir Ç.", rating: 5, title: "Kaş ve koylar muhteşem", comment: "Koylarda yüzmek, antik kalıntıları görmek ve akşamları güvertede yemek yemek harikaydı. Kaptanımız çok yardımseverdi.", verified: true, daysAgo: 44 },
    { author: "Emre G.", rating: 5, comment: "Aile boyu katıldık; çocuklar için can yeleği ve snorkel ekipmanı hazırdı. Rota çok sakin ve güvenliydi.", verified: false, daysAgo: 63 },
    { author: "Zeynep B.", rating: 4, comment: "Program güzeldi. Hava biraz rüzgârlıydı ama kaptan rotayı hemen değiştirdi, hiçbir aksaklık yaşamadık.", verified: true, daysAgo: 82 },
    { author: "Okan E.", rating: 5, title: "Doğum günü için seçtik", comment: "Arkadaşlarımla doğum günü için tüm guleti kiraladık; mürettebat ekstra özen gösterdi, pasta sürprizi bile yaptılar.", verified: true, daysAgo: 104 },
  ],
};
