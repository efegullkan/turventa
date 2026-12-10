<div align="center">

<img src="docs/assets/hero.svg" alt="Turventa — modern seyahat acenteleri için işletim sistemi" width="100%" />

<h3>Her seyahat acentesine kendi rezervasyon motorunu, CRM'ini, pazarlama araçlarını<br/>ve markalı web sitesini veren, production seviyesinde, multi-tenant bir B2B SaaS.</h3>

[![CI](https://github.com/efegullkan/turventa/actions/workflows/ci.yml/badge.svg)](https://github.com/efegullkan/turventa/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/API_testleri-397-17B26A?logo=vitest&logoColor=white)

[**Özellikler**](#-özellikler) &nbsp;·&nbsp; [**Rezervasyon akışı**](#-bir-rezervasyon-nasıl-işler) &nbsp;·&nbsp; [**Mimari**](#-mimari) &nbsp;·&nbsp; [**Güvenlik**](#-güvenlik) &nbsp;·&nbsp; [**Kurulum**](#-hızlı-başlangıç) &nbsp;·&nbsp; [**English**](README.md)

</div>

<img src="docs/assets/stats.svg" alt="~70 bin satır TypeScript · 397 otomatik API testi · 223 API endpoint · 55 migration · 36 veri modeli · 82 sayfa" width="100%" />

## 🎯 Neden Turventa?

<table>
<tr>
<td width="33%" valign="top">

#### Problem
Küçük ve orta ölçekli acenteler işlerini Excel, WhatsApp grupları ve güncelleyemedikleri bir web sitesiyle yürütüyor. Koltuklar çift satılıyor, ödemeler elle takip ediliyor, müşteriler ilk turdan sonra kayboluyor.

</td>
<td width="33%" valign="top">

#### Çözüm
Tüm iş tek platformda: turlar ve kalkış tarihleri, canlı kontenjan, rezervasyon ve ödemeler, müşteri CRM'i, kampanyalar, raporlar ve kendi kendine rezervasyon alan markalı bir web sitesi.

</td>
<td width="33%" valign="top">

#### İş modeli
Self-servis SaaS: kayıt, 14 günlük deneme, ardından aylık plan. Plan limitleri, özellik kapıları, teklif kodları ve depolama kotaları admin panelinden yönetilir.

</td>
</tr>
</table>

## ✨ Özellikler

<img src="docs/assets/feature-tour.svg" alt="Özellik turu: Website Studio, rezervasyon ve ödemeler, müşteri CRM'i, raporlar ve dönüşüm hunisi" width="100%" />

**🧭 Acente paneli:** Gün gün program oluşturucu ve kapasiteli kalkış tarihleriyle tur yönetimi, katı bir durum akışına sahip rezervasyonlar ve kısmi ödemeler, CRM (aktivite geçmişi, notlar, görevler), kampanya ve indirim kodları, raporlar, CSV dışa aktarım ve UTM kaynaklı dönüşüm hunisi, modül bazlı yetkilerle ekip yönetimi, yorum moderasyonu, plan ve kullanım göstergeleri.

**🌐 Website Studio ve vitrin:** Logo, renk, font ve tasarım yönü seçimi, 13 bölüm tipiyle sıralanabilir ana sayfa oluşturucu, menü ve SEO ayarları, online rezervasyon, Markdown blog, canlı alan adı sorgulama (RDAP), KVKK ve çerez onayı.

**👤 Müşteri portalı:** Acente bazlı üyelik, hesabım sayfası, favoriler, rezervasyon takibi ve tur yorumları.

**🛠 Platform yönetimi:** Acenteler, depolama kotaları, paketler ve fiyatlar, abonelikler, teklif kodları, satış demo siteleri, platform blogu ve tam **denetim kaydı (audit log)**.

<img src="docs/assets/onboarding.svg" alt="Onboarding: kayıt, işletme bilgileri, marka, web adresi, ilk tur, yayında" width="100%" />

## 🔄 Bir rezervasyon nasıl işler?

<img src="docs/assets/booking-flow.svg" alt="Vitrinde gezinme, talep, kilitli veritabanı işlemi, acenteye bildirim, acentenin yönetmesi" width="100%" />

Koltuk kapasitesi ve indirim kodu kullanımı tek bir veritabanı işlemi içinde `SELECT … FOR UPDATE` ile kilitlenir. Aynı istek tekrar gönderilirse idempotency anahtarı sayesinde ikinci bir rezervasyon oluşmaz. Ayrıntılı sıra diyagramı [İngilizce README](README.md#-how-a-booking-works)'de.

## 🏗 Mimari

İstek akışı her zaman **routes → middleware → controllers → services → models** şeklindedir. İş kuralları yalnızca servislerde yaşar. Tipler, planlar ve yetki modeli `packages/shared` içinde ortaktır, böylece arayüz ve API birbirinden kopamaz. Tek bir Next.js uygulaması tanıtım sitesini, acente panelini, acente vitrinlerini ve admin panelini birlikte sunar.

<img src="docs/assets/tenant-isolation.svg" alt="Üç acente tek veritabanını paylaşır; her istek kendi acenta_id'sine göre filtrelenir, başka acentenin kaydı 404 döner" width="100%" />

## 🔐 Güvenlik

<img src="docs/assets/security-layers.svg" alt="Yedi katman: başlıklar ve CORS, rate limit, JWT, canlı hesap kontrolü, yetkiler, plan kapıları, tenant'a göre filtrelenen servisler" width="100%" />

- **Tenant izolasyonu:** Her kayıt `acenta_id` taşır, her sorgu buna göre filtrelenir ve ayrı bir test paketi bunu doğrular.
- **Canlı yetkilendirme:** JWT yalnızca kimlik taşır. Rol, yetki ve askıya alınma durumu her istekte veritabanından okunur.
- **Oturum iptali:** Şifre değişince `tokenVersion` sayesinde tüm eski oturumlar düşer.
- **Tek kullanımlık tokenlar:** Veritabanında yalnızca SHA-256 özetleri saklanır ve token atomik olarak harcanır.
- **Güvenli yükleme:** Dosya türü magic-byte imzasıyla doğrulanır, SVG reddedilir ve her acentenin depolama kotası vardır.
- **Para:** Tüm hesaplar kuruş cinsinden tam sayılarla yapılır.
- **Güvenli yapılandırma:** Production'da zayıf `JWT_SECRET` ile API başlamaz, demo seeder çalışmaz.

Güvenlik politikası için: [SECURITY.md](SECURITY.md)

## 🚀 Hızlı başlangıç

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

| Ne | Nerede |
| --- | --- |
| Web (tanıtım, panel, vitrinler) | http://localhost:3000 |
| Örnek verili panel (hiçbir şey kaydedilmez) | http://localhost:3000/dashboard-demo |
| API | http://localhost:4000/api |
| Yerel demo girişi | `demo@turventa.com` / `demo1234` |

> Demo girişi yalnızca yerel veritabanında oluşur; seeder production'da çalışmayı reddeder.

## 🧪 Testler

```bash
npm run migrate && npm test   # 397 entegrasyon testi, gerçek PostgreSQL üzerinde
npm run typecheck
npm run lint
```

API modülleri, test paketleri, veri modeli ve yapılandırma tabloları için [İngilizce README](README.md)'ye bakabilirsiniz.

## 👋 Geliştirici

Ürün, UI/UX, frontend, backend, veritabanı ve deployment dahil uçtan uca **[@efegullkan](https://github.com/efegullkan)** tarafından tasarlanıp geliştirildi.

> 💼 **Freelance ve sözleşmeli projelere açığım.** SaaS ürünü, rezervasyon platformu, yönetim paneli ya da production'a hazır bir web uygulaması için [GitHub profilim](https://github.com/efegullkan) üzerinden ulaşabilirsiniz.

<div align="center">
<sub>© 2026 <a href="https://github.com/efegullkan">@efegullkan</a>. Tüm hakları saklıdır. Bkz. <a href="LICENSE">LICENSE</a>.</sub>
</div>
