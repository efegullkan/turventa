import { DEMO_IMAGES as I } from "../images.generated";
import { LIB as L } from "../images.library.generated";
import { tour, type DemoCatalog } from "../types";
import { KARMA_POSTS } from "./karma";

const KACKAR = tour({
  slug: "kackarlar-karagol-dilberduzu-trekking-turu",
  name: "Kaçkarlar Trekking: Karagöl & Dilberdüzü",
  short: "Karadeniz'in en yüksek sıradağlarında buzul gölleri, yayla köyleri ve zirve eteklerinde beş gün dört gece rehberli trekking.",
  desc:
    "Kaçkar Dağları Milli Parkı, Türkiye'nin en vahşi ve en yeşil yürüyüş bölgesi. Ayder Yaylası'ndan başlayıp Çaymakçur ve Karagöl üzerinden Dilberdüzü yaylasına uzanan klasik rotayı, taşıyıcı katırlar ve deneyimli dağ rehberiyle yürürüz.\n\nGüzergâhta buzul gölleri, çiçek açan yamaçlar ve yaylalarda yöresel kahvaltılar bizi bekler. Teknik tırmanış gerekmez; orta düzey kondisyon ve iyi bir yürüyüş ayakkabısı yeterlidir.",
  loc: "Rize / Artvin",
  cat: "Zirve & Kamp",
  price: 9800,
  days: 5,
  cap: 14,
  cover: L.kackarLake,
  gallery: [I.kackar, I.ayder, I.uzungol],
  inc: [
    "2 gece pansiyon, 2 gece çadır konaklaması",
    "Tam pansiyon yemekler (yürüyüş paketleri dahil)",
    "Dağ rehberi ve yardımcı rehber",
    "Eşya taşıyan katır ve kamp ekipmanı",
    "Milli park giriş ve kamp izinleri",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Kişisel trekking ekipmanı (bot, mont, uyku tulumu kiralanabilir)", "Havalimanı transferi", "Bahşişler"],
  plan: [
    ["1", "Ayder'e Varış", "Rize–Artvin Havalimanı'ndan transfer, Ayder'de pansiyona yerleşme, ısınma yürüyüşü ve rota brifingi."],
    ["2", "Ayder – Çaymakçur", "Yaklaşık 14 km: ormandan yayla çayırlarına yükseliş, Çaymakçur köyünde çadır kampı ve akşam yemeği."],
    ["3", "Karagöl", "Sabah Karagöl'e tırmanış (yaklaşık 3.000 m). Gölde mola, öğleden sonra kampa dönüş."],
    ["4", "Dilberdüzü Yaylası", "Yüksek yaylalarda panoramik yürüyüş, Kaçkar zirvesi manzarası ve yayla evinde gece."],
    ["5", "İniş & Dönüş", "Vadiye iniş, Ayder kaplıcalarında dinlenme ve havalimanına transfer."],
  ],
  info: "Hava değişken olabilir; su geçirmez mont ve yedek kuru kıyafet zorunludur. Kontenjan 14 kişiyle sınırlıdır.",
  dep: [9, [23, 4], 44, 72],
});

const LIKYA = tour({
  slug: "likya-yolu-fethiye-kas-trekking-turu",
  name: "Likya Yolu Trekking: Fethiye – Kaş",
  short: "Dünyanın en iyi uzun yürüyüş rotalarından biri: deniz manzaralı patikalar, antik kalıntılar ve koylarda yüzme molaları, yedi gün.",
  desc:
    "Likya Yolu, sahil boyunca antik Likya uygarlığının izlerini takip eden 540 km'lik uzun yürüyüş rotasıdır. Biz, en çok sevilen bölümü — Fethiye'den Kaş'a — yedi günde, ağır yükünüzü taşıyan araçla ve bagajsız yürüyüşle sunuyoruz.\n\nGünlük yürüyüşler 12–18 km arasındadır: Kelebekler Vadisi, Faralya, Kabak koyu, Patara ve Kaş'ın eteklerinde ardı ardına manzaralar. Akşamları butik pansiyonlarda, yürüyüşün yorgunluğunu yerel yemeklerle çıkarırız.",
  loc: "Muğla / Antalya",
  cat: "Uzun Yürüyüş",
  price: 14900,
  days: 7,
  cap: 16,
  cover: L.lycianWay,
  gallery: [L.butterflyValley, L.kabak, I.kas, I.oludeniz],
  inc: [
    "6 gece pansiyon ve butik otel konaklaması",
    "6 kahvaltı, 5 akşam yemeği, yürüyüş paketi öğle yemekleri",
    "Rota rehberi ve destek aracı",
    "Bagaj transferi",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Dalaman Havalimanı transferi", "İçecekler", "Opsiyonel tekne turları", "Bahşişler"],
  plan: [
    ["1", "Fethiye — Ölüdeniz", "Buluşma, Ölüdeniz'de ilk koy yüzmesi ve rota tanıtımı."],
    ["2", "Kelebekler Vadisi – Faralya", "Vadinin yamacından tırmanış ve Faralya'da gün batımı. Yaklaşık 12 km."],
    ["3", "Faralya – Kabak", "Uçurum kenarı patikalar ve Kabak Koyu'nda yüzme molası."],
    ["4-5", "Kabak – Patara", "Likya mezarları, Letoon ve sahilde uzun kumsal. 2 günlük yürüyüş."],
    ["6", "Patara – Kalkan", "Patara'nın antik kentinde yürüyüş, Kalkan'da serbest akşam."],
    ["7", "Kaş", "Son yürüyüş ve Kaş limanında veda yemeği."],
  ],
  info: "Her gün ortalama 5–6 saat yürünür. Yaz aylarında erken başlayıp öğleden sonra dinleniriz. Sıcaklığa dayanıklı yürüyüş giysileri önerilir.",
  dep: [14, 35, [56, 6], 84],
});

const ALADAGLAR = tour({
  slug: "aladaglar-demirkazik-kamp-ve-zirve-turu",
  name: "Aladağlar: Demirkazık Kamp & Zirve",
  short: "Toroslar'ın kalbinde dik kayalıklar, Yedigöller vadisi ve Demirkazık'ın eteklerinde dört günlük kamp ve yürüyüş.",
  desc:
    "Aladağlar Milli Parkı, Türkiye'nin en etkileyici dağ manzarasına sahip alanlarından biri. Çukurbağ Köyü'nden başlayan yürüyüş, Karaçay Vadisi boyunca Yedigöller'e uzanır; Demirkazık Dağı'nın dik kayalıkları yolculuk boyunca bize eşlik eder.\n\nKamp alanında profesyonel mutfak ekibimiz sıcak yemekler hazırlar. İsteyen katılımcılar için Demirkazık'ın alçak sırtlarına kısa ve güvenli bir tırmanış planlanır.",
  loc: "Niğde / Adana",
  cat: "Zirve & Kamp",
  price: 8600,
  days: 4,
  cap: 14,
  cover: L.aladaglar,
  gallery: [L.aladaglar, I.kackar, L.egirdir],
  inc: [
    "3 gece çadır kampı",
    "Tam pansiyon yemekler",
    "Dağ rehberi ve kamp ekibi",
    "Çadır, mat ve ortak kamp ekipmanı",
    "Milli park izinleri",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Uyku tulumu ve kişisel ekipman (kiralanabilir)", "Niğde'ye ulaşım", "Bahşişler"],
  plan: [
    ["1", "Çukurbağ Köyü", "Karaçay Vadisi'nin girişinde buluşma, ısınma yürüyüşü ve kamp kurulumu."],
    ["2", "Yedigöller", "Karaçay boyunca yükseliş ve göller bölgesinde kamp. Kayalıklar arasında fotoğraf molaları."],
    ["3", "Demirkazık Eteği", "Demirkazık'ın alt sırtlarına kısa tırmanış (isteğe bağlı) ve yıldızlı gökyüzü gözlemi."],
    ["4", "İniş", "Vadiye iniş, köyde yöresel kahvaltı ve dönüş."],
  ],
  info: "Yüksek rakım nedeniyle geceler soğuk geçer; -5°C'ye uygun uyku tulumu önerilir. Fotoğraf makineniz için yedek pil alın.",
  dep: [16, 37, [58, 5], 86],
});

const GOLLER = tour({
  slug: "goller-yoresi-salda-egirdir-kovada-turu",
  name: "Göller Yöresi: Salda, Eğirdir & Kovada",
  short: "Türkiye'nin Maldivleri Salda, Eğirdir'in dingin kıyıları ve Kovada'nın ormanları: kolay tempolu üç günlük doğa rotası.",
  desc:
    "Beyaz kumsalı ve turkuaz suyuyla Salda Gölü'nden başlayan bu rota, Eğirdir Gölü'nün kıyısındaki tarihi kasabaya, oradan Kovada Gölü Milli Parkı'nın çamlarla çevrili patikalarına uzanır. Yürüyüşler kısa ve rahattır; hem aileler hem ilk kez doğa rotasına çıkanlar için idealdir.\n\nEğirdir'de Akşam yemeğinde göl balığı, Kovada'da kahvaltıda köy ürünleri tadılır. Yüzmek isteyenler için molalar planlanır.",
  loc: "Burdur / Isparta",
  cat: "Hafif Rotalar",
  price: 5900,
  days: 3,
  cap: 28,
  cover: L.salda,
  gallery: [L.salda, L.egirdir, I.pamukkale2],
  inc: [
    "2 gece kahvaltı dahil otel konaklaması",
    "Lüks turizm aracı ve tüm transferler",
    "Doğa rehberi",
    "Milli park ve kayık turu ücretleri",
    "2 akşam yemeği",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Öğle yemekleri", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "Salda Gölü", "Beyaz kıyıda yürüyüş, gün batımı fotoğraf molası ve Eğirdir'e geçiş."],
    ["2", "Eğirdir", "Kale ve Akpınar yürüyüşü, göl kenarında kayık turu, akşam balık yemeği."],
    ["3", "Kovada Gölü", "Orman patikasında kısa yürüyüş, kahvaltı ve dönüş."],
  ],
  info: "Salda Gölü'nde koruma amaçlı olarak bazı alanlara girilemez; rehber yönlendirmelerine uyulur.",
  dep: [11, 25, 39, [60, 6], 81],
  child: 0.25,
});

const IHLARA = tour({
  slug: "ihlara-vadisi-ve-soganli-yuruyus-turu",
  name: "Ihlara Vadisi & Soğanlı Yürüyüş Turu",
  short: "Kapadokya'nın en yeşil kanyonu, kayalara oyulmuş kiliseler ve Soğanlı'nın saklı vadilerinde iki günlük yürüyüş.",
  desc:
    "Ihlara Vadisi, Melendiz Çayı'nın kıvrılarak aktığı 14 km'lik yeşil bir kanyondur. Kayaların içine oyulmuş Bizans kiliselerini, serin söğüt ağaçlarının altında yürüyerek keşfederiz.\n\nİkinci gün Soğanlı Vadisi'nde kayalara işlenmiş kiliseleri ve Hasan Dağı eteklerini yürürüz. Yolculuk boyunca kısa molalarda köy kahvaltılarına ve Kapadokya şaraplarına zaman ayırırız.",
  loc: "Aksaray / Niğde",
  cat: "Hafif Rotalar",
  price: 3950,
  days: 2,
  cap: 22,
  cover: L.ihlara,
  gallery: [I.goreme, I.cappadociaAerial, I.uchisar],
  inc: [
    "1 gece butik otelde kahvaltılı konaklama",
    "Turizm aracı ile transferler",
    "Rehberlik hizmeti",
    "Vadi giriş ücretleri",
    "1 öğle yemeği, 1 akşam yemeği",
    "Seyahat sağlık ve kaza sigortası",
  ],
  exc: ["Diğer yemekler", "Kişisel harcamalar", "Bahşişler"],
  plan: [
    ["1", "Ihlara Vadisi", "Vadi girişinden Selime Katedrali'ne kadar yaklaşık 8 km yürüyüş, kilise ziyaretleri ve nehir kenarında öğle yemeği. Akşam Güzelyurt'ta konaklama."],
    ["2", "Soğanlı", "Kayalara oyulmuş kiliseler, Hasan Dağı manzarası ve köyde öğle yemeği. Akşama dönüş."],
  ],
  info: "Vadi merdivenleri sıcak havada dik olabilir; su ve şapka alın. Günlük yürüyüş 8–10 km arasındadır.",
  dep: [7, 14, 28, 42, 56],
  child: 0.3,
});

export const TREKKING_DOGA: DemoCatalog = {
  id: "trekking-doga",
  blurb:
    "{name}, sertifikalı dağ rehberleri, küçük gruplar ve güvenli kamp organizasyonlarıyla Türkiye'nin en güzel doğa rotalarını yürümeniz için çalışır.",
  hero: {
    heading: "Patikanın Sonunda Bir Manzara Sizi Bekliyor",
    subheading: "Zirve eteklerinde kamp, kıyıda uzun yürüyüş, gölde dingin bir gün: sertifikalı rehberlerle her seviyeye uygun doğa rotaları.",
  },
  about: {
    body:
      "{name} ekibi olarak her sezon yüzlerce kilometre rota yürüyor, patikaları ve kamp alanlarını bizzat denetliyoruz. Güvenlik, doğaya saygı ve doğru tempo bizim için pazarlık konusu değildir.\n\nRehberlerimiz ilk yardım ve dağ kurtarma eğitimlidir; gruplarımız küçük tutulur, ekipman ve gıda tedariki profesyonel ekip tarafından yapılır.",
    image: I.kackar,
  },
  promo: {
    heading: "Ekibiniz İçin Özel Trekking Programı",
    description: "Şirket etkinlikleri, doğa kulüpleri ve arkadaş grupları için tarih ve kondisyona göre özel rota hazırlayalım.",
    image: L.lycianWay,
  },
  custom: {
    heading: "Grup & Takım Gezileri",
    body:
      "Takım ruhu oluşturmak, bir doğa kulübüne yeni üyeler kazandırmak ya da arkadaşlarla unutulmaz bir hafta sonu için özel rotalar planlıyoruz.\n\nKamp ekipmanı, katır ve yemek organizasyonunu biz yönetiyoruz; siz yalnızca yürümeye odaklanıyorsunuz.",
    image: I.ayder,
  },
  gallery: [
    { url: I.kackar, alt: "Kaçkar Dağları" },
    { url: L.lycianWay, alt: "Likya Yolu" },
    { url: L.aladaglar, alt: "Aladağlar" },
    { url: L.salda, alt: "Salda Gölü" },
    { url: L.ihlara, alt: "Ihlara Vadisi" },
    { url: I.ayder, alt: "Ayder Yaylası" },
    { url: I.uzungol, alt: "Uzungöl" },
    { url: L.egirdir, alt: "Eğirdir Gölü" },
  ],
  destinationsHeading: "Yürüyeceğimiz Dağlar ve Vadiler",
  stats: [
    { label: "Yürüyüş Rotası", value: "35+" },
    { label: "Sertifikalı Rehber", value: "18" },
    { label: "Zirve & Geçit", value: "120+" },
    { label: "Güvenli Dönüş", value: "%100" },
  ],
  whyUs: [
    { title: "Sertifikalı Dağ Rehberleri", description: "İlk yardım ve dağ kurtarma eğitimli rehberlerle her adımda güvendesiniz." },
    { title: "Küçük Gruplar", description: "En fazla 16 kişilik gruplar; herkes rehberin yanında kendi temposunda yürür." },
    { title: "Eşya Taşıma Desteği", description: "Katır ve destek aracı sayesinde sırtınızda yalnızca günlük çantanız olur." },
    { title: "İz Bırakmama İlkesi", description: "Kamp alanlarını geldiğimizden daha temiz bırakır, çöplerimizi geri taşırız." },
    { title: "Hava ve Rota Takibi", description: "Hava durumuna göre güvenli alternatif rotalar önceden hazırdır." },
    { title: "Ekipman Kiralama", description: "Uyku tulumu, mat ve baton gibi ekipmanı programla birlikte kiralayabilirsiniz." },
  ],
  faq: [
    { question: "Trekking için ne kadar kondisyon gerekir?", answer: "Her tur sayfasında günlük mesafe ve yükseklik farkı yazılıdır. 'Hafif Rotalar' sedanter yaşam sürenler için bile uygundur." },
    { question: "Ekipmanı nereden temin ederim?", answer: "Bot, mont ve sırt çantası gibi kişisel ürünleri sizin getirmeniz gerekir; çadır, mat ve uyku tulumu kiralanabilir." },
  ],
  blogCategories: [
    { name: "Rota Rehberi", description: "Yürüyüş rotaları, mesafeler ve en iyi dönemler" },
    { name: "Ekipman & Hazırlık", description: "Doğru ekipman ve kondisyon önerileri" },
    { name: "Doğa Notları", description: "Rehberlerimizin doğadan notları" },
  ],
  tours: [KACKAR, LIKYA, ALADAGLAR, GOLLER, IHLARA],
  posts: [
    {
      slug: "trekking-botu-nasil-secilir",
      title: "Trekking Botu Nasıl Seçilir? 6 Kritik Nokta",
      excerpt: "Yanlış ayakkabı en iyi rotayı bile işkenceye çevirir. Bot seçerken bakmanız gerekenler.",
      cover: I.kackar,
      category: "Ekipman & Hazırlık",
      tags: ["Ekipman"],
      minutes: 4,
      daysAgo: 6,
      body:
        "Uzun yürüyüşlerde en önemli ekipman ayakkabınızdır. Doğru botu seçmek için şunlara bakın:\n\n1. **Bilek desteği:** Dik inişlerde bileği korur.\n2. **Taban yapısı:** Kaymaz, sert zeminde bile tutunan bir taban seçin.\n3. **Su geçirmezlik:** Karadeniz ve Toroslar'da yağış ani gelir.\n4. **Boy payı:** İnişte parmaklarınız ucuna çarpmamalı; yarım numara büyük deneyin.\n5. **Kullanım süresi:** Yeni botla ilk turunuza çıkmayın; en az 20 km eskitin.\n6. **Çorap uyumu:** Yün karışımlı, dikişsiz çorap su toplamayı azaltır.",
    },
    {
      slug: "kackarlarda-en-iyi-donem",
      title: "Kaçkarlarda En İyi Yürüyüş Dönemi Ne Zaman?",
      excerpt: "Temmuz mu, ağustos mu, eylül mü? Kaçkar rotasında mevsimlerin avantaj ve dezavantajları.",
      cover: I.ayder,
      category: "Rota Rehberi",
      tags: ["Kaçkarlar"],
      minutes: 3,
      daysAgo: 14,
      body:
        "Kaçkarlarda kar örtüsü haziran ortasına kadar kalabilir. Bu nedenle sezon fiilen **temmuz başından eylül sonuna** sürer.\n\n## Aylara göre\n\n- **Temmuz:** Çiçekler tam açık, yaylalar canlı; sis sık görülür.\n- **Ağustos:** En kararlı hava ve en yoğun dönem; yayla şenlikleri yapılır.\n- **Eylül:** Sakin patikalar, sonbahar renkleri; geceler soğuk.\n\nErken rezervasyon kontenjanı sınırlı olan bu rotada tarih seçimini erkenden yapmanızı öneririz.",
    },
    {
      slug: "likya-yolunda-ilk-kez-yuruyenler-icin-8-oneri",
      title: "Likya Yolu'nda İlk Kez Yürüyenler İçin 8 Öneri",
      excerpt: "Yaz sıcağı, su ihtiyacı ve patika işaretleri: Likya Yolu'na hazırlık için pratik bilgiler.",
      cover: L.lycianWay,
      category: "Ekipman & Hazırlık",
      tags: ["Likya Yolu"],
      minutes: 4,
      daysAgo: 21,
      body:
        "Likya Yolu kırmızı-beyaz işaretlerle kolayca takip edilir; yine de şu önerilere kulak verin:\n\n- Mayıs veya ekimde yürüyün, yaz sıcağında 40°C'ye çıkılır.\n- Günde en az 3 litre su taşıyın.\n- Şapka, güneş kremi ve güneş gözlüğü şart.\n- Patikada yalnız yürümeyin.\n- Yılan ve akrebe karşı bot giyin.\n- Küçük bir ilk yardım çantası taşıyın.\n- Telefonunuza çevrimdışı harita indirin.\n- Her gün erken başlayıp öğleden sonra yüzme molası planlayın.",
    },
    {
      slug: "aladaglarda-kamp-hayati",
      title: "Aladağlar'da Kamp Hayatı: Bir Günün Akışı",
      excerpt: "Sabah ocağından yıldızlı geceye, dağ kampında bir gün nasıl geçer?",
      cover: L.aladaglar,
      category: "Doğa Notları",
      tags: ["Aladağlar", "Kamp"],
      minutes: 3,
      daysAgo: 30,
      body:
        "Dağ kampında günün ritmi güneşle belirlenir. Tipik bir gün:\n\n- **06.30:** Çay ve kahvaltı\n- **07.30:** Yürüyüşe çıkış\n- **12.30:** Dere kenarında öğle molası\n- **16.00:** Kampa dönüş, dinlenme\n- **19.00:** Sıcak çorba ve ana yemek\n- **21.00:** Yıldız gözlemi\n\nKamp mutfağımız çorba, makarna ve pilavla enerji sağlar; vejetaryen ve glutensiz seçenekleri önceden bildirin.",
    },
    { ...KARMA_POSTS.find((p) => p.slug === "karadenizde-yayla-yuruyusu-ipuclari")!, category: "Rota Rehberi", tags: ["Kaçkarlar", "Yürüyüş"] },
  ],
  reviewPool: [
    { author: "Tolga V.", rating: 5, title: "Rehberimiz harikaydı", comment: "Rotanın her noktasını avucunun içi gibi biliyordu. Yorulduğumuzda tempoyu ayarladı, hava bozmadan önce bizi korunaklı noktaya aldı. Kendimi çok güvende hissettim.", verified: true, daysAgo: 10, reply: "Yorumunuz için teşekkürler Tolga Bey, bir sonraki rotada görüşmek üzere!" },
    { author: "Gamze R.", rating: 5, comment: "Kamp yemekleri beklediğimden çok iyiydi, sıcak çorba ve taze pilav yorgunluğu aldı. Manzara tarif edilemez.", verified: true, daysAgo: 28 },
    { author: "Barış N.", rating: 4, title: "Zor ama değdi", comment: "İkinci gün yükseliş sertti ama rehber sabırla beklettirdi. Zirve manzarası her şeye değdi. Ekipman listesi çok işimize yaradı.", verified: true, daysAgo: 45 },
    { author: "Nehir Ç.", rating: 5, comment: "İlk kez trekkinge katıldım, grup çok sıcakkanlıydı. Katırlarla eşya taşınması büyük rahatlıktı.", verified: true, daysAgo: 62 },
    { author: "Emre G.", rating: 4, comment: "Organizasyon sorunsuzdu, hava biraz yağışlıydı ama alternatif rotayı hemen devreye aldılar.", verified: false, daysAgo: 81 },
    { author: "Deniz L.", rating: 5, title: "Dağ kampında geçen en güzel hafta", comment: "Geceleri yıldızlar, sabahları sis, gün boyu yürüyüş. Tekrar katılacağım.", verified: true, daysAgo: 101 },
  ],
};
