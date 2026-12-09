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

const SUMELA = tour({
  slug: "sumela-trabzon-ve-rize-kultur-rotasi",
  name: "Sümela, Trabzon & Rize Kültür Rotası",
  short: "Uçurum kenarındaki Sümela Manastırı, Trabzon'un tarihi çarşısı, Rize'nin çay bahçeleri ve Ayder'de kaplıca: dört günlük Doğu Karadeniz klasiği.",
  desc:
    "Karadeniz'in kültür ve doğasını dört günde bir araya getiren bu rotada, 1.200 metre yükseklikteki Sümela Manastırı'nı yürüyerek ziyaret ediyor, Trabzon'da Ayasofya Müzesi ve Atatürk Köşkü'nü geziyoruz.\n\nRize'de çay bahçelerinde kahvaltı, Çamlıhemşin'de tarihi taş köprüler ve Ayder Yaylası'nda kaplıca keyfi bizi bekliyor. Yemeklerde kuymak, hamsi ve mıhlama gibi yöresel lezzetler denenir.",
  loc: "Trabzon / Rize",
  cat: "Kültür & Doğa",
  price: 8450,
  days: 4,
  cap: 28,
  cover: I.sumela,
  gallery: [I.uzungol, I.ayder, I.kackar],
  inc: [
    "3 gece otel konaklaması (kahvaltı dahil)",
    "Konforlu turizm aracı ve tüm transferler",
    "Rehberlik hizmeti",
    "Sümela Manastırı, Ayasofya ve Atatürk Köşkü girişleri",
    "2 yöresel akşam yemeği, 1 çay bahçesi kahvaltısı",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Diğer öğün yemekleri", "Kişisel harcamalar", "Havalimanı transferi (talep üzerine)", "Bahşişler"],
  plan: [
    ["1", "Trabzon", "Havalimanı karşılama, Ayasofya Müzesi, Atatürk Köşkü ve Boztepe'de çay molası."],
    ["2", "Sümela Manastırı", "Altındere Vadisi'nde yürüyüş ve Sümela ziyareti; öğleden sonra Uzungöl'de serbest zaman."],
    ["3", "Rize & Çamlıhemşin", "Çay bahçeleri, Zil Kale ve Fırtına Vadisi taş köprüleri; akşam Ayder'de konaklama."],
    ["4", "Ayder", "Kaplıca, yayla kahvaltısı ve dönüş."],
  ],
  info: "Sümela yürüyüşünde merdivenler dik olabilir; hava yağışlı ise manastır girişi kısıtlanabilir. Yağmurluk almanızı öneririz.",
  dep: [9, 23, [37, 5], 58, 79],
});

const TIFLIS = tour({
  slug: "gurcistan-tiflis-ve-kazbegi-turu",
  name: "Gürcistan: Tiflis & Kazbegi",
  short: "Tiflis'in eski şehir sokakları, Mtskheta'nın kadim kiliseleri ve Kazbegi'de dağların içinde Gergeti Kilisesi: altı günlük Kafkasya rotası.",
  desc:
    "Gürcistan, kısa bir uçuşla ulaşılan en egzotik Kafkasya rotalarından biri. Tiflis'te kükürtlü hamamlar, balkonlu evler ve Narikala Kalesi; Mtskheta'da UNESCO listesindeki Svetitskhoveli Katedrali bizi bekler.\n\nGürcü Askeri Yolu üzerinden Kazbegi'ye çıkıyor, Gergeti Kilisesi'ne yürüyor ve Kazbek Dağı'nın karlı zirvesini izliyoruz. Gürcü mutfağından hinkali ve hacapuri tadı turun ayrılmaz parçası.",
  loc: "Gürcistan",
  cat: "Kafkasya",
  price: 23900,
  days: 6,
  nights: 5,
  cap: 22,
  cover: L.gergeti,
  gallery: [L.tbilisi, L.batumi, L.kakheti],
  inc: [
    "İstanbul çıkışlı gidiş-dönüş uçak bileti",
    "Tiflis'te 3, Kazbegi'de 2 gece butik otel (kahvaltı dahil)",
    "Türkçe konuşan rehber ve özel araç",
    "Mtskheta, Gori ve Gergeti gezileri",
    "2 yöresel akşam yemeği ve hinkali atölyesi",
    "Seyahat sağlık sigortası",
  ],
  exc: ["Diğer yemekler", "Kazbegi 4x4 transferi (isteğe bağlı)", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "İstanbul — Tiflis", "Uçuş ve Eski Şehir'de akşam yürüyüşü."],
    ["2", "Tiflis", "Narikala Kalesi, Abanotubani hamamları, Barış Köprüsü ve Rustaveli Caddesi."],
    ["3", "Mtskheta & Gori", "Svetitskhoveli Katedrali, Jvari Manastırı ve Stalin Müzesi."],
    ["4", "Gürcü Askeri Yolu", "Ananuri Kalesi, Gudauri manzara noktası ve Kazbegi'ye varış."],
    ["5", "Gergeti Kilisesi", "Dağ yürüyüşüyle Gergeti Trinity, Kazbek manzarası ve Stepantsminda."],
    ["6", "Dönüş", "Tiflis'e dönüş ve İstanbul'a uçuş."],
  ],
  info: "Gürcü Askeri Yolu kış aylarında kapanabilir; alternatif program uygulanır. Pasaportunuz en az 6 ay geçerli olmalı.",
  dep: [20, [41, 5], 64, 92],
  child: 0.15,
});

const BATUM = tour({
  slug: "batum-ve-borjomi-karadeniz-tatili",
  name: "Batum & Borjomi Karadeniz Tatili",
  short: "Karadeniz'in Gürcistan kıyısında Batum bulvarı, botanik bahçesi ve Borjomi'nin şifalı sularında beş günlük rahat bir tatil.",
  desc:
    "Batum, modern gökdelenler ile tarihi sokakların yan yana durduğu bir sahil şehri. Bulvarda yürüyüş, Botanik Bahçesi, Rus Çarlığı döneminden kalma binalar ve geceleri ışıklandırılmış Alfabe Kulesi bizi bekler.\n\nÜçüncü gün Borjomi vadisinde şifalı suları, orman yürüyüşünü ve termal havuzları keşfediyoruz. Boş zamanlarda Gürcü şarabı tadımı ve plaj keyfi için serbest zaman bırakılmıştır.",
  loc: "Gürcistan",
  cat: "Kafkasya",
  price: 18900,
  days: 5,
  nights: 4,
  cap: 26,
  cover: L.batumi,
  gallery: [L.tbilisi, L.kakheti, L.gergeti],
  inc: [
    "İstanbul çıkışlı gidiş-dönüş uçak bileti",
    "Batum'da 3, Borjomi'de 1 gece 4 yıldızlı otel",
    "Türkçe konuşan rehber",
    "Botanik Bahçesi, Borjomi ve Rabati Kalesi gezileri",
    "Şarap tadımı ve 1 akşam yemeği",
    "Seyahat sağlık sigortası",
  ],
  exc: ["Diğer yemekler", "Opsiyonel tekne turu", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "İstanbul — Batum", "Uçuş ve bulvar yürüyüşü."],
    ["2", "Batum", "Botanik Bahçesi, Alfabe Kulesi, Avrupa Meydanı ve gece manzarası."],
    ["3", "Borjomi", "Kaplıcalar, Borjomi Milli Parkı yürüyüşü ve Rabati Kalesi."],
    ["4", "Sahil & Şarap", "Serbest plaj günü ve şarap tadımı."],
    ["5", "Dönüş", "Serbest sabah ve İstanbul'a uçuş."],
  ],
  info: "Yaz aylarında Batum çok kalabalıktır; erken rezervasyon önerilir. Gürcistan'da kredi kartı yaygın, küçük pazar alışverişi için nakit gerekir.",
  dep: [14, 31, [52, 4], 76, 100],
  child: 0.15,
});

const BAKU = tour({
  slug: "azerbaycan-baku-ve-seki-turu",
  name: "Azerbaycan: Bakü & Şeki Turu",
  short: "Alev Kuleleri'nin Bakü'sü, İçerişehir surları ve Şeki'nin Han Sarayı: altı günlük Azerbaycan kültür rotası.",
  desc:
    "Hazar kıyısındaki modern Bakü'yü, İçerişehir'in UNESCO korumalı sokaklarını ve Heydar Aliyev Merkezi'nin akıcı mimarisini gezeriz. Bakü Bulvarı'nda gün batımı ve Alev Kuleleri'nin ışık gösterisi unutulmaz bir manzara sunar.\n\nKuzeye doğru yolculukla Gobustan petroglifleri, Şamahı ve ipek yolu kasabası Şeki'ye ulaşıyoruz. Şeki Han Sarayı'ndaki vitray pencereler ve yerel baklavalar rotanın öne çıkan duraklarıdır.",
  loc: "Azerbaycan",
  cat: "Kafkasya",
  price: 21500,
  days: 6,
  nights: 5,
  cap: 24,
  cover: L.baku,
  gallery: [L.sheki, L.gergeti, L.tbilisi],
  inc: [
    "İstanbul çıkışlı gidiş-dönüş uçak bileti",
    "Bakü'de 3, Şeki'de 2 gece otel (kahvaltı dahil)",
    "Türkçe konuşan rehber ve özel araç",
    "İçerişehir, Gobustan, Şeki Han Sarayı girişleri",
    "2 yöresel akşam yemeği",
    "Seyahat sağlık sigortası",
  ],
  exc: ["Diğer yemekler", "Bahşişler", "Kişisel harcamalar", "Bakü Formula gösterileri (varsa)"],
  plan: [
    ["1", "İstanbul — Bakü", "Uçuş, bulvar yürüyüşü ve Alev Kuleleri gece manzarası."],
    ["2", "Bakü", "İçerişehir, Kız Kulesi, Şirvanşahlar Sarayı ve Heydar Aliyev Merkezi."],
    ["3", "Gobustan & Absheron", "Kaya resimleri, çamur volkanları ve Ateşgah Tapınağı."],
    ["4", "Şamahı & Şeki'ye", "Cuma Camii, Şamahı ve Şeki yolunda dağ manzaraları."],
    ["5", "Şeki", "Han Sarayı, Kervansaray ve el yapımı Şeki baklavası."],
    ["6", "Dönüş", "Bakü'ye dönüş ve İstanbul'a uçuş."],
  ],
  info: "Şeki yolunda dağ geçişleri nedeniyle mola sayısı fazla olabilir.",
  dep: [22, 44, [68, 6], 96],
  child: 0.15,
});

export const KARADENIZ_KAFKASYA: DemoCatalog = {
  id: "karadeniz-kafkasya",
  blurb:
    "{name}, Doğu Karadeniz'in yaylalarından Gürcistan ve Azerbaycan'ın şehirlerine uzanan rotalarda yerel rehberlerle güvenli ve rahat bir seyahat deneyimi sunar.",
  hero: {
    heading: "Yaylalardan Kafkasya'ya Uzanan Bir Rota",
    subheading: "Sisli yaylalar, Sümela'nın uçurumu, Tiflis'in balkonlu evleri ve Bakü'nün ışıkları: Karadeniz ve Kafkasya turları.",
  },
  about: {
    body:
      "{name} olarak Karadeniz'in yeşilini ve Kafkasya'nın ipek yolu ruhunu aynı rotada buluşturuyoruz. Doğu Karadeniz'de yerel kasaba esnafıyla, Gürcistan ve Azerbaycan'da güvendiğimiz yerel ortaklarla çalışıyoruz.\n\nHer turumuzda yöresel mutfak, yerel misafirperverlik ve yürüyüş molaları standarttır.",
    image: I.uzungol,
  },
  promo: {
    heading: "Pasaportla Kısa Uçuşta Kafkasya",
    description: "Gürcistan ve Azerbaycan'a iki saatlik uçuşla ulaşın; vize/giriş şartlarını rezervasyon sonrası size bildiriyoruz.",
    image: L.gergeti,
  },
  custom: {
    heading: "Grup & Kurumsal Seyahatler",
    body:
      "Okul gezileri, şirket ekipleri ve aile buluşmaları için Karadeniz ve Kafkasya'ya özel programlar hazırlıyoruz.\n\nUlaşım, konaklama ve rehberlik hizmetini tek elden planlıyor, bütçenize göre alternatif paketler sunuyoruz.",
    image: I.ayder,
  },
  gallery: [
    { url: I.sumela, alt: "Sümela Manastırı" },
    { url: I.uzungol, alt: "Uzungöl" },
    { url: I.ayder, alt: "Ayder Yaylası" },
    { url: L.gergeti, alt: "Gergeti Kilisesi, Kazbegi" },
    { url: L.tbilisi, alt: "Tiflis eski şehir" },
    { url: L.batumi, alt: "Batum" },
    { url: L.baku, alt: "Bakü Alev Kuleleri" },
    { url: L.sheki, alt: "Şeki Han Sarayı" },
  ],
  destinationsHeading: "Rotamızdaki Durak ve Şehirler",
  stats: [
    { label: "Yıllık Deneyim", value: "12+" },
    { label: "Karadeniz Rotası", value: "20+" },
    { label: "Kafkasya Rotası", value: "10+" },
    { label: "Memnuniyet", value: "%98" },
  ],
  whyUs: [
    { title: "Yerel Rehberler", description: "Karadeniz'de yöre halkından, Kafkasya'da Türkçe bilen yerel rehberlerle." },
    { title: "Yöresel Mutfak", description: "Kuymak, hamsi, hinkali ve hacapuri: her tur yerel lezzet molalarıyla zenginleşir." },
    { title: "Küçük Gruplar", description: "En fazla 28 kişilik gruplarla dar yaylalarda ve eski şehirlerde rahat gezinin." },
    { title: "Hava Planı", description: "Sisli ve yağışlı günler için esnek, alternatifli programlar hazırlarız." },
    { title: "Şeffaf Fiyat", description: "Dahil olan ve olmayanlar önceden net yazılır." },
    { title: "7/24 Destek", description: "Seyahat boyunca WhatsApp hattımızdan bize ulaşabilirsiniz." },
  ],
  faq: [
    { question: "Gürcistan ve Azerbaycan için vize gerekir mi?", answer: "Giriş koşulları değişebilir; rezervasyondan sonra güncel şartları ve gerekli belgeleri size iletiriz." },
    { question: "Yaylalarda hava nasıl?", answer: "Sis ve yağış sık görülür; su geçirmez mont ve kaymaz tabanlı bot öneriyoruz. Programlar hava durumuna göre esnetilir." },
  ],
  blogCategories: [
    { name: "Karadeniz Rehberi", description: "Yaylalar, çay bahçeleri ve yerel kültür" },
    { name: "Kafkasya Rehberi", description: "Gürcistan ve Azerbaycan şehirleri" },
    { name: "Yöresel Lezzetler", description: "Mutfak ve yemek rotaları" },
  ],
  tours: [legacy("karadeniz-yaylalari-ve-uzungol-turu"), SUMELA, TIFLIS, BATUM, BAKU],
  posts: [
    legacyPost("karadenizde-yayla-yuruyusu-ipuclari", "Karadeniz Rehberi", ["Yayla", "Yürüyüş"]),
    {
      slug: "sumela-manastiri-ziyaret-rehberi",
      title: "Sümela Manastırı Ziyaret Rehberi: Ne Zaman, Nasıl?",
      excerpt: "Altındere Vadisi'nin içindeki manastıra yürüyüş, giriş saatleri ve fotoğraf için en iyi zaman.",
      cover: I.sumela,
      category: "Karadeniz Rehberi",
      tags: ["Sümela"],
      minutes: 4,
      daysAgo: 8,
      body:
        "Sümela Manastırı, Karadağ'ın kayalık yamacında 1.200 metre yükseklikte yer alır. Ziyaret için bilmeniz gerekenler:\n\n## Ne zaman gidilir?\n\nSabah ilk saatlerde giderseniz hem kalabalıktan kaçınır hem de vadiye düşen sis perdesinin altından manastırı görürsünüz. Yaz sonu ve sonbahar en uygun dönemdir.\n\n## Ulaşım\n\nAraçlar otoparka kadar çıkar, ardından yaklaşık 20 dakikalık merdivenli bir yürüyüş vardır. Bazı mevsimlerde restorasyon çalışmaları nedeniyle iç mekan kısıtlanabilir.\n\n## Fotoğraf\n\nManastırın sis içindeki silüetini yakalamak için sabah 08.00–10.00 aralığı idealdir.",
    },
    {
      slug: "gurcistan-mutfagi-hinkali-hacapuri",
      title: "Gürcistan Mutfağı: Hinkali, Hacapuri ve Gürcü Şarabı",
      excerpt: "Tiflis'te bir sofrada mutlaka tadılması gereken lezzetleri, yemek adabını ve şarap kültürünü derledik.",
      cover: L.kakheti,
      category: "Yöresel Lezzetler",
      tags: ["Gürcistan", "Gastronomi"],
      minutes: 4,
      daysAgo: 17,
      body:
        "Gürcü mutfağı, peynir, ceviz ve otların uyumuyla Türk damak tadına çok yakın.\n\n- **Hinkali:** Etli veya peynirli hamur mantı; çanağından tutup ilk önce suyunu içersiniz.\n- **Hacapuri:** Peynirli börek; Acaralı versiyonunda yumurta bulunur.\n- **Churchkhela:** Cevizli üzüm şerbeti sucuğu.\n\n## Şarap\n\nGürcistan 8.000 yıllık şarapçılık geleneğiyle tanınır; kili küp (kvevri) şarapları özellikle meraklıları için tadılması gereken bir deneyimdir.",
    },
    {
      slug: "karadeniz-ve-kafkasya-ne-zaman-gidilir",
      title: "Karadeniz ve Kafkasya'ya En İyi Ne Zaman Gidilir?",
      excerpt: "Yayla sezonu, Kazbegi'de kar ve Bakü'nün hafif iklimi: aylara göre bir rota takvimi.",
      cover: L.tbilisi,
      category: "Kafkasya Rehberi",
      tags: ["Planlama"],
      minutes: 3,
      daysAgo: 26,
      body:
        "- **Mayıs–haziran:** Çiçekler ve yeşil yaylalar; Gürcistan'da ılıman hava.\n- **Temmuz–ağustos:** Yayla şenlikleri, Batum sahili; Karadeniz'de en yoğun dönem.\n- **Eylül–ekim:** Kafkasya'da bağ bozumu ve en rahat sıcaklıklar.\n- **Kasım–mart:** Kazbegi karlı ve sakin; Gürcü Askeri Yolu kapanabilir.\n\nBakü ve Şeki için ilkbahar ve sonbahar en keyifli mevsimlerdir.",
    },
  ],
  reviewPool: [
    { author: "Gamze R.", rating: 5, title: "Karadeniz'in en iyi turu", comment: "Sis, yeşil ve yayla manzarası insanı alıp götürüyor. Rehberimiz bölgeyi çok iyi biliyordu, yemekler harikaydı.", verified: true, daysAgo: 13, reply: "Teşekkür ederiz Gamze Hanım, yeni yayla rotalarımızda görüşmek üzere." },
    { author: "Tolga V.", rating: 5, comment: "Gürcistan turu beklentimin üzerindeydi. Tiflis akşamları ve hinkali atölyesi çok eğlenceliydi.", verified: true, daysAgo: 32 },
    { author: "Aylin P.", rating: 4, title: "Kısa ve verimli", comment: "Dört gün içinde çok şey gördük. Yağmur yağdı ama program alternatifli planlandığı için aksamadı.", verified: true, daysAgo: 49 },
    { author: "Murat K.", rating: 5, comment: "Bakü ışıkları çok etkileyiciydi. Şeki'de han sarayı ve baklava turun unutulmazı oldu.", verified: true, daysAgo: 67 },
    { author: "Derya S.", rating: 4, comment: "Gruplar küçük olduğu için herkes rehberi rahatça dinleyebildi. Sınır geçişleri biraz uzun sürdü ama rehber sürekli bilgi verdi.", verified: false, daysAgo: 88 },
    { author: "Okan E.", rating: 5, title: "Aile için ideal", comment: "Çocuklarımızla katıldık; mola noktaları ve oteller çok uygundu.", verified: true, daysAgo: 109 },
  ],
};
