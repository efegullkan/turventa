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

const CANAKKALE = tour({
  slug: "canakkale-truva-ve-gelibolu-turu",
  name: "Çanakkale: Truva & Gelibolu Tarih Turu",
  short: "Truva'nın efsanevi surlarından Gelibolu'daki şehitliklere, Assos'un taş sokaklarından Behramkale'ye üç günlük derin bir tarih yolculuğu.",
  desc:
    "Homeros'un destanından Çanakkale Savaşları'na uzanan bu rota, Anadolu'nun iki ayrı çağını aynı üç günde yaşatır. Truva Antik Kenti'nde dokuz ayrı yerleşim katmanını, Truva Atı'nı ve Schliemann'ın kazı alanını rehberimizle dolaşırız.\n\nİkinci gün Gelibolu Yarımadası'nda Conkbayırı, Anzac Koyu ve Çanakkale Şehitler Abidesi'ni savaşın hikâyesiyle birlikte ziyaret ederiz. Son gün Assos'ta Athena Tapınağı'nın önünde gün batımını izler, Behramkale'nin taş evlerinde yöresel zeytinyağlı yemeklerle turu tamamlarız.",
  loc: "Çanakkale",
  cat: "Kültür & Tarih",
  price: 7950,
  days: 3,
  cap: 28,
  cover: L.troy,
  gallery: [L.canakkaleMemorial, L.anzacCove, L.assos],
  inc: [
    "2 gece kahvaltı dahil otel konaklaması (Çanakkale merkez)",
    "Konforlu turizm aracıyla tüm transferler",
    "Lisanslı kültür rehberi eşliğinde tüm geziler",
    "Truva Antik Kenti ve Assos giriş ücretleri",
    "Gelibolu savaş alanları rehberli turu",
    "2 akşam yemeği, 1 yöresel öğle yemeği",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Diğer öğle yemekleri", "Müze kart dışındaki ekstra girişler", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "Truva Antik Kenti", "Sabah hareket. Truva'da dokuz kat yerleşimi, savunma surlarını ve ahşap Truva Atı'nı rehberimizle gezeriz. Öğleden sonra Truva Müzesi, akşam Çanakkale'de otele yerleşme ve sahilde yürüyüş."],
    ["2", "Gelibolu Yarımadası", "Eceabat'a feribotla geçiş. Conkbayırı, Kabatepe Müzesi, Anzac Koyu ve 57. Alay Şehitliği; öğleden sonra Çanakkale Şehitler Abidesi. Savaşın günlük hayatını anlatan belgesel sunumu."],
    ["3", "Assos & Behramkale", "Güne Athena Tapınağı'nda başlarız. Behramkale taş sokaklarında serbest zaman, limanda balık öğle yemeği. Akşama doğru İstanbul/İzmir yönüne dönüş."],
  ],
  info: "Gelibolu turunda yoğun yürüyüş yapılır; rahat ayakkabı önerilir. Feribot saatleri hava koşullarına göre değişebilir.",
  dep: [8, [22, 5], 36, 57, 78],
});

const SAFRANBOLU = tour({
  slug: "safranbolu-amasra-ve-yenice-ormanlari-turu",
  name: "Safranbolu & Amasra Kültür Turu",
  short: "UNESCO Dünya Mirası Safranbolu konakları, Karadeniz'in sakin balıkçı kasabası Amasra ve Yenice Ormanları'nda iki gece üç gün.",
  desc:
    "Osmanlı mimarisinin en iyi korunmuş kasabalarından Safranbolu'da, tarihi konaklardan birinde konaklayıp çarşısında safran lokumu ve bakır işçiliğini yakından görürüz. Hıdırlık Tepesi'nden kasabanın kiremit çatılarını izlemek turun en çok fotoğraflanan anlarındandır.\n\nİkinci gün Amasra'nın iki limanlı küçük yarımadasında Bizans kalesi, Kuşkayası Anıt Mezarı ve deniz kenarında balık ziyafeti bizi bekler. Üçüncü gün Yenice Ormanları'nda kısa bir doğa yürüyüşüyle yolculuğu bitiririz.",
  loc: "Karabük / Bartın",
  cat: "Kültür & Tarih",
  price: 6450,
  days: 3,
  cap: 24,
  cover: L.safranbolu,
  gallery: [L.safranbolu, I.sumela, I.ayder],
  inc: [
    "2 gece tarihi konakta kahvaltı dahil konaklama",
    "Lüks turizm aracıyla tüm transferler",
    "Profesyonel rehberlik",
    "Safranbolu ve Amasra gezi programındaki tüm giriş ücretleri",
    "1 akşam yemeği, 1 balık öğle yemeği",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Diğer yemekler", "Kişisel harcamalar", "Opsiyonel tekne turu", "Bahşişler"],
  plan: [
    ["1", "Safranbolu Çarşısı & Konaklar", "Yola çıkış, öğleden sonra Safranbolu'ya varış. Çarşı, Cinci Han ve Kaymakamlar Evi gezisi; Hıdırlık Tepesi'nde gün batımı. Konakta akşam yemeği."],
    ["2", "Amasra", "Kahvaltı sonrası Amasra'ya geçiş. Bizans surları, Küçük Liman ve Kuşkayası Anıt Mezarı. Limanda balık öğle yemeği, serbest zaman ve isteğe bağlı tekne turu."],
    ["3", "Yenice Ormanları & Dönüş", "Karabük'ün sık ormanlarında kısa doğa yürüyüşü ve mola. Öğleden sonra dönüş yolculuğu."],
  ],
  info: "Konaklar tarihi yapılar olduğu için odalar küçük ve birbirinden farklıdır; oda tipi önceden belirtilirse tercihiniz not edilir.",
  dep: [10, 24, [38, 4], 59, 80],
});

const KARS = tour({
  slug: "dogu-ekspresi-kars-ve-ani-turu",
  name: "Doğu Ekspresi: Kars & Ani Harabeleri",
  short: "Ankara'dan Kars'a efsanevi Doğu Ekspresi, Ani Antik Kenti'nde bin yıllık katedraller ve Sarıkamış'ın karlı ormanlarına beş günlük kış rotası.",
  desc:
    "Türkiye'nin en ikonik tren yolculuğunu Ankara'dan Kars'a yatakları ve yemekli vagonuyla yaşarız. Karlı Anadolu platosunun içinden geçen yolculuk boyunca vagonda sohbet, fotoğraf ve sıcak çay eşlik eder.\n\nKars'ta Rus mimarisinin izlerini taşıyan Baltık sokaklarını, Kars Kalesi'ni ve Kümbet Camii'ni geziriz. Ani Antik Kenti'nde Ermeni, Bizans ve Selçuklu yapılarını rüzgârın uğuldadığı bozkırın ortasında görürüz. Dönüşte Sarıkamış'ta kar yürüyüşü ve Kars kazı tadımı turun tatlı kapanışıdır.",
  loc: "Kars",
  cat: "Kültür & Tarih",
  price: 18900,
  days: 5,
  cap: 20,
  cover: L.ani,
  gallery: [L.ani, L.karsTrain, L.nemrut],
  inc: [
    "Ankara–Kars Doğu Ekspresi 2 kişilik yataklı kompartıman bileti",
    "Kars'ta 2 gece otel konaklaması (kahvaltı dahil)",
    "Tüm transferler ve rehberlik hizmeti",
    "Ani Antik Kenti ve müze giriş ücretleri",
    "4 kahvaltı, 2 öğle, 3 akşam yemeği",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Dönüş uçak bileti (talep üzerine eklenir)", "Kişisel harcamalar", "İçecekler", "Bahşişler"],
  plan: [
    ["1", "Ankara — Doğu Ekspresi", "Ankara Garı'nda buluşma ve tren yolculuğunun başlangıcı. Akşam yemekli vagonda, gece yataklı kompartımanda yolculuk."],
    ["2", "Kars'a Varış", "Sabah Erzincan–Erzurum arası karlı manzara. Öğleden sonra Kars'a varış, otele yerleşme, Baltık sokakları ve Kars Kalesi yürüyüşü."],
    ["3", "Ani Antik Kenti", "Ani'ye hareket: Ana Katedral, Menüçehir Camii ve Ahtamar sınırındaki Arpaçay Vadisi manzarası. Öğle yemeği Kars'ta, akşam Kars kazı ve kaşar tadımı."],
    ["4", "Sarıkamış", "Sarıkamış Allahuekber Dağları anıtı, karlı çam ormanında kısa yürüyüş. Öğleden sonra serbest zaman."],
    ["5", "Dönüş", "Kars'tan dönüş transferi ve (isteğe bağlı) uçakla Ankara/İstanbul bağlantısı."],
  ],
  info: "Kış aylarında sıcaklık -20°C'ye inebilir; termal giyim, bot ve eldiven şarttır. Tren saatleri TCDD takvimine bağlıdır.",
  dep: [12, 40, [68, 3], 96],
  child: 0.15,
});

export const KULTUR_YURTICI: DemoCatalog = {
  id: "kultur-yurtici",
  blurb:
    "{name}, Anadolu'nun antik kentlerini, taş sokaklarını ve kültür rotalarını küçük gruplarla, lisanslı rehberlerle ve özenle planlanmış programlarla keşfetmeniz için çalışır.",
  hero: {
    heading: "Anadolu'nun Binlerce Yıllık Hafızasında Bir Yolculuk",
    subheading: "Antik kentler, taş sokaklar ve unutulmaz hikâyeler. Kültür rotalarını uzman rehberlerle, küçük gruplarla keşfedin.",
  },
  about: {
    body:
      "{name} olarak yıllardır aynı soruyla yola çıkıyoruz: Bir yeri gerçekten tanımak için neye ihtiyaç vardır? Cevabımız, doğru rehber, doğru tempo ve doğru hikâye.\n\nHer rotamızı uzman tarihçi ve arkeologlarla birlikte kurguluyor; gruplarımızı küçük tutuyor, konaklamayı mümkün olduğunca tarihi dokunun içinde seçiyoruz.",
    image: I.goreme,
  },
  promo: {
    heading: "Okulunuz, Dernek veya Aile Grubunuz İçin Özel Kültür Rotası",
    description: "Dilediğiniz rotayı, tarihi ve süreyi birlikte belirleyelim; size özel program ve fiyat teklifi hazırlayalım.",
    image: I.hierapolis,
  },
  custom: {
    heading: "Kurumsal & Eğitim Gezileri",
    body:
      "Şirket ekipleri, üniversite kulüpleri ve öğretmen grupları için tematik kültür programları tasarlıyoruz: Truva ve Gelibolu, Efes ve Pamukkale, Mardin ve Göbeklitepe…\n\nUlaşım, konaklama, rehberlik ve rezervasyon süreçlerini tek elden yönetiyor, programı grubunuzun gündemine göre şekillendiriyoruz.",
    image: I.mardin,
  },
  gallery: [
    { url: I.balloons2, alt: "Kapadokya'da gün doğumunda balonlar" },
    { url: L.troy, alt: "Truva Antik Kenti" },
    { url: L.safranbolu, alt: "Safranbolu tarihi konakları" },
    { url: I.celsus, alt: "Efes Celsus Kütüphanesi" },
    { url: I.mardin2, alt: "Mardin taş mimarisi" },
    { url: L.ani, alt: "Ani Antik Kenti" },
    { url: I.hagiaSophia, alt: "İstanbul Ayasofya" },
    { url: I.gobeklitepe, alt: "Göbeklitepe" },
  ],
  stats: [
    { label: "Yıllık Deneyim", value: "18+" },
    { label: "Kültür Rotası", value: "45+" },
    { label: "Tarihçi Rehber", value: "30+" },
    { label: "Misafir Memnuniyeti", value: "%98" },
  ],
  whyUs: [
    { title: "Uzman Kültür Rehberleri", description: "Tarih, arkeoloji ve sanat tarihi eğitimi almış, saha deneyimi yüksek rehberlerle tanışın." },
    { title: "Küçük Gruplar", description: "En fazla 28 kişilik gruplarda herkes rehberi duyar, sorusunu sorar." },
    { title: "Tarihi Dokuda Konaklama", description: "Mümkün olan her rotada konak, butik otel veya mağara otel tercih ediyoruz." },
    { title: "Bilimsel İçerik", description: "Programlar kazı başkanları ve müze uzmanlarının görüşleriyle hazırlanır." },
    { title: "Şeffaf Fiyat", description: "Giriş ücretleri ve yemekler dahil olan/olmayan şekilde net yazılır." },
    { title: "Her Adımda Destek", description: "Seyahat boyunca WhatsApp hattımızdan bize anında ulaşırsınız." },
  ],
  faq: [
    { question: "Kültür turlarında yürüyüş temposu nasıl?", answer: "Günde ortalama 4–6 km hafif tempoda yürünür; sıcak mevsimlerde öğle arasında dinlenme planlanır. Zorlayıcı noktalar tur sayfasında belirtilir." },
    { question: "Müze ve ören yeri girişleri dahil mi?", answer: "Programda adı geçen tüm giriş ücretleri fiyata dahildir. Müze kart, ekstra opsiyonel girişler ayrıca belirtilir." },
  ],
  blogCategories: [
    { name: "Kültür Rotaları", description: "Antik kentler, müzeler ve tarihi şehirler üzerine" },
    { name: "Gezi Notları", description: "Rehberlerimizden sahadan notlar" },
    { name: "Rehber & İpuçları", description: "Yolculuk öncesi bilmeniz gerekenler" },
  ],
  tours: [
    legacy("kapadokya-balon-ve-vadiler-turu"),
    legacy("efes-antik-kenti-ve-sirince-turu"),
    CANAKKALE,
    legacy("mardin-ve-gobeklitepe-kultur-rotasi"),
    legacy("istanbul-bogaz-ve-tarihi-yarimada-turu"),
    SAFRANBOLU,
    legacy("pamukkale-ve-hierapolis-gunubirlik-turu"),
    KARS,
  ],
  posts: [
    {
      slug: "truva-antik-kenti-9-katman",
      title: "Truva Antik Kenti: Dokuz Katmanın Hikâyesi",
      excerpt: "Homeros'un destanındaki şehir gerçekten var mıydı? Truva'nın yerleşim katmanlarını ve ziyaret ipuçlarını derledik.",
      cover: L.troy,
      category: "Kültür Rotaları",
      tags: ["Çanakkale", "Arkeoloji"],
      minutes: 5,
      daysAgo: 5,
      body:
        "Truva, Anadolu'nun en çok konuşulan ama en az anlaşılan antik kentlerinden biri. Kazılar, aynı tepede üst üste **dokuz ayrı yerleşim katmanı** olduğunu gösteriyor.\n\n## Katmanlar nasıl okunur?\n\n- **Truva I–V (M.Ö. 3000–2200):** Küçük surlu bir köy, tunç çağı ticareti.\n- **Truva VI–VII (M.Ö. 1700–1180):** Görkemli surlar ve Homeros'un anlattığı savaşın en olası dönemi.\n- **Truva VIII–IX:** Yunan ve Roma dönemleri; Athena Tapınağı ve Odeon.\n\n## Ziyaret ipuçları\n\nSabah erken gitmek hem kalabalıktan hem sıcaktan kaçınmanızı sağlar. Ören yerindeki yürüyüş yolu yaklaşık 1,5 km'dir. Truva Müzesi'ni kazı alanını gördükten sonra gezmek, sergilenen buluntuları yerleştirmenizi kolaylaştırır.\n\nProgramımızda Truva'dan sonra Gelibolu ve Assos'u da görüyor, iki çağı bir arada yaşıyoruz.",
    },
    {
      slug: "safranbolu-konak-mimarisi-rehberi",
      title: "Safranbolu'da Konak Mimarisi: Neden UNESCO Mirası?",
      excerpt: "Çıkmalı cumbalar, ahşap tavanlar ve avlulu evler… Safranbolu'yu özel kılan mimari detaylar.",
      cover: L.safranbolu,
      category: "Gezi Notları",
      tags: ["Safranbolu", "Mimari"],
      minutes: 4,
      daysAgo: 12,
      body:
        "Safranbolu 1994'te UNESCO Dünya Mirası Listesi'ne girdi. Bunun nedeni, Osmanlı kent dokusunun neredeyse bozulmadan günümüze ulaşmış olması.\n\n## Bir konak nasıl okunur?\n\nKonakların üst katları sokağa doğru çıkma yapar; bu hem iç alanı genişletir hem de alt katı gölgeler. İçeride **tavan süslemeleri**, **gömme dolaplar** ve **sedir** düzeni evin zenginliğini gösterir.\n\n## Gezerken\n\n- Çarşıda safran lokumu ve bakır işçiliğine zaman ayırın.\n- Hıdırlık Tepesi gün batımı için en iyi nokta.\n- Konak otelde bir gece geçirmek tarihi dokuyu yaşamanın en iyi yolu.",
    },
    {
      slug: "dogu-ekspresi-icin-ne-giymeli",
      title: "Doğu Ekspresi Yolculuğu İçin Pratik Bir Rehber",
      excerpt: "Kış yolculuğunda neleri valize koymalı, vagonda neler beklemeli? İlk kez gidecekler için kısa notlar.",
      cover: L.karsTrain,
      category: "Rehber & İpuçları",
      tags: ["Kars", "Kış"],
      minutes: 4,
      daysAgo: 20,
      body:
        "Doğu Ekspresi, Türkiye'nin en sevilen kış yolculuklarından biri. Yaklaşık 24 saat süren seferde birkaç şeyi bilmek konforunuzu artırır.\n\n## Valiz listesi\n\n1. Termal iç giyim ve yün çorap\n2. Su geçirmez bot\n3. Fotoğraf makinesi için yedek batarya (soğukta çabuk biter)\n4. Kompartımanda rahat hareket etmek için küçük bir sırt çantası\n\n## Vagonda\n\nYemekli vagon tren boyunca açıktır; sabah kahvaltısını sıcak çayla pencere kenarında yapmak ayrı bir keyif. Kars'a yaklaşırken ışığın değiştiğini fark edeceksiniz.",
    },
    {
      slug: "mardin-tas-sokaklarinda-bir-gun",
      title: "Mardin'de Bir Gün: Taş Sokaklar ve Yerel Lezzetler",
      excerpt: "Dar sokaklar, medreseler ve sabah kahvaltısı: Mardin'de bir günü nasıl değerlendirirsiniz?",
      cover: I.mardin,
      category: "Gezi Notları",
      tags: ["Mardin", "Gastronomi"],
      minutes: 4,
      daysAgo: 28,
      body:
        "Mardin'in tarihi çarşısı sabahları en güzel halindedir. Gün doğarken Zinciriye Medresesi'nin teraslarından Mezopotamya ovasına bakmak için erken kalkın.\n\n## Önerilen akış\n\n- **08.00:** Kahvaltı (sıra kahvesi ve yöresel peynirler)\n- **10.00:** Kasımiye ve Zinciriye Medreseleri\n- **13.00:** Öğle yemeği: kaburga dolması\n- **16.00:** Deyrulzafaran Manastırı\n- **19.00:** Gün batımı terasta\n\nProgramımız Mardin'i Göbeklitepe ile birleştirir; böylece bir günde hem en eski hem en canlı kültürel dokuyu görürsünüz.",
    },
    legacyPost("kapadokyada-balon-turu-rehberi", "Rehber & İpuçları", ["Kapadokya"]),
    legacyPost("istanbulda-ilk-kez-gorulecek-yerler", "Gezi Notları", ["İstanbul"]),
  ],
  reviewPool: [
    { author: "Ayşe K.", rating: 5, title: "Tarihi yaşayarak öğrendik", comment: "Rehberimiz her yapının hikâyesini öyle güzel anlattı ki ders kitabında okuduklarımız canlandı. Tempo rahattı, yorulmadan çok şey gördük.", verified: true, daysAgo: 12, reply: "Güzel sözleriniz için teşekkür ederiz, tekrar bekleriz!" },
    { author: "Mehmet T.", rating: 5, title: "Organizasyon kusursuz", comment: "Transferler, otel ve müze girişlerinde hiç beklemedik. Her şey önceden düşünülmüştü.", verified: true, daysAgo: 29 },
    { author: "Selin D.", rating: 4, comment: "Program yoğundu ama değdi. Konaklama mekânlarının seçimi çok isabetliydi, tarihi dokuyu hissettirdi.", verified: true, daysAgo: 47 },
    { author: "Burak Ö.", rating: 5, comment: "Eşimle ilk kez bir kültür turuna katıldık. Küçük grup olması büyük avantajdı, herkes rehberi rahatça dinleyebiliyordu.", verified: false, daysAgo: 66 },
    { author: "Elif A.", rating: 5, title: "Çocuklarla da keyifliydi", comment: "Ortaokul çağındaki oğlumuzla katıldık; rehber ona özel sorular sordurup ilgisini canlı tuttu.", verified: true, daysAgo: 84, reply: "Genç misafirlerimizi ağırlamak bizim için keyifti." },
    { author: "Hasan Y.", rating: 4, comment: "Güzel bir tur. Yemekler yöreseldi, programın hızı yeterince rahattı. Bir sonrakini de planlıyoruz.", verified: true, daysAgo: 103 },
  ],
};
