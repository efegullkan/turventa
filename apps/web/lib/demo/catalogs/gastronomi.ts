import { DEMO_IMAGES as I } from "../images.generated";
import { LIB as L } from "../images.library.generated";
import { tour, type DemoCatalog } from "../types";

const GAZIANTEP = tour({
  slug: "gaziantep-ve-sanliurfa-lezzet-rotasi",
  name: "Gaziantep & Şanlıurfa Lezzet Rotası",
  short: "Beyran'dan baklavaya, Zeugma Mozaikleri'nden Balıklıgöl'e: UNESCO Gastronomi Şehri Gaziantep ve Şanlıurfa'da dört günlük lezzet yolculuğu.",
  desc:
    "Gaziantep, UNESCO'nun Yaratıcı Şehirler Ağı'nda Gastronomi Şehri olarak kayıtlıdır. Sabah beyran çorbasıyla başlıyor, öğleden sonra Zeugma Mozaik Müzesi'ni geziyor, akşam yöresel kebaplar ve baklava atölyesinde usta eliyle fıstıklı baklava açıyoruz.\n\nŞanlıurfa'da Balıklıgöl, Göbeklitepe ve Gümrük Hanı'nda çiğ köfte, ciğer ve kıymalı lahmacun tadımları bizi bekliyor. Yemek turu dolu dolu ama yürüyüşlerle dengelenmiş.",
  loc: "Gaziantep / Şanlıurfa",
  cat: "Yerel Lezzetler",
  price: 9650,
  days: 4,
  nights: 3,
  cap: 22,
  cover: L.gaziantep,
  gallery: [L.kebab, I.balikligol, I.gobeklitepe],
  inc: [
    "3 gece butik otel/konak konaklaması (kahvaltı dahil)",
    "Konforlu turizm aracı",
    "Yemek rehberi ve kültür rehberi",
    "Zeugma Mozaik Müzesi, Göbeklitepe girişleri",
    "Baklava atölyesi ve tadım menüleri (programdaki tüm tadımlar)",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Programda belirtilmeyen yemekler", "Kişisel harcamalar", "Havalimanı transferi (talep üzerine)", "Bahşişler"],
  plan: [
    ["1", "Gaziantep Çarşısı", "Beyran kahvaltısı, Bakırcılar Çarşısı, Zeugma Mozaik Müzesi ve akşam kebap yemeği."],
    ["2", "Baklava & Kahve", "Baklava atölyesi, menengiç kahvesi, Gaziantep Kalesi ve Emine Göğüş Mutfak Müzesi."],
    ["3", "Şanlıurfa", "Göbeklitepe sabah ziyareti, öğleden sonra Balıklıgöl, Gümrük Hanı ve çiğ köfte tadımı."],
    ["4", "Dönüş", "Kahvaltı sonrası Urfa çarşısı ve havalimanı transferi."],
  ],
  info: "Acı ve baharat seviyesi bölge mutfağına özgüdür; hassas misafirlerimiz için önceden not alınır. Gluten ve vejetaryen seçenekleri için lütfen önceden bildirin.",
  dep: [10, 24, [38, 5], 59, 80],
  child: 0.2,
});

const ISTANBUL = tour({
  slug: "istanbul-gastronomi-ve-bogaz-lezzet-turu",
  name: "İstanbul Gastronomi: Sokak Lezzetleri & Boğaz",
  short: "Mısır Çarşısı'nda baharat, Karaköy'de balık ekmek, Kadıköy'de meyhane: üç günde İstanbul'un yeme-içme haritası.",
  desc:
    "İstanbul'un lezzet geçmişi, Osmanlı saray mutfağından sokak yemeğine kadar uzanır. Üç gün boyunca yemek tarihçisi bir rehberle Mısır Çarşısı, Karaköy ve Kadıköy'ü adım adım geziyor, her durakta yerel ustaların elinden tadıyoruz.\n\nBoğaz'da vapur turu ve akşam yemeği deneyimi, Türk kahvesi atölyesi ve baharat harmanlama dersi programın özel anlarıdır.",
  loc: "İstanbul",
  cat: "Şehir Lezzetleri",
  price: 7450,
  days: 3,
  nights: 2,
  cap: 16,
  cover: L.spiceBazaar,
  gallery: [L.balikEkmek, L.turkishBreakfast, I.bosphorus, I.hagiaSophia],
  inc: [
    "2 gece merkezi otel (kahvaltı dahil)",
    "Yemek tarihçisi rehber",
    "Mısır Çarşısı, Karaköy ve Kadıköy yemek turları",
    "Türk kahvesi atölyesi ve baharat dersi",
    "Boğaz vapur turu ve meyhane akşam yemeği",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Programda belirtilmeyen yemek ve içecekler", "Alkollü içecekler", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "Tarihi Yarımada", "Sultanahmet kahvaltısı, Mısır Çarşısı baharat turu, Eminönü'nde balık ekmek."],
    ["2", "Karaköy & Galata", "Türk kahvesi atölyesi, Karaköy'de lokanta kültürü ve akşam Boğaz vapur turu."],
    ["3", "Kadıköy", "Vapurla Anadolu yakasına, Kadıköy çarşısı, tatlıcı ve meyhane yemeği."],
  ],
  info: "Programdaki tadımlar öğün yerine geçecek kadar doyurucudur; kendi tempoda yiyebilmeniz için porsiyonlar paylaşımlı sunulur.",
  dep: [7, 14, [21, 4], 35, 49],
  child: 0.25,
});

const EGE = tour({
  slug: "ege-zeytinyagi-ve-sarap-alacati-bozcaada-turu",
  name: "Ege Zeytinyağı & Şarap: Alaçatı – Bozcaada",
  short: "Zeytinlikler, bağ evleri ve taş sokaklar: Alaçatı ve Bozcaada'da dört günlük Ege yemek ve şarap rotası.",
  desc:
    "Ege'nin otlu mutfağı ve zeytinyağı kültürü bu turun odağı. Alaçatı'da zeytinyağı fabrikası ziyareti, ot toplama ve pişirme atölyesi; yel değirmenleri önünde gün batımı.\n\nBozcaada'da bağ gezisi, üzüm bahçelerinde şarap tadımı, ada peyniri ve taze deniz ürünleri bizi bekliyor. Küçük grup, doğal ve mevsimsel menüler.",
  loc: "İzmir / Çanakkale",
  cat: "Şarap & Zeytinyağı",
  price: 11200,
  days: 4,
  nights: 3,
  cap: 18,
  cover: L.alacati,
  gallery: [L.bozcaada, L.ayvalik, L.tuscany],
  inc: [
    "3 gece butik otel (kahvaltı dahil)",
    "Konforlu araç ve feribot",
    "Zeytinyağı fabrikası turu ve ot yemekleri atölyesi",
    "Bozcaada bağ ziyareti ve şarap tadımı",
    "Yemek rehberi",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Programdaki tadımlar dışındaki yemek ve içecekler", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "Alaçatı", "Çarşı yürüyüşü, yel değirmenleri ve akşam yemeği."],
    ["2", "Zeytinyağı & Otlar", "Zeytinyağı fabrikası, ot toplama ve pişirme atölyesi."],
    ["3", "Bozcaada", "Feribotla adaya, bağ gezisi ve şarap tadımı."],
    ["4", "Dönüş", "Kale ve çarşı, öğle yemeği ve dönüş."],
  ],
  info: "Şarap tadımları 18 yaş ve üzeri içindir. Sürücülü transfer olduğu için tüm misafirler tadımlara güvenle katılabilir.",
  dep: [12, 26, [40, 4], 61, 82],
  child: 0.2,
});

const TOSKANA = tour({
  slug: "toskana-gastronomi-ve-sarap-turu",
  name: "Toskana Gastronomi & Şarap Turu",
  short: "Floransa, Siena ve San Gimignano bağ evleri, truffle avı ve Chianti şarap tadımı: altı günlük İtalyan lezzet rotası.",
  desc:
    "Toskana, İtalyan yemek kültürünün kalbidir. Floransa'da Mercato Centrale ve bistecca alla fiorentina, Chianti bölgesinde bağ evinde konaklama ve şarap yapımı atölyesi, San Gimignano'da tarihi kuleler ve gelato.\n\nBir gün truffle (yer mantarı) avına çıkıyor, akşamı bağ evinin mutfağında ev yapımı makarna ile tamamlıyoruz. Pisa'da kısa bir durak da programda.",
  loc: "Toskana, İtalya",
  cat: "Avrupa Lezzetleri",
  price: 54900,
  days: 6,
  nights: 5,
  cap: 16,
  cover: L.tuscany,
  gallery: [L.florenceDuomo, L.pisa, L.venice],
  inc: [
    "İstanbul çıkışlı gidiş-dönüş uçak bileti",
    "Floransa'da 2, Chianti bağ evinde 3 gece konaklama (kahvaltı dahil)",
    "Yemek rehberi ve tüm yerel ulaşım",
    "Şarap tadımları, truffle avı ve makarna atölyesi",
    "Seyahat sağlık sigortası",
  ],
  exc: ["Schengen vizesi ve harçları", "Programdaki dışındaki yemekler", "Şehir vergisi", "Bahşişler"],
  plan: [
    ["1", "İstanbul — Floransa", "Uçuş ve Mercato Centrale akşam yemeği."],
    ["2", "Floransa", "Duomo, Ponte Vecchio, bistecca yemeği."],
    ["3", "Chianti Bağları", "Bağ evine geçiş, şarap tadımı ve makarna atölyesi."],
    ["4", "Truffle Avı", "Sabah ormanda truffle avı, öğle yemeği, Siena ziyareti."],
    ["5", "San Gimignano & Pisa", "Tarihi kuleler, gelato ve Pisa Kulesi."],
    ["6", "Dönüş", "Havalimanı transferi ve İstanbul'a uçuş."],
  ],
  info: "Truffle avı mevsimine göre değişir; yaz aylarında yerine yaz trüfü avı sunulur. Bağ evlerinde merdivenler çok olabilir.",
  dep: [38, 62, [88, 5], 118],
  child: 0.1,
});

const KAKHETI = tour({
  slug: "gurcistan-kakheti-sarap-ve-lezzet-turu",
  name: "Gürcistan Kakheti Şarap & Lezzet Turu",
  short: "8.000 yıllık kvevri şarap geleneği, Sighnaghi'nin sevgili şehri ve Tiflis'te hinkali atölyesi: dört günlük Kafkas lezzet rotası.",
  desc:
    "Gürcistan, dünyanın en eski şarap üreticilerinden biri. Kakheti bölgesinde toprağa gömülü kvevri küplerde şarap yapımını yerinde görüyor, aile bağlarında doğrudan üreticiden tadım yapıyoruz.\n\nSighnaghi'nin duvarlarla çevrili tepe kasabasında Alazani Vadisi manzarası, Tiflis'te hinkali ve hacapuri atölyesi ve Churchkhela yapımını öğreniyoruz.",
  loc: "Kakheti / Tiflis, Gürcistan",
  cat: "Avrupa Lezzetleri",
  price: 22900,
  days: 4,
  nights: 3,
  cap: 18,
  cover: L.kakheti,
  gallery: [L.tbilisi, L.gergeti, L.batumi],
  inc: [
    "İstanbul çıkışlı gidiş-dönüş uçak bileti",
    "Tiflis'te 2, Kakheti'de 1 gece butik otel",
    "Özel araç ve Türkçe konuşan rehber",
    "Şarap mahzeni ziyareti ve tadım",
    "Hinkali, hacapuri ve churchkhela atölyeleri",
    "Seyahat sağlık sigortası",
  ],
  exc: ["Programdaki dışındaki yemekler", "Alkollü içecekler (tadımlar dışında)", "Bahşişler"],
  plan: [
    ["1", "İstanbul — Tiflis", "Uçuş ve Eski Şehir akşam yürüyüşü."],
    ["2", "Kakheti", "Alazani Vadisi, kvevri mahzeni ve aile bağında öğle yemeği; Sighnaghi'de konaklama."],
    ["3", "Sighnaghi & Tiflis", "Surlar ve Bodbe Manastırı, Tiflis'e dönüş ve hinkali atölyesi."],
    ["4", "Dönüş", "Serbest sabah ve İstanbul'a uçuş."],
  ],
  info: "Şarap tadımları sırasında sürücü sizi taşır. Gürcistan'a giriş şartlarını seyahat öncesi güncel olarak kontrol edin.",
  dep: [18, 38, [60, 4], 88],
  child: 0.2,
});

export const GASTRONOMI: DemoCatalog = {
  id: "gastronomi",
  blurb:
    "{name}, bir şehri ya da bir bölgeyi mutfağıyla tanımak isteyenler için yemek tarihçileri, usta aşçılar ve yerel üreticilerle hazırlanmış gastronomi turları düzenler.",
  hero: {
    heading: "Bir Şehri Lezzetiyle Tanıyın",
    subheading: "Gaziantep'ten Toskana'ya, Alaçatı'dan Kakheti'ye: yemek tarihçileri ve yerel ustalar eşliğinde lezzet ve şarap rotaları.",
  },
  about: {
    body:
      "{name} olarak bir tabağın hikâyesinin o toprağın hikâyesi olduğuna inanıyoruz. Her rotamız yemek tarihçileri, aşçılar ve yerel üreticilerle birlikte tasarlanır.\n\nGruplarımız küçüktür; her durakta üreticinin sofrasına oturur, ustasından tarifi dinleriz. Tadımlar programa dahildir; porsiyonlar paylaşımlıdır ki çok sayıda lezzeti denemek mümkün olsun.",
    image: L.turkishBreakfast,
  },
  promo: {
    heading: "Kurumsal Yemek & Şarap Etkinlikleri",
    description: "Takım etkinlikleri, ödül geceleri ve müşteri ağırlamaları için özel gastronomi programları tasarlıyoruz.",
    image: L.tuscany,
  },
  custom: {
    heading: "Özel Yemek Atölyeleri",
    body:
      "Doğum günü, kurumsal etkinlik veya arkadaş grubunuz için usta aşçılar eşliğinde yemek atölyeleri organize ediyoruz.\n\nBaklava açmaktan makarna yapımına, baharat harmanlamaya kadar tüm atölyeler özel mekânlarda gerçekleşir.",
    image: L.kebab,
  },
  gallery: [
    { url: L.gaziantep, alt: "Gaziantep baklavası" },
    { url: L.spiceBazaar, alt: "Mısır Çarşısı baharatları" },
    { url: L.balikEkmek, alt: "Eminönü balık ekmek" },
    { url: L.turkishBreakfast, alt: "Türk kahvaltısı" },
    { url: L.kebab, alt: "Kebap" },
    { url: L.tuscany, alt: "Toskana bağları" },
    { url: L.kakheti, alt: "Kakheti bağları" },
    { url: L.alacati, alt: "Alaçatı yel değirmeni" },
  ],
  destinationsHeading: "Lezzet Duraklarımız",
  stats: [
    { label: "Gastronomi Rotası", value: "22" },
    { label: "Yerel Üretici", value: "80+" },
    { label: "Yemek Atölyesi", value: "35" },
    { label: "Memnuniyet", value: "%98" },
  ],
  whyUs: [
    { title: "Yemek Tarihçisi Rehberler", description: "Tarifin ve mekânın hikâyesini anlatan yemek tarihçisi ve aşçılar." },
    { title: "Yerel Üreticilerle", description: "Tadımlar doğrudan üreticinin sofrasında, usta elinden." },
    { title: "Küçük Gruplar", description: "En fazla 22 kişilik gruplar; her durakta herkes tadıma katılır." },
    { title: "Paylaşımlı Porsiyonlar", description: "Çok sayıda lezzeti denemek için tadımlar paylaşımlı sunulur." },
    { title: "Özel Diyet Desteği", description: "Vejetaryen ve glutensiz seçenekler için önceden ayrıntılı planlama." },
    { title: "Sürücülü Transfer", description: "Şarap tadımlarına güvenle katılmanız için tüm ulaşım bize ait." },
  ],
  faq: [
    { question: "Vejetaryen veya glutensiz beslenebilir miyim?", answer: "Evet. Rezervasyonda diyetinizi belirtirseniz mekânlarla önceden iletişime geçip alternatif menüler hazırlatırız." },
    { question: "Tadımlar doyurucu mu?", answer: "Programdaki tadımlar öğün yerine geçecek kadar doyurucudur; porsiyonlar paylaşımlı verilir." },
  ],
  blogCategories: [
    { name: "Lezzet Rotaları", description: "Şehir ve bölge mutfakları" },
    { name: "Şarap & Zeytinyağı", description: "Bağ, mahzen ve zeytinlik hikâyeleri" },
    { name: "Mutfak Notları", description: "Tarifler ve ustalardan ipuçları" },
  ],
  tours: [GAZIANTEP, ISTANBUL, EGE, TOSKANA, KAKHETI],
  posts: [
    {
      slug: "gaziantep-baklava-nasil-anlasilir",
      title: "Gaziantep Baklavası: İyi Baklava Nasıl Anlaşılır?",
      excerpt: "Kat sayısı, fıstık rengi ve şerbet dengesi: ustaların ağzından kaliteli baklava rehberi.",
      cover: L.gaziantep,
      category: "Mutfak Notları",
      tags: ["Gaziantep", "Baklava"],
      minutes: 4,
      daysAgo: 7,
      body:
        "İyi bir baklavada tabaka sayısı yetmişi bulur; hamur o kadar incedir ki ışığa tutulduğunda görülür.\n\n## Üç ipucu\n\n1. **Fıstık rengi:** Antep fıstığının içi zümrüt yeşili olmalı; soluk ya da sarımsı olan eski fıstıktır.\n2. **Şerbet dengesi:** Baklava şerbeti içine işlemiş, ama kurumuş olmamalı; tabağın dibinde birikmemeli.\n3. **Kıtırlık:** Isırdığınızda tabakalar ayrı ayrı çıtlamalı.\n\nProgramımızdaki baklava atölyesinde bir ustanın elinden tabaka açmayı deneyecek, kendi baklavanızı fırına vereceksiniz.",
    },
    {
      slug: "istanbulda-sokak-lezzetleri-nereden-yenir",
      title: "İstanbul'da Sokak Lezzetleri Nereden Yenir?",
      excerpt: "Balık ekmek, simit, kokoreç ve midye dolma: İstanbul'un sokak yemeklerinde nelere dikkat etmeli?",
      cover: L.balikEkmek,
      category: "Lezzet Rotaları",
      tags: ["İstanbul"],
      minutes: 4,
      daysAgo: 16,
      body:
        "İstanbul'un sokak yemeği, şehrin tarihi kadar çeşitlidir.\n\n- **Balık ekmek:** Eminönü iskelesindeki tekneler artık sabit tezgâhlara taşındı ama lezzet aynı.\n- **Simit:** Sabah fırından çıkmışı çay ile.\n- **Kokoreç:** Karaköy ve Beşiktaş'ta gece yarısı klasiği.\n- **Midye dolma:** Taze olduğundan emin olun; kalabalık tezgâhları tercih edin.\n- **Kestane:** Kışın Galata'da kömür ateşinde.\n\nYemek rehberimiz size güvenilir ve sevilen durakları gösterir.",
    },
    {
      slug: "toskana-sarap-bolgeleri-rehberi",
      title: "Toskana Şarap Bölgeleri: Chianti, Montalcino, Montepulciano",
      excerpt: "Toskana'nın üç ünlü şarap bölgesinin karakteri ve ziyaret için en uygun dönem.",
      cover: L.tuscany,
      category: "Şarap & Zeytinyağı",
      tags: ["Toskana", "Şarap"],
      minutes: 4,
      daysAgo: 25,
      body:
        "- **Chianti:** Sangiovese üzümünün ana vatanı; hafif ve ekşiliği dengeli kırmızılar.\n- **Montalcino:** Brunello; yoğun, uzun yıllanan şaraplar.\n- **Montepulciano:** Vino Nobile; daha yumuşak ve meyveli.\n\n**En iyi dönem:** Eylül sonu–ekim bağ bozumu mevsimi; hem manzara hem tadım için ideal.",
    },
    {
      slug: "alacati-ot-mutfagi",
      title: "Alaçatı Ot Mutfağı: Hangi Otlar, Nasıl Pişer?",
      excerpt: "Radika, şevketibostan, deniz börülcesi… Ege otlarının pişirme ve sofra hikâyesi.",
      cover: L.alacati,
      category: "Mutfak Notları",
      tags: ["Ege", "Zeytinyağı"],
      minutes: 3,
      daysAgo: 34,
      body:
        "Ege otları, yöre mutfağının can damarıdır. Mevsiminde toplanan otlar zeytinyağıyla haşlanır, limon ve sarımsakla servis edilir.\n\n- **Radika:** Hafif acı, kırmızı mercimekle iyi gider.\n- **Şevketibostan (dikenli enginar):** Zeytinyağlı tencerede.\n- **Deniz börülcesi:** Tuzlu ve çıtır, salata olarak.\n- **Hardal otu:** Yumurtayla birlikte.\n\nAtölyemizde otları kendi ellerimizle toplayıp pişiriyoruz.",
    },
  ],
  reviewPool: [
    { author: "Fatma H.", rating: 5, title: "Hem karnımız hem kalbimiz doydu", comment: "Rehberimiz hem yemek tarihçisi hem harika bir anlatıcıydı. Her durakta bir hikâye vardı. Baklava atölyesi turun en eğlenceli kısmıydı.", verified: true, daysAgo: 13, reply: "Güzel yorumunuz için teşekkürler, lezzet turlarında tekrar görüşmek dileğiyle!" },
    { author: "Kemal A.", rating: 5, comment: "Yerel üreticilerin sofrasında oturmak, doğrudan ustanın elinden yemek yemek çok değerliydi. Porsiyonlar paylaşımlı olduğu için hepsini denedik.", verified: true, daysAgo: 30 },
    { author: "Sibel U.", rating: 4, title: "Çok iyi organize", comment: "Vejetaryen olduğumu önceden bildirmiştim; her durakta bana özel alternatifler hazırlanmıştı. Çok memnun kaldım.", verified: true, daysAgo: 47 },
    { author: "Okan E.", rating: 5, comment: "Şarap tadımlarında sürücü olduğu için tamamen rahat edebildim. Bağ sahibiyle sohbet çok keyifliydi.", verified: true, daysAgo: 66 },
    { author: "Derya S.", rating: 4, comment: "Program biraz yoğun ama yemekler öyle lezzetliydi ki şikâyet etmedik. Küçük grup olması büyük avantaj.", verified: false, daysAgo: 86 },
    { author: "Barış N.", rating: 5, title: "Arkadaş grubumuz için ideal", comment: "Doğum günü için katıldık; atölyeler eğlenceliydi, ev sahibi her detayı önceden düşünmüştü.", verified: true, daysAgo: 108 },
  ],
};
