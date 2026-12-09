"use strict";

const bcrypt = require("bcryptjs");

const AGENCY_ID = "79fb8d6b-0fc7-4864-8d9d-3066ec5eb7d9";
const USER_ID = "97298a51-2567-43db-bb47-f1159266fc98";

const TOUR_IDS = {
  balloon: "8da4a4f6-330b-48c7-ba63-d1c91ee34835",
  boat: "f1fb0c7f-a1c2-41c3-b52a-99f2f8d9b1e4",
  highlands: "e5f5e849-3741-4558-a174-06e22b6c998a",
  trekking: "989bff17-a4bd-470e-9993-4f6864780447",
  bosphorus: "cd7fcafe-890a-4d9d-aa13-9bb6cc89f6ea",
};

const CUSTOMER_IDS = {
  elif: "be7a9cc6-2648-4a32-bb4c-83df96f55a79",
  mert: "3f9c2813-361e-4a36-b750-c7fdcebc4134",
  zeynep: "fd780d10-e839-42f3-a518-2e51c1a404c6",
  can: "c4f7c8ca-9350-4dd4-9132-2f3ede82c894",
  ayse: "ff4b2d86-facc-49e0-85d1-f4cd857a4370",
};

const BOOKING_IDS = [
  "57ace2c4-de5a-4f12-953a-d34ff2c7069b",
  "918ef67f-b428-4894-979f-d23347702292",
  "580ff585-032b-469e-9740-82c5481782f7",
  "23fe4357-45d0-45aa-b76f-b1ed66f4ee62",
  "444c4fbe-f592-4ba0-a7fe-c3c3795ad650",
];

const DEMO_PASSWORD = "demo1234";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Demo data ships a well-known login (see README). Never let it reach a
    // production database by accident: opt in explicitly if you really mean it.
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
      throw new Error("Demo seed refused in production. Set ALLOW_DEMO_SEED=true to override.");
    }
    const now = new Date();
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    await queryInterface.bulkInsert("agencies", [
      {
        id: AGENCY_ID,
        name: "Demo Seyahat Acentesi",
        slug: "demo-seyahat-acentesi",
        logo_url: null,
        primary_color: "#4F6BFF",
        secondary_color: "#172554",
        description:
          "15 yılı aşkın deneyimimizle Türkiye'nin dört bir yanında unutulmaz seyahat deneyimleri sunuyoruz. Küçük gruplar, profesyonel rehberler ve özenle planlanmış rotalarla yanınızdayız.",
        phone: "0850 123 45 67",
        email: "info@demoseyahat.com",
        address: "Cumhuriyet Mah. Atatürk Cad. No:12, Kadıköy / İstanbul",
        instagram_url: "https://instagram.com/demoseyahat",
        facebook_url: "https://facebook.com/demoseyahat",
        website_url: null,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert("users", [
      {
        id: USER_ID,
        acenta_id: AGENCY_ID,
        first_name: "Efe",
        last_name: "Gülkan",
        email: "demo@turventa.com",
        password_hash: passwordHash,
        role: "admin",
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert("tours", [
      {
        id: TOUR_IDS.balloon,
        acenta_id: AGENCY_ID,
        name: "Kapadokya Balon Turu",
        slug: "kapadokya-balon-turu",
        short_description: "Gün doğumunda sıcak hava balonuyla eşsiz bir manzara.",
        description:
          "Nevşehir'in büyülü vadilerinde gün doğumunda sıcak hava balonu deneyimi. Konaklama, transfer ve profesyonel rehberlik dahildir.",
        location: "Nevşehir",
        category: "Doğa & Macera",
        price_per_person: 4200,
        currency: "TRY",
        duration_days: 3,
        capacity: 24,
        start_date: "2026-11-02",
        end_date: "2026-11-05",
        cover_image_url: "https://picsum.photos/seed/kapadokya-balon/1200/800",
        gallery_images: [
          "https://picsum.photos/seed/kapadokya-2/800/800",
          "https://picsum.photos/seed/kapadokya-3/800/800",
          "https://picsum.photos/seed/kapadokya-4/800/800",
        ],
        included: "Konaklama (2 gece)\nGünlük kahvaltı\nBalon turu ve sertifika\nHavalimanı transferi\nProfesyonel rehberlik",
        excluded: "Uçak bileti\nÖğle ve akşam yemekleri\nKişisel harcamalar\nSeyahat sigortası",
        itinerary:
          "1. Gün: Nevşehir'e varış, otele yerleşme ve Ürgüp çevre turu\n2. Gün: Gün doğumunda balon turu, ardından Göreme Açık Hava Müzesi ziyareti\n3. Gün: Kahvaltı sonrası havalimanına transfer ve dönüş",
        important_info:
          "Balon turu hava koşullarına bağlı olarak iptal edilebilir. 6 yaş altı çocuklar balon turuna katılamaz. Rahat ayakkabı ve mevsime uygun kıyafet önerilir.",
        status: "published",
        created_at: now,
        updated_at: now,
      },
      {
        id: TOUR_IDS.boat,
        acenta_id: AGENCY_ID,
        name: "Ege Kıyıları Tekne Turu",
        slug: "ege-kiyilari-tekne-turu",
        short_description: "Bodrum'dan Fethiye'ye koyları keşfeden tekne rotası.",
        description:
          "Ege'nin en güzel koylarını tekneyle keşfedin. Tam pansiyon, kaptan ve mürettebat dahildir.",
        location: "Muğla",
        category: "Deniz & Tekne",
        price_per_person: 6800,
        currency: "TRY",
        duration_days: 7,
        capacity: 16,
        start_date: "2026-11-10",
        end_date: "2026-11-17",
        cover_image_url: "https://picsum.photos/seed/ege-tekne/1200/800",
        gallery_images: [
          "https://picsum.photos/seed/ege-2/800/800",
          "https://picsum.photos/seed/ege-3/800/800",
        ],
        included: "Tekne konaklaması (6 gece)\nTam pansiyon yemek\nKaptan ve mürettebat\nYakıt ve liman ücretleri",
        excluded: "Uçak bileti\nİçecekler\nKişisel harcamalar",
        itinerary:
          "1. Gün: Bodrum'dan hareket, Karaada koyunda yüzme molası\n2-6. Gün: Gökova ve Datça koylarında günlük duraklar\n7. Gün: Fethiye'de tekneden iniş",
        important_info:
          "Deniz tutması olan misafirlerin ilaç bulundurması önerilir. Yüzme bilmeyen misafirler için can yeleği sağlanır.",
        status: "published",
        created_at: now,
        updated_at: now,
      },
      {
        id: TOUR_IDS.highlands,
        acenta_id: AGENCY_ID,
        name: "Karadeniz Yaylaları",
        slug: "karadeniz-yaylalari",
        short_description: "Yeşilin binbir tonunda yayla ve şelale rotası.",
        description: "Rize'nin yaylalarında doğa yürüyüşü, yerel mutfak ve konaklama dahildir.",
        location: "Rize",
        category: "Doğa & Macera",
        price_per_person: 3600,
        currency: "TRY",
        duration_days: 4,
        capacity: 20,
        start_date: "2026-11-15",
        end_date: "2026-11-19",
        cover_image_url: null,
        status: "draft",
        created_at: now,
        updated_at: now,
      },
      {
        id: TOUR_IDS.trekking,
        acenta_id: AGENCY_ID,
        name: "Likya Yolu Trekking",
        slug: "likya-yolu-trekking",
        short_description: "Antik rotalarda çok günlük yürüyüş deneyimi.",
        description: "Likya Yolu'nun en etkileyici bölümünde rehberli, çok günlük trekking programı.",
        location: "Antalya",
        category: "Trekking",
        price_per_person: 5100,
        currency: "TRY",
        duration_days: 6,
        capacity: 12,
        start_date: "2026-12-01",
        end_date: "2026-12-07",
        cover_image_url: null,
        status: "inactive",
        created_at: now,
        updated_at: now,
      },
      {
        id: TOUR_IDS.bosphorus,
        acenta_id: AGENCY_ID,
        name: "İstanbul Boğaz Turu",
        slug: "istanbul-bogaz-turu",
        short_description: "Tarihi yarımadadan Boğaz'a eşsiz bir gün turu.",
        description: "İstanbul'un tarihi yarımadasından başlayıp Boğaz'da tekne turuyla devam eden bir günlük rota.",
        location: "İstanbul",
        category: "Şehir Turu",
        price_per_person: 1800,
        currency: "TRY",
        duration_days: 1,
        capacity: 40,
        start_date: "2026-10-20",
        end_date: "2026-10-20",
        cover_image_url: "https://picsum.photos/seed/istanbul-bogaz/1200/800",
        included: "Boğaz tekne turu\nRehberlik hizmeti\nİkram (çay/kahve)",
        excluded: "Öğle yemeği\nMüze giriş ücretleri",
        itinerary:
          "1. Gün: Sultanahmet ve Topkapı Sarayı gezisi, ardından öğleden sonra Boğaz tekne turu",
        important_info: "Tur, hava koşullarına bağlı olarak saat değişikliği gösterebilir.",
        status: "published",
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert("customers", [
      {
        id: CUSTOMER_IDS.elif,
        acenta_id: AGENCY_ID,
        first_name: "Elif",
        last_name: "Yıldız",
        email: "elif.yildiz@example.com",
        phone: "0532 111 22 33",
        created_at: now,
        updated_at: now,
      },
      {
        id: CUSTOMER_IDS.mert,
        acenta_id: AGENCY_ID,
        first_name: "Mert",
        last_name: "Kaya",
        email: "mert.kaya@example.com",
        phone: "0533 222 33 44",
        created_at: now,
        updated_at: now,
      },
      {
        id: CUSTOMER_IDS.zeynep,
        acenta_id: AGENCY_ID,
        first_name: "Zeynep",
        last_name: "Arslan",
        email: "zeynep.arslan@example.com",
        phone: "0534 333 44 55",
        created_at: now,
        updated_at: now,
      },
      {
        id: CUSTOMER_IDS.can,
        acenta_id: AGENCY_ID,
        first_name: "Can",
        last_name: "Demir",
        email: "can.demir@example.com",
        phone: "0535 444 55 66",
        created_at: now,
        updated_at: now,
      },
      {
        id: CUSTOMER_IDS.ayse,
        acenta_id: AGENCY_ID,
        first_name: "Ayşe",
        last_name: "Korkmaz",
        email: "ayse.korkmaz@example.com",
        phone: "0536 555 66 77",
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert("bookings", [
      {
        id: BOOKING_IDS[0],
        acenta_id: AGENCY_ID,
        tour_id: TOUR_IDS.balloon,
        customer_id: CUSTOMER_IDS.elif,
        status: "confirmed",
        participant_count: 2,
        total_price: 12400,
        currency: "TRY",
        created_at: now,
        updated_at: now,
      },
      {
        id: BOOKING_IDS[1],
        acenta_id: AGENCY_ID,
        tour_id: TOUR_IDS.boat,
        customer_id: CUSTOMER_IDS.mert,
        status: "pending",
        participant_count: 2,
        total_price: 8600,
        currency: "TRY",
        created_at: now,
        updated_at: now,
      },
      {
        id: BOOKING_IDS[2],
        acenta_id: AGENCY_ID,
        tour_id: TOUR_IDS.highlands,
        customer_id: CUSTOMER_IDS.zeynep,
        status: "confirmed",
        participant_count: 4,
        total_price: 15200,
        currency: "TRY",
        created_at: now,
        updated_at: now,
      },
      {
        id: BOOKING_IDS[3],
        acenta_id: AGENCY_ID,
        tour_id: TOUR_IDS.trekking,
        customer_id: CUSTOMER_IDS.can,
        status: "cancelled",
        participant_count: 2,
        total_price: 9400,
        currency: "TRY",
        created_at: now,
        updated_at: now,
      },
      {
        id: BOOKING_IDS[4],
        acenta_id: AGENCY_ID,
        tour_id: TOUR_IDS.bosphorus,
        customer_id: CUSTOMER_IDS.ayse,
        status: "confirmed",
        participant_count: 3,
        total_price: 5200,
        currency: "TRY",
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("bookings", { id: BOOKING_IDS });
    await queryInterface.bulkDelete("customers", { id: Object.values(CUSTOMER_IDS) });
    await queryInterface.bulkDelete("tours", { id: Object.values(TOUR_IDS) });
    await queryInterface.bulkDelete("users", { id: USER_ID });
    await queryInterface.bulkDelete("agencies", { id: AGENCY_ID });
  },
};
