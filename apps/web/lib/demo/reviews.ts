import { ALL_CATALOGS } from "./catalogs";
import type { PublicTourReviewDTO, TourRatingSummaryDTO, TourReviewsPageDTO } from "@turventa/shared";

/**
 * Sample reviews for the built-in showcase site, so visitors can see what a
 * tour page with ratings looks like. They are examples written for the demo
 * (the site says so), never shown on a real agency's page — real reviews
 * come from customers through the API.
 */

interface Sample {
  author: string;
  rating: number;
  title?: string;
  comment: string;
  verified: boolean;
  daysAgo: number;
  reply?: string;
}

const SAMPLES: Record<string, Sample[]> = {
  "kapadokya-balon-ve-vadiler-turu": [
    { author: "Ayşe K.", rating: 5, title: "Hayatımın en güzel sabahı", comment: "Balon turu sabah 5'te başladı, gün doğumunu gökyüzünde izlemek tarif edilemez. Rehberimiz çok ilgiliydi, vadi yürüyüşleri de planlandığı gibi geçti. Kesinlikle tavsiye ederim.", verified: true, daysAgo: 12, reply: "Güzel yorumunuz için çok teşekkür ederiz Ayşe Hanım, tekrar bekleriz!" },
    { author: "Mehmet T.", rating: 5, title: "Organizasyon kusursuzdu", comment: "Transferler, otel ve balon firması arasındaki koordinasyon çok iyiydi. Hiç beklemedik. Fiyat performans açısından da çok memnun kaldık.", verified: true, daysAgo: 31 },
    { author: "Selin D.", rating: 4, title: "Çok güzel, hava biraz değişkendi", comment: "İlk gün rüzgar nedeniyle balon uçuşu iptal oldu, ikinci gün uçtuk. Acente bizi hemen bilgilendirdi ve sorunsuz ertelendi. Manzara muhteşemdi.", verified: true, daysAgo: 58 },
    { author: "Burak Ö.", rating: 5, comment: "Eşimle yıl dönümü için gittik, otel mağara odası harikaydı. Programı rahat bir tempoda ilerlettiler.", verified: false, daysAgo: 90 },
  ],
  "pamukkale-ve-hierapolis-gunubirlik-turu": [
    { author: "Elif A.", rating: 5, title: "Günübirlik için ideal", comment: "Sabah erken çıkıp akşam döndük ama hiç yorulmadık. Travertenlerde yeterince vakit ayrıldı, antik havuz keyifliydi.", verified: true, daysAgo: 9 },
    { author: "Hasan Y.", rating: 4, comment: "Rehber çok bilgiliydi, Hierapolis hakkında ilginç şeyler öğrendik. Öğle yemeği biraz sıradandı ama genel olarak güzel bir tur.", verified: true, daysAgo: 40 },
    { author: "Zeynep B.", rating: 5, comment: "Çocuklarla gittik, herkes çok eğlendi. Saat planlaması çok iyiydi.", verified: false, daysAgo: 75 },
  ],
  "efes-antik-kenti-ve-sirince-turu": [
    { author: "Can M.", rating: 5, title: "Tarih tutkunları için", comment: "Efes'te rehberimiz her yapının hikayesini anlattı, Celsus Kütüphanesi'nde saatlerce kalabilirdim. Şirince'de şarap tadımı güzel bir kapanış oldu.", verified: true, daysAgo: 20, reply: "Teşekkür ederiz Can Bey, tadım programı için notunuzu ilettik." },
    { author: "Derya S.", rating: 4, comment: "Şirince biraz kalabalıktı ama köyün atmosferi çok güzel. Efes kısmı mükemmeldi.", verified: true, daysAgo: 66 },
  ],
  "istanbul-bogaz-ve-tarihi-yarimada-turu": [
    { author: "Murat K.", rating: 5, title: "Boğaz turu harikaydı", comment: "Tarihi yarımadayı yürüyerek gezmek ve ardından Boğaz'da tekne turu çok iyi düşünülmüş bir program. Rehberimiz çok güler yüzlüydü.", verified: true, daysAgo: 15 },
    { author: "Aylin P.", rating: 4, comment: "Ayasofya'da kuyruk uzundu ama organizasyon ekibi zamanı iyi yönetti.", verified: true, daysAgo: 44 },
    { author: "Okan E.", rating: 3, title: "İyi ama yoğun program", comment: "Program çok yoğun, bazı yerlerde daha fazla serbest zaman isterdim. Yine de rehber ve ulaşım gayet iyiydi.", verified: true, daysAgo: 83, reply: "Geri bildiriminiz için teşekkürler, serbest zaman sürelerini bir sonraki dönem gözden geçireceğiz." },
  ],
  "karadeniz-yaylalari-ve-uzungol-turu": [
    { author: "Gamze R.", rating: 5, title: "Doğa harika", comment: "Yaylalarda sis ve yeşil insanı alıp götürüyor. Uzungöl'de vakit geçirmek çok huzurluydu. Konaklama temiz ve sıcaktı.", verified: true, daysAgo: 27 },
    { author: "Tolga V.", rating: 5, comment: "Fotoğraf çekmeyi sevenler için birebir. Sürücümüz de çok tecrübeliydi, dar yollarda bile kendimizi güvende hissettik.", verified: true, daysAgo: 61 },
  ],
  "likya-yolu-ve-kas-tekne-turu": [
    { author: "Nehir Ç.", rating: 5, title: "Kaş'ı çok sevdik", comment: "Tekne turunda koylarda yüzmek, Kaleköy'e gitmek müthişti. Likya yolunda kısa bir bölüm yürüdük, zorlayıcı değildi.", verified: true, daysAgo: 18 },
    { author: "Emre G.", rating: 4, comment: "Güzel bir tatildi. Denizin tadını çıkardık, kaptan çok yardımseverdi.", verified: false, daysAgo: 52 },
  ],
  "mardin-ve-gobeklitepe-kultur-rotasi": [
    { author: "Fatma H.", rating: 5, title: "Unutulmaz bir kültür rotası", comment: "Göbeklitepe'yi görmek insanın bakış açısını değiştiriyor. Mardin'in taş sokakları ve yerel lezzetler ise ayrı bir güzellik. Rehberimiz çok donanımlıydı.", verified: true, daysAgo: 35 },
    { author: "Kemal A.", rating: 5, comment: "Yoğun ama değen bir program. Konaklama Mardin'de tarihi bir konaktı, çok keyifliydi.", verified: true, daysAgo: 70 },
    { author: "Sibel U.", rating: 4, comment: "Yollar uzun, ama araç konforluydu ve molalar yeterliydi.", verified: true, daysAgo: 101 },
  ],
  "bodrum-gulet-mavi-tur": [
    { author: "Deniz L.", rating: 5, title: "Gulet turu rüya gibi", comment: "Tam pansiyon yemekler çok lezzetliydi, mürettebat sıcakkanlıydı. Her akşam farklı bir koyda demirledik. Arkadaş grubumuzla çok eğlendik.", verified: true, daysAgo: 22 },
    { author: "Barış N.", rating: 4, comment: "Kamaralar küçük ama temiz. Üst güvertede geçen vakit her şeye değdi.", verified: true, daysAgo: 49 },
  ],
};

/** Tours of the generated catalogs show a rotation of their category's review pool. */
function samplesFor(slug: string): Sample[] {
  if (SAMPLES[slug]) return SAMPLES[slug];
  for (const catalog of ALL_CATALOGS) {
    const index = catalog.tours.findIndex((tour) => tour.slug === slug);
    const pool = catalog.reviewPool;
    if (index < 0 || pool.length < 5) continue;
    return [0, 2, 4].map((step, position) => {
      const sample = pool[(index * 2 + step) % pool.length];
      return { ...sample, daysAgo: sample.daysAgo + index * 3 + position * 5 };
    });
  }
  return [];
}

function build(slug: string): PublicTourReviewDTO[] {
  const now = Date.now();
  return samplesFor(slug).map((sample, index) => ({
    id: `demo-review-${slug}-${index}`,
    rating: sample.rating,
    title: sample.title ?? null,
    comment: sample.comment,
    authorName: sample.author,
    verifiedBooking: sample.verified,
    agencyReply: sample.reply ?? null,
    agencyRepliedAt: sample.reply ? new Date(now - Math.max(sample.daysAgo - 2, 0) * 86_400_000).toISOString() : null,
    createdAt: new Date(now - sample.daysAgo * 86_400_000).toISOString(),
  }));
}

export function getDemoRatingSummary(slug: string): TourRatingSummaryDTO {
  const reviews = build(slug);
  const distribution: TourRatingSummaryDTO["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const review of reviews) {
    distribution[review.rating as 1 | 2 | 3 | 4 | 5] += 1;
    sum += review.rating;
  }
  return {
    average: reviews.length > 0 ? Math.round((sum / reviews.length) * 10) / 10 : null,
    count: reviews.length,
    distribution,
  };
}

export function getDemoReviewsPage(slug: string): TourReviewsPageDTO {
  const items = build(slug);
  return { summary: getDemoRatingSummary(slug), items, page: 1, pageSize: Math.max(items.length, 10), total: items.length };
}
