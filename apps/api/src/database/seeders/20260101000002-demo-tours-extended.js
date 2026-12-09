"use strict";

const AGENCY_ID = "79fb8d6b-0fc7-4864-8d9d-3066ec5eb7d9";

const TOUR_IDS = {
  oludeniz: "7f219b68-89ee-4cc4-90d2-8382e9460249",
  uludag: "304870a8-ac3a-4199-be53-bc64981ff614",
  kemer: "b7f92a1b-16d4-49d7-adbc-fa7ea7e72fae",
  ayvalik: "247587f8-41ab-4d87-8376-1c27e4c3ec12",
  agridagi: "3c2002db-1c0a-4cc4-bdfc-9e9681ea5ca8",
  kackar: "cf36db70-9c28-4e5a-b832-4520ebf5fcf5",
  toros: "f3c5d76b-a75b-43f8-991e-0df41b5c5600",
  bursa: "ea936870-f693-4eb1-b7e9-c256cadd553c",
  efes: "4d32ede8-e1f8-476f-9592-659a9cf274ee",
  pamukkale: "987c4c27-7286-49cd-b726-a8aa4e869095",
};

function picsum(seed, size) {
  return `https://picsum.photos/seed/${seed}/${size || "1200/800"}`;
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Demo data ships a well-known login (see README). Never let it reach a
    // production database by accident: opt in explicitly if you really mean it.
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
      throw new Error("Demo seed refused in production. Set ALLOW_DEMO_SEED=true to override.");
    }
    const base = new Date("2026-10-09T09:00:00.000Z");
    const at = (minutes) => new Date(base.getTime() + minutes * 60000);

    await queryInterface.bulkInsert("tours", [
      {
        id: TOUR_IDS.oludeniz,
        acenta_id: AGENCY_ID,
        name: "Fethiye Ölüdeniz Yamaç Paraşütü Turu",
        slug: "fethiye-oludeniz-yamac-parasutu-turu",
        short_description: "Babadağ'dan Ölüdeniz'e nefes kesen bir yamaç paraşütü deneyimi.",
        description:
          "Türkiye'nin yamaç paraşütü başkenti Fethiye'de, Babadağ zirvesinden Ölüdeniz'in turkuaz sularına doğru unutulmaz bir uçuş. Profesyonel pilotlar eşliğinde, deneyim gerektirmeyen tandem uçuşlarla gökyüzünden eşsiz manzaranın tadını çıkarın.",
        location: "Muğla",
        category: "Doğa & Macera",
        price_per_person: 3200,
        currency: "TRY",
        duration_days: 1,
        capacity: 10,
        start_date: "2026-11-05",
        end_date: "2026-11-05",
        cover_image_url: picsum("oludeniz-1"),
        gallery_images: JSON.stringify([picsum("oludeniz-2", "800/800"), picsum("oludeniz-3", "800/800")]),
        included: "Babadağ'a transfer\nTandem yamaç paraşütü uçuşu\nProfesyonel pilot eşliği\nUçuş sertifikası\nGoPro video çekimi",
        excluded: "Ulaşım (şehir dışından)\nKişisel harcamalar\nYemek",
        itinerary:
          "1. Gün: Sabah Ölüdeniz'den Babadağ zirvesine transfer, kısa brifing, tandem uçuş ve iniş sonrası sertifika töreni",
        important_info:
          "Uçuşlar hava koşullarına bağlıdır. 100 kg üzeri misafirler için ek ücret uygulanabilir. Kalp rahatsızlığı olan misafirler katılamaz.",
        status: "published",
        created_at: at(0),
        updated_at: at(0),
      },
      {
        id: TOUR_IDS.uludag,
        acenta_id: AGENCY_ID,
        name: "Uludağ Kar ve Doğa Turu",
        slug: "uludag-kar-ve-doga-turu",
        short_description: "Uludağ'ın kar manzaralı zirvesinde kayak ve doğa yürüyüşü.",
        description:
          "Bursa'nın incisi Uludağ'da hem kayak hem de doğa yürüyüşü imkânı sunan iki günlük bir kaçamak. Teleferikle zirveye çıkış, konforlu dağ oteli konaklaması ve rehberli doğa yürüyüşleriyle dolu bir program.",
        location: "Bursa",
        category: "Doğa & Macera",
        price_per_person: 4800,
        currency: "TRY",
        duration_days: 2,
        capacity: 16,
        start_date: "2026-12-12",
        end_date: "2026-12-13",
        cover_image_url: picsum("uludag-1"),
        gallery_images: JSON.stringify([picsum("uludag-2", "800/800"), picsum("uludag-3", "800/800")]),
        included: "Konaklama (1 gece)\nTeleferik bileti\nKahvaltı\nRehberli doğa yürüyüşü",
        excluded: "Kayak ekipman kirası\nÖğle ve akşam yemekleri\nKişisel harcamalar",
        itinerary:
          "1. Gün: Bursa'dan Uludağ'a transfer, teleferikle zirveye çıkış, otele yerleşme\n2. Gün: Sabah doğa yürüyüşü, serbest zaman ve dönüş",
        important_info: "Kar kalınlığına bağlı olarak program değişebilir. Kışlık kıyafet ve bot önerilir.",
        status: "published",
        created_at: at(1),
        updated_at: at(1),
      },
      {
        id: TOUR_IDS.kemer,
        acenta_id: AGENCY_ID,
        name: "Antalya Kemer Yat Turu",
        slug: "antalya-kemer-yat-turu",
        short_description: "Kemer koylarında lüks yat ile gün batımı turu.",
        description:
          "Akdeniz'in berrak sularında Kemer'in saklı koylarını keşfeden konforlu bir yat turu. Yüzme molaları, öğle yemeği ve gün batımını izleyerek dönüş ile tam bir deniz keyfi.",
        location: "Antalya",
        category: "Deniz & Tekne",
        price_per_person: 2600,
        currency: "TRY",
        duration_days: 1,
        capacity: 20,
        start_date: "2026-11-18",
        end_date: "2026-11-18",
        cover_image_url: picsum("kemer-1"),
        gallery_images: JSON.stringify([picsum("kemer-2", "800/800"), picsum("kemer-3", "800/800")]),
        included: "Yat ile tur\nÖğle yemeği\nMeşrubatlar\nYüzme molaları",
        excluded: "Alkollü içecekler\nHavlu kirası\nKişisel harcamalar",
        itinerary:
          "1. Gün: Sabah limandan hareket, Kemer koylarında yüzme molaları, öğle yemeği, gün batımında limana dönüş",
        important_info:
          "Deniz koşullarına bağlı olarak rota değişebilir. Yüzme bilmeyen misafirler için can yeleği sağlanır.",
        status: "published",
        created_at: at(2),
        updated_at: at(2),
      },
      {
        id: TOUR_IDS.ayvalik,
        acenta_id: AGENCY_ID,
        name: "Ayvalık Cunda Tekne Turu",
        slug: "ayvalik-cunda-tekne-turu",
        short_description: "Cunda Adası ve çevresindeki koylarda keyifli bir tekne turu.",
        description:
          "Ege'nin zeytin kokulu kıyılarında, Cunda Adası'nın tarihi sokaklarını ve etrafındaki el değmemiş koyları keşfedin. Yerel lezzetler ve huzurlu bir deniz yolculuğu sizi bekliyor.",
        location: "Balıkesir",
        category: "Deniz & Tekne",
        price_per_person: 2100,
        currency: "TRY",
        duration_days: 1,
        capacity: 24,
        start_date: "2026-11-22",
        end_date: "2026-11-22",
        cover_image_url: picsum("ayvalik-1"),
        gallery_images: JSON.stringify([picsum("ayvalik-2", "800/800"), picsum("ayvalik-3", "800/800")]),
        included: "Tekne turu\nÖğle yemeği\nÇay/kahve ikramı",
        excluded: "Ulaşım\nKişisel harcamalar\nAlkollü içecekler",
        itinerary:
          "1. Gün: Ayvalık limanından hareket, Cunda Adası gezisi, koylarda yüzme molası, akşamüstü dönüş",
        important_info:
          "Pazartesi günleri tekne turu düzenlenmemektedir. Rezervasyonun en az 1 gün önceden yapılması gerekmektedir.",
        status: "published",
        created_at: at(3),
        updated_at: at(3),
      },
      {
        id: TOUR_IDS.agridagi,
        acenta_id: AGENCY_ID,
        name: "Ağrı Dağı Zirve Trekking",
        slug: "agri-dagi-zirve-trekking",
        short_description: "Türkiye'nin en yüksek zirvesine deneyimli rehberlerle tırmanış.",
        description:
          "5.137 metre yüksekliğindeki Ağrı Dağı'na, deneyimli dağcılık rehberleri eşliğinde çok günlük bir zirve tırmanışı. Fiziksel olarak zorlu ama bir o kadar ödüllendirici bu rota, dağcılık tutkunları için eşsiz bir deneyim sunuyor.",
        location: "Ağrı",
        category: "Trekking",
        price_per_person: 12500,
        currency: "TRY",
        duration_days: 5,
        capacity: 10,
        start_date: "2026-12-05",
        end_date: "2026-12-09",
        cover_image_url: picsum("agridagi-1"),
        gallery_images: JSON.stringify([picsum("agridagi-2", "800/800"), picsum("agridagi-3", "800/800")]),
        included:
          "Dağcılık rehberi\nKamp ekipmanları\nTüm öğünler (tırmanış süresince)\nKatır/taşıma desteği\nTırmanış izin belgeleri",
        excluded: "Kişisel tırmanış ekipmanı\nUlaşım (Ağrı iline kadar)\nSeyahat sigortası",
        itinerary:
          "1. Gün: Doğubayazıt'a varış ve ekipman kontrolü\n2. Gün: Base kampa yürüyüş\n3. Gün: Yüksek kampa aklimatizasyon yürüyüşü\n4. Gün: Zirve tırmanışı ve base kampa dönüş\n5. Gün: İniş ve Doğubayazıt'a dönüş",
        important_info:
          "İyi fiziksel kondisyon gereklidir. Önceden yüksek irtifa deneyimi önerilir. Hava koşullarına bağlı olarak program değişebilir.",
        status: "published",
        created_at: at(4),
        updated_at: at(4),
      },
      {
        id: TOUR_IDS.toros,
        acenta_id: AGENCY_ID,
        name: "Toros Dağları Doğa Yürüyüşü",
        slug: "toros-daglari-doga-yuruyusu",
        short_description: "Toros Dağları'nın el değmemiş vadilerinde keyifli bir doğa yürüyüşü.",
        description:
          "Akdeniz'in serin dağ havasında, kanyonlar ve şelalerle dolu Toros Dağları rotasında hafif tempolu bir doğa yürüyüşü. Her seviyeden katılımcıya uygun bu tur, doğa fotoğrafçılığı için de harika fırsatlar sunuyor.",
        location: "Mersin",
        category: "Trekking",
        price_per_person: 2900,
        currency: "TRY",
        duration_days: 2,
        capacity: 18,
        start_date: "2026-11-14",
        end_date: "2026-11-15",
        cover_image_url: picsum("toros-1"),
        gallery_images: JSON.stringify([picsum("toros-2", "800/800"), picsum("toros-3", "800/800")]),
        included: "Konaklama (1 gece)\nKahvaltı\nRehberlik hizmeti\nUlaşım (bölge içi)",
        excluded: "Öğle ve akşam yemekleri\nKişisel harcamalar",
        itinerary:
          "1. Gün: Mersin'den hareket, kanyon yürüyüşü ve şelale molası, pansiyona yerleşme\n2. Gün: Sabah yürüyüşü ve Mersin'e dönüş",
        important_info:
          "Yürüyüş rotası orta zorluktadır, temel kondisyon yeterlidir. Sağlam yürüyüş ayakkabısı önerilir.",
        status: "published",
        created_at: at(5),
        updated_at: at(5),
      },
      {
        id: TOUR_IDS.bursa,
        acenta_id: AGENCY_ID,
        name: "Bursa Tarihi Çarşılar Turu",
        slug: "bursa-tarihi-carsilar-turu",
        short_description: "Osmanlı'nın ilk başkentinde tarihi çarşılar ve Ulu Cami turu.",
        description:
          "Bursa'nın tarihi dokusunu Koza Han, Ulu Cami ve Kapalıçarşı'yı gezerek keşfedin. İpek ticaretinin izlerini taşıyan han ve çarşılarda yerel lezzetleri tatma fırsatı da bulacaksınız.",
        location: "Bursa",
        category: "Şehir Turu",
        price_per_person: 1400,
        currency: "TRY",
        duration_days: 1,
        capacity: 30,
        start_date: "2026-10-25",
        end_date: "2026-10-25",
        cover_image_url: picsum("bursa-1"),
        gallery_images: JSON.stringify([picsum("bursa-2", "800/800"), picsum("bursa-3", "800/800")]),
        included: "Rehberlik hizmeti\nMüze/han giriş ücretleri\nYerel lezzet tadımı",
        excluded: "Öğle yemeği\nUlaşım (şehirler arası)\nKişisel harcamalar",
        itinerary: "1. Gün: Ulu Cami ziyareti, Koza Han gezisi, Kapalıçarşı'da serbest zaman",
        important_info: "Cami ziyaretlerinde uygun kıyafet (omuz ve diz kapalı) rica olunur.",
        status: "published",
        created_at: at(6),
        updated_at: at(6),
      },
      {
        id: TOUR_IDS.efes,
        acenta_id: AGENCY_ID,
        name: "Efes Antik Kenti Turu",
        slug: "efes-antik-kenti-turu",
        short_description: "Antik dünyanın en iyi korunmuş kentinde tarihi bir yolculuk.",
        description:
          "Dünyanın yedi harikasından Artemis Tapınağı'na ev sahipliği yapan Efes Antik Kenti'nde, Celsus Kütüphanesi ve Büyük Tiyatro başta olmak üzere tarihin izlerini sürün. Uzman rehberler eşliğinde geçmişe yolculuk edin.",
        location: "İzmir",
        category: "Kültür & Tarih",
        price_per_person: 1800,
        currency: "TRY",
        duration_days: 1,
        capacity: 25,
        start_date: "2026-11-08",
        end_date: "2026-11-08",
        cover_image_url: picsum("efes-1"),
        gallery_images: JSON.stringify([picsum("efes-2", "800/800"), picsum("efes-3", "800/800")]),
        included: "Rehberlik hizmeti\nÖren yeri giriş ücreti\nUlaşım (İzmir içi)",
        excluded: "Öğle yemeği\nKişisel harcamalar",
        itinerary:
          "1. Gün: Efes Antik Kenti gezisi, Celsus Kütüphanesi ve Büyük Tiyatro ziyareti, Meryem Ana Evi'ne uğrama",
        important_info:
          "Yürüyüş ağırlıklı bir tur olduğundan rahat ayakkabı önerilir. Yaz aylarında güneş koruyucu kullanımı önemlidir.",
        status: "published",
        created_at: at(7),
        updated_at: at(7),
      },
      {
        id: TOUR_IDS.pamukkale,
        acenta_id: AGENCY_ID,
        name: "Pamukkale Hierapolis Turu",
        slug: "pamukkale-hierapolis-turu",
        short_description: "Beyaz travertenler ve antik Hierapolis kentinde büyüleyici bir gün.",
        description:
          "UNESCO Dünya Mirası Listesi'nde yer alan Pamukkale'nin beyaz travertenlerinde yürüyüş yapın, antik Hierapolis kentinin kalıntılarını gezin ve isterseniz Kleopatra Antik Havuzu'nda yüzme keyfi yaşayın.",
        location: "Denizli",
        category: "Kültür & Tarih",
        price_per_person: 2400,
        currency: "TRY",
        duration_days: 1,
        capacity: 28,
        start_date: "2026-11-01",
        end_date: "2026-11-01",
        cover_image_url: picsum("pamukkale-1"),
        gallery_images: JSON.stringify([picsum("pamukkale-2", "800/800"), picsum("pamukkale-3", "800/800")]),
        included: "Rehberlik hizmeti\nÖren yeri giriş ücreti\nUlaşım (Denizli içi)",
        excluded: "Kleopatra Havuzu giriş ücreti\nÖğle yemeği\nKişisel harcamalar",
        itinerary:
          "1. Gün: Travertenlerde yürüyüş, Hierapolis Antik Kenti gezisi, isteğe bağlı Kleopatra Havuzu molası",
        important_info:
          "Travertenlerde çıplak ayakla yürünmesi gerekmektedir, yanınızda bir havlu bulundurmanız önerilir.",
        status: "published",
        created_at: at(8),
        updated_at: at(8),
      },
      {
        id: TOUR_IDS.kackar,
        acenta_id: AGENCY_ID,
        name: "Kaçkar Dağları Trekking",
        slug: "kackar-daglari-trekking",
        short_description: "Yeşilin ve yaylaların arasında Kaçkar Dağları'nda çok günlük trekking.",
        description:
          "Karadeniz'in eşsiz doğasında, bulutların üzerindeki yaylalar ve buzul gölleriyle ünlü Kaçkar Dağları'nda unutulmaz bir trekking deneyimi. Her gün farklı bir yaylada konaklayarak bölgenin yerel kültürünü de yakından tanıma fırsatı.",
        location: "Rize",
        category: "Trekking",
        price_per_person: 7400,
        currency: "TRY",
        duration_days: 4,
        capacity: 14,
        start_date: "2026-11-28",
        end_date: "2026-12-01",
        cover_image_url: "/demo/kackar-hero.svg",
        gallery_images: JSON.stringify([picsum("kackar-2", "800/800"), picsum("kackar-3", "800/800")]),
        included: "Yayla evlerinde konaklama\nTüm öğünler\nDağ rehberi\nTaşıma desteği (katır)",
        excluded: "Ulaşım (Rize'ye kadar)\nKişisel ekipman\nSeyahat sigortası",
        itinerary:
          "1. Gün: Ayder Yaylası'na varış ve aklimatizasyon yürüyüşü\n2. Gün: Hazindak Yaylası'na trekking\n3. Gün: Buzul göllerine günübirlik yürüyüş\n4. Gün: Ayder'e dönüş ve veda",
        important_info:
          "Orta-ileri seviye fiziksel kondisyon gerektirir. Yaz aylarında bile geceler soğuk olabilir, katmanlı kıyafet önerilir.",
        status: "published",
        created_at: at(9),
        updated_at: at(9),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("tours", { id: Object.values(TOUR_IDS) });
  },
};
