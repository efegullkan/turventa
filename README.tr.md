<div align="center">

<img src="docs/assets/banner.svg" alt="Turventa — modern seyahat acenteleri için işletim sistemi" width="100%" />

<br />

**Her seyahat acentesine kendi rezervasyon motorunu, CRM'ini, pazarlama araçlarını ve markalı web sitesini veren, production seviyesinde, çok kiracılı (multi-tenant) bir B2B SaaS.**

[![CI](https://github.com/efegullkan/turventa/actions/workflows/ci.yml/badge.svg)](https://github.com/efegullkan/turventa/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)

[English](README.md) · **Türkçe**

</div>

---

## Genel bakış

**Turventa**, profesyonel seyahat acenteleri için hepsi bir arada bir platformdur. Bir acente kayıt olup planını seçtiği anda şunlara sahip olur:

- turları, kalkış tarihlerini, rezervasyonları, müşterileri, kampanyaları ve ekibi yönettiği bir **yönetim paneli**,
- kendi markası, sayfaları, blogu ve online rezervasyonu olan bir **vitrin sitesi** (`/agency/<slug>`),
- yolcuların giriş yapıp rezervasyonlarını takip ettiği, favori ekleyip yorum bıraktığı bir **müşteri portalı**.

Bunların üzerinde acenteleri, abonelik paketlerini, teklifleri ve satış demolarını yöneten bir **platform yönetim paneli** bulunur.

Tümü tek bir **multi-tenant** sistem olarak kuruldu: tek kod tabanı ve tek veritabanı, acenteler arasında sıkı veri izolasyonu ile.

<img src="docs/assets/stats.svg" alt="~70 bin satır TypeScript · 397 otomatik API testi · 55 migration · 36 veri modeli · 82 sayfa · 21 REST API modülü" width="100%" />

## Özellikler

**🧭 Acente paneli:** Gün gün program oluşturucu ve kapasiteli kalkış tarihleriyle tur yönetimi, katı bir durum akışına sahip rezervasyonlar ve kısmi ödemeler, CRM (aktivite geçmişi, notlar, görevler), kampanya ve indirim kodları, raporlar, CSV dışa aktarım ve dönüşüm hunisi, modül bazlı yetkilerle ekip yönetimi, yorum moderasyonu, plan ve kullanım göstergeleri.

**🌐 Web Sitesi Stüdyosu ve vitrin:** Logo, renk, font ve tasarım yönü seçimi, sürükle-sırala bölümlerle ana sayfa oluşturucu, menü ve SEO ayarları, online rezervasyon, Markdown blog, canlı alan adı sorgulama (RDAP), KVKK ve çerez onayı.

**👤 Müşteri portalı:** Acente bazlı üyelik, hesabım sayfası, favoriler, rezervasyon takibi ve tur yorumları.

**🛠 Platform yönetimi:** Acenteler, depolama kotaları, paketler ve fiyatlar, abonelikler, teklif kodları, demo siteler, platform blogu ve tam **denetim kaydı (audit log)**.

## Mimari ve mühendislik

İstek akışı her zaman **routes → middleware → controllers → services → models** şeklindedir. İş kuralları servislerde yaşar. Tipler, planlar ve yetki modeli `packages/shared` içinde ortaktır.

Öne çıkan kararlar:

- **Tenant izolasyonu:** Her kayıt `acenta_id` taşır, her sorgu buna göre filtrelenir ve bunu ayrı bir test paketi doğrular.
- **Canlı yetkilendirme:** JWT yalnızca kimlik taşır. Rol, yetki ve askıya alınma durumu her istekte veritabanından okunur.
- **Oturum iptali:** Şifre değişince `tokenVersion` sayesinde tüm eski oturumlar düşer.
- **Tek kullanımlık tokenlar:** Veritabanında yalnızca SHA-256 özetleri saklanır ve token atomik olarak harcanır.
- **Güvenli yükleme:** Dosya türü magic-byte imzasıyla doğrulanır, SVG reddedilir ve her acentenin depolama kotası vardır.
- **Eşzamanlılık:** Son koltuk ve son indirim kullanımı `SELECT … FOR UPDATE` satır kilitleriyle korunur.
- **Para:** Tüm hesaplar kuruş cinsinden tam sayılarla yapılır.
- **Kötüye kullanım koruması:** Uç nokta bazlı rate limit, `helmet` ve sıkı CORS kullanılır.
- **Güvenli yapılandırma:** Production'da zayıf `JWT_SECRET` ile API hiç başlamaz.

Diyagramlar ve ayrıntılı tablo için [İngilizce README](README.md#architecture)'ye bakabilirsiniz.

## Hızlı başlangıç

```bash
git clone https://github.com/efegullkan/turventa.git
cd turventa
npm install

docker run --name turventa-postgres \
  -e POSTGRES_USER=turventa -e POSTGRES_PASSWORD=turventa -e POSTGRES_DB=turventa_dev \
  -p 5432:5432 -d postgres:16

cp .env.example .env
npm run migrate
npm run seed
npm run dev
```

- Web: http://localhost:3000, örnek verili panel: http://localhost:3000/dashboard-demo
- API: http://localhost:4000/api
- Yerel demo girişi: `demo@turventa.com` / `demo1234` (yalnızca yerel seed verisidir; seeder production'da çalışmayı reddeder)

## Testler

```bash
npm test          # 397 entegrasyon testi, gerçek PostgreSQL üzerinde
npm run typecheck
npm run lint
```

## Geliştirici

**[@efegullkan](https://github.com/efegullkan)** tarafından geliştirildi. **Freelance ve sözleşmeli projelere açığım.**

© 2026 @efegullkan. Tüm hakları saklıdır. Bkz. [LICENSE](LICENSE).
