import { TRIAL_DAYS } from "@turventa/shared";
import { companyField, type CompanyInfo } from "./legal";

/**
 * The text of Turventa's legal documents. Written as structured data so one
 * renderer shows them all, and so company details are filled in from a single
 * place (lib/legal.ts) instead of being repeated through the prose.
 *
 * These are working drafts prepared for the product: they describe what the
 * software actually does, but they are not legal advice and must be reviewed
 * by a lawyer (and the company details completed) before launch.
 */

export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  slug: string;
  title: string;
  description: string;
  intro: string;
  sections: LegalSection[];
}

const p = (text: string): LegalBlock => ({ type: "p", text });
const ul = (...items: string[]): LegalBlock => ({ type: "ul", items });
const table = (head: string[], ...rows: string[][]): LegalBlock => ({ type: "table", head, rows });

function identity(company: CompanyInfo) {
  const name = companyField(company.name, "Şirket unvanı");
  const address = companyField(company.address, "Şirket adresi");
  const email = companyField(company.email, "başvuru e-posta adresi");
  const mersis = company.mersis.trim() ? ` (MERSİS No: ${company.mersis.trim()})` : "";
  const city = companyField(company.city, "Şehir");
  return { name, address, email, mersis, city };
}

// ---------------------------------------------------------------------------

export function kvkkDocument(company: CompanyInfo): LegalDocument {
  const c = identity(company);
  return {
    slug: "kvkk",
    title: "KVKK Aydınlatma Metni",
    description: "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında Turventa'nın kişisel verilerinizi nasıl işlediği.",
    intro:
      "6698 sayılı Kişisel Verilerin Korunması Kanunu (\"KVKK\") m.10 ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, Turventa platformunu kullanan acente yetkilileri ve site ziyaretçileri için hazırlanmıştır.",
    sections: [
      {
        id: "veri-sorumlusu",
        title: "1. Veri sorumlusu",
        blocks: [
          p(`Kişisel verileriniz bakımından veri sorumlusu ${c.name}${c.mersis} ("Turventa")'dır.`),
          ul(`Adres: ${c.address}`, `İletişim ve başvuru e-posta adresi: ${c.email}`),
          p(
            "Önemli ayrım: Turventa'yı kullanan seyahat acentelerinin kendi müşterilerine ait veriler (rezervasyon yapan kişilerin bilgileri gibi) bakımından veri sorumlusu ilgili acentedir; Turventa bu verilerde acente adına hareket eden veri işleyendir. Bu verilere ilişkin başvurularınızı doğrudan ilgili acenteye iletmeniz gerekir (bkz. Veri İşleme Sözleşmesi)."
          ),
        ],
      },
      {
        id: "islenen-veriler",
        title: "2. İşlenen kişisel veriler",
        blocks: [
          table(
            ["Veri kategorisi", "Örnekler"],
            ["Kimlik", "Ad, soyad"],
            ["İletişim", "E-posta adresi, telefon numarası, adres (acente profilinde girdiğiniz hâliyle)"],
            ["Hesap ve güvenlik", "Şifrenizin geri döndürülemez özeti (şifrenin kendisi saklanmaz), oturum ve doğrulama kayıtları, son giriş zamanı, IP adresi, kullanılan tarayıcı bilgisi"],
            ["Acente ve ticari bilgiler", "Acente adı, adresi, iletişim bilgileri, seçilen plan ve abonelik durumu"],
            ["İşlem güvenliği ve kullanım kayıtları", "Sunucu ve hata kayıtları, yapılan işlemlerin kaydı (denetim kayıtları)"],
            ["Talep ve şikâyet", "Destek formu veya e-posta yoluyla ilettiğiniz mesajlar"],
            ["Hukuki işlem", "Kullanım Şartları ve Gizlilik Politikası'nı kabul ettiğiniz tarih ve metin sürümü"],
          ),
        ],
      },
      {
        id: "amaclar",
        title: "3. İşleme amaçları",
        blocks: [
          ul(
            "Üyeliğinizin oluşturulması, hesabınızın ve Turventa hizmetinin sunulması",
            "Kimlik doğrulama, hesap ve veri güvenliğinin sağlanması, yetkisiz erişimin önlenmesi",
            "Abonelik, plan ve (varsa) ödeme süreçlerinin yürütülmesi",
            "Destek taleplerinin ve şikâyetlerin yanıtlanması",
            "Hizmetle ilgili zorunlu bildirimlerin (şifre sıfırlama, e-posta doğrulama, abonelik süresi) iletilmesi",
            "Hizmetin sürekliliğinin, performansının ve kalitesinin izlenmesi, hataların giderilmesi",
            "Yasal yükümlülüklerin yerine getirilmesi, hukuki taleplerin yönetilmesi ve haklarımızın korunması"
          ),
        ],
      },
      {
        id: "hukuki-sebepler",
        title: "4. Hukuki sebepler",
        blocks: [
          p("Verileriniz KVKK m.5/2 kapsamında aşağıdaki hukuki sebeplere dayanılarak işlenir:"),
          ul(
            "Bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (m.5/2-c): üyelik ve hizmetin sunulması",
            "Hukuki yükümlülüğün yerine getirilmesi (m.5/2-ç): vergi, ticaret ve diğer mevzuattan doğan saklama ve bildirim yükümlülükleri",
            "Bir hakkın tesisi, kullanılması veya korunması (m.5/2-e)",
            "Meşru menfaat (m.5/2-f): bilgi güvenliği, dolandırıcılık ve kötüye kullanımın önlenmesi, hizmetin geliştirilmesi; temel hak ve özgürlüklerinize zarar vermemek kaydıyla"
          ),
          p("Açık rızanızı gerektiren bir işleme yapılacaksa bu rıza ayrıca ve yalnızca o amaçla istenir."),
        ],
      },
      {
        id: "aktarim",
        title: "5. Verilerin aktarılması",
        blocks: [
          p("Kişisel verileriniz satılmaz ve reklam amacıyla üçüncü kişilerle paylaşılmaz. Hizmetin sunulması için gerekli ölçüde şu alıcı gruplarına aktarılabilir:"),
          ul(
            "Barındırma ve altyapı hizmeti sağlayıcıları",
            "E-posta gönderim hizmeti sağlayıcıları (şifre sıfırlama, doğrulama ve bildirim e-postalarının iletilmesi için)",
            "Hata izleme ve güvenlik hizmeti sağlayıcıları",
            "Hukuk, mali müşavirlik ve denetim hizmeti alınan profesyoneller",
            "Yetkili kamu kurum ve kuruluşları (mevzuattan doğan talepler çerçevesinde)"
          ),
          p(
            "Bu sağlayıcıların bir kısmı yurt dışında bulunabilir. Bu durumda aktarım, KVKK m.9 ve ilgili düzenlemelerde öngörülen şartlara ve güvencelere uygun olarak yapılır."
          ),
        ],
      },
      {
        id: "toplama-yontemi",
        title: "6. Toplama yöntemi",
        blocks: [p("Verileriniz; kayıt ve profil formları, panel kullanımınız, destek formu ve e-posta yazışmaları aracılığıyla sizden doğrudan, ayrıca sunucu kayıtları gibi otomatik yollarla elektronik ortamda toplanır.")],
      },
      {
        id: "saklama",
        title: "7. Saklama süreleri",
        blocks: [
          p(
            "Verileriniz, işleme amacının gerektirdiği süre boyunca, yani hesabınız açık olduğu sürece saklanır. Hesabınızı silmeniz hâlinde verileriniz silinir; yalnızca mevzuatın saklamayı zorunlu kıldığı kayıtlar (örneğin vergi mevzuatı kapsamındaki belgeler) ilgili kanunda öngörülen süre boyunca ve yalnızca bu amaçla muhafaza edilir. Süre sonunda silinir, yok edilir veya anonim hâle getirilir."
          ),
        ],
      },
      {
        id: "haklariniz",
        title: "8. KVKK m.11 kapsamındaki haklarınız",
        blocks: [
          p("Veri sahibi olarak aşağıdaki haklara sahipsiniz:"),
          ul(
            "Kişisel verilerinizin işlenip işlenmediğini öğrenme",
            "İşlenmişse buna ilişkin bilgi talep etme",
            "İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme",
            "Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme",
            "Eksik veya yanlış işlenmişse düzeltilmesini isteme",
            "KVKK m.7 çerçevesinde silinmesini veya yok edilmesini isteme",
            "Düzeltme, silme ve yok edilme işlemlerinin aktarıldığı üçüncü kişilere bildirilmesini isteme",
            "İşlenen verilerin münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonuç doğmasına itiraz etme",
            "Kanuna aykırı işlenmesi sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme"
          ),
        ],
      },
      {
        id: "basvuru",
        title: "9. Başvuru yöntemi",
        blocks: [
          p(
            `Haklarınıza ilişkin taleplerinizi, kimliğinizi tespit edici bilgilerle birlikte yazılı olarak ${c.address} adresine veya ${c.email} e-posta adresine iletebilirsiniz. Başvurularınız, talebin niteliğine göre en geç otuz gün içinde ücretsiz olarak sonuçlandırılır; işlemin ayrıca bir maliyet gerektirmesi hâlinde Kişisel Verileri Koruma Kurulu'nca belirlenen tarifedeki ücret alınabilir.`
          ),
          p("Başvurunuza verilen yanıtı yetersiz bulmanız hâlinde Kişisel Verileri Koruma Kurulu'na şikâyette bulunma hakkınız saklıdır."),
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------------------

export function privacyDocument(company: CompanyInfo): LegalDocument {
  const c = identity(company);
  return {
    slug: "gizlilik",
    title: "Gizlilik Politikası",
    description: "Turventa'nın hangi bilgileri topladığı, nasıl kullandığı ve nasıl koruduğu.",
    intro: `Bu politika, ${c.name} ("Turventa") tarafından işletilen Turventa platformunu ve turventa web sitesini kullanırken bilgilerinizi nasıl topladığımızı, kullandığımızı ve koruduğumuzu açıklar. Kişisel verilerin işlenmesine ilişkin ayrıntılı bilgi için KVKK Aydınlatma Metni'ne bakınız.`,
    sections: [
      {
        id: "kapsam",
        title: "1. Kapsam",
        blocks: [
          p("Politika iki gruba hitap eder: (a) Turventa'ya üye olan seyahat acenteleri ve ekipleri, (b) Turventa'nın pazarlama sitesini ziyaret edenler."),
          p(
            "Turventa'yı kullanan acentelerin kendi web sitelerini ziyaret eden müşteriler, kendi bilgileri bakımından ilgili acentenin gizlilik ve aydınlatma metnine tabidir (acentenin sitesindeki \"Gizlilik ve KVKK\" bağlantısı). Bu verilerde Turventa, acente adına hareket eden hizmet sağlayıcıdır."
          ),
        ],
      },
      {
        id: "toplanan-bilgiler",
        title: "2. Topladığımız bilgiler",
        blocks: [
          ul(
            "Hesap bilgileri: ad, soyad, e-posta adresi, şifreniz (yalnızca geri döndürülemez özet olarak) ve kabul ettiğiniz metinlerin sürümü",
            "Acente bilgileri: acente adı, iletişim bilgileri, logo ve site içerikleri, tur, kampanya ve blog içerikleri",
            "Kullanım ve güvenlik kayıtları: giriş zamanları, IP adresi, hata kayıtları",
            "Destek yazışmaları: bize ilettiğiniz mesajlar",
            "Tarayıcı depolaması: oturumunuzu açık tutmak için gerekli minimum bilgi (bkz. Çerez Politikası)"
          ),
          p("Kredi kartı gibi ödeme aracı bilgilerinizi Turventa üzerinden toplamıyoruz."),
        ],
      },
      {
        id: "kullanim",
        title: "3. Bilgileri nasıl kullanırız",
        blocks: [
          ul(
            "Hesabınızı oluşturmak ve hizmeti çalıştırmak",
            "Şifre sıfırlama, e-posta doğrulama ve rezervasyon bildirimi gibi hizmetle ilgili e-postalar göndermek",
            "Hesabınızı ve acentenizin verilerini korumak, kötüye kullanımı önlemek",
            "Planınızın ve aboneliğinizin yönetimi, destek sağlamak",
            "Hizmetin kalitesini ve güvenilirliğini izlemek, hataları gidermek",
            "Yasal yükümlülüklere uymak"
          ),
          p("Bilgilerinizi satmayız. Açık izniniz olmadıkça pazarlama amaçlı ticari elektronik ileti göndermeyiz."),
        ],
      },
      {
        id: "paylasim",
        title: "4. Paylaşım",
        blocks: [
          p("Bilgileriniz yalnızca hizmeti sunmak için gerekli olduğu ölçüde barındırma, e-posta gönderimi ve hata izleme gibi hizmet sağlayıcılarla, yasal bir zorunluluk olduğunda yetkili kurumlarla ve haklarımızı korumak için gerektiğinde hukuki danışmanlarımızla paylaşılır. Ayrıntı için KVKK Aydınlatma Metni'nin \"Verilerin aktarılması\" bölümüne bakınız."),
        ],
      },
      {
        id: "guvenlik",
        title: "5. Güvenlik",
        blocks: [
          p("Bilgilerinizi korumak için makul teknik ve idari önlemler alırız:"),
          ul(
            "Şifreler tek yönlü şifreleme (özet) ile saklanır; kimse, Turventa çalışanları dahil, şifrenizi göremez",
            "Her acentenin verisi mantıksal olarak diğerlerinden ayrıdır; bir acente başka bir acentenin verisine erişemez",
            "Ekip üyelerine yalnızca yönetici tarafından verilen yetkiler kadar erişim tanınır",
            "Oturumlar, şifre değiştiğinde veya sıfırlandığında tüm cihazlarda kapatılır",
            "Giriş ve benzeri işlemlerde kaba kuvvet denemelerine karşı sınırlamalar uygulanır",
            "Hizmet şifreli bağlantı (HTTPS) üzerinden sunulur"
          ),
          p("Hiçbir sistem tamamen risksiz değildir; bir güvenlik ihlali olması hâlinde mevzuattaki bildirim yükümlülüklerimizi yerine getiririz."),
        ],
      },
      {
        id: "saklama",
        title: "6. Saklama ve silme",
        blocks: [
          p("Bilgileriniz hesabınız açık olduğu sürece saklanır. Plan sayfasındaki \"Hesabı sil\" seçeneğiyle hesabınızı ve acenteye ait tüm verileri kalıcı olarak silebilirsiniz; yasal saklama yükümlülüğü bulunan kayıtlar yalnızca gereken süre boyunca tutulur."),
        ],
      },
      {
        id: "haklar",
        title: "7. Haklarınız",
        blocks: [
          p(`Verilerinize erişme, düzeltme, silme ve KVKK'dan doğan diğer haklarınızı kullanmak için ${c.email} adresine yazabilirsiniz. Ayrıntılar KVKK Aydınlatma Metni'ndedir.`),
        ],
      },
      {
        id: "cocuklar",
        title: "8. Çocukların gizliliği",
        blocks: [p("Turventa, ticari amaçla seyahat acentesi işleten yetişkinlere yöneliktir ve 18 yaşın altındaki kişilerden bilerek bilgi toplamaz.")],
      },
      {
        id: "degisiklik",
        title: "9. Değişiklikler",
        blocks: [p("Bu politikayı güncelleyebiliriz. Önemli değişikliklerde sizi makul bir yolla bilgilendiririz; güncel sürüm her zaman bu sayfada yayımlanır ve sayfanın başındaki tarih değişir.")],
      },
      {
        id: "iletisim",
        title: "10. İletişim",
        blocks: [p(`${c.name} — ${c.address} — ${c.email}`)],
      },
    ],
  };
}

// ---------------------------------------------------------------------------

export function termsDocument(company: CompanyInfo): LegalDocument {
  const c = identity(company);
  return {
    slug: "kullanim-sartlari",
    title: "Kullanım Şartları",
    description: "Turventa platformunu kullanım koşulları: hesap, planlar, ücretler, sorumluluklar ve fesih.",
    intro: `Bu şartlar, ${c.name}${c.mersis} ("Turventa") ile Turventa'ya üye olan seyahat acentesi ("Acente") arasındaki üyelik ve hizmet sözleşmesidir. Kayıt sırasında kutuyu işaretleyerek veya hizmeti kullanarak şartları kabul etmiş olursunuz.`,
    sections: [
      {
        id: "hizmet",
        title: "1. Hizmetin tanımı",
        blocks: [
          p("Turventa, seyahat acentelerinin tur ve kalkış yönetimi, rezervasyon talebi alma, müşteri takibi, kampanya, blog ve markalı web sitesi gibi işlerini yönetebildiği bulut tabanlı bir yazılım hizmetidir."),
          p("Turventa bir teknoloji sağlayıcısıdır. Turların satışı, sunulması ve rezervasyon sözleşmeleri Acente ile Acente'nin müşterisi arasında kurulur; Turventa bu sözleşmelerin tarafı, tur organizatörü veya aracı değildir."),
        ],
      },
      {
        id: "hesap",
        title: "2. Hesap ve güvenlik",
        blocks: [
          ul(
            "Kayıt sırasında doğru ve güncel bilgi vermeyi kabul edersiniz. Hesabı oluşturan kişi, Acente'yi bağlama yetkisine sahip olduğunu beyan eder",
            "Şifrenizin ve oturumlarınızın güvenliğinden siz sorumlusunuz; yetkisiz kullanımdan haberdar olduğunuzda gecikmeden bize bildirin",
            "Ana yönetici, ekip kullanıcılarını ekler ve yetkilerini belirler; ekip kullanıcılarının eylemlerinden Acente sorumludur",
            "Hesabın yalnızca ticari faaliyet için, mevzuata uygun şekilde kullanılması gerekir"
          ),
        ],
      },
      {
        id: "planlar",
        title: "3. Planlar, ücretler ve ödeme",
        blocks: [
          ul(
            "Hizmet, tur, kullanıcı, kampanya ve blog yazısı sayısı ile bazı özellikler bakımından farklılaşan planlarla sunulur. Güncel plan içerikleri ve fiyatlar Fiyatlandırma sayfasında yer alır",
            `En uygun fiyatlı plan yeni üyelere ${TRIAL_DAYS} günlük ücretsiz deneme sunabilir; deneme süresi sonunda hizmetin devamı için ücretli bir plan gerekir`,
            "Fiyatlar Türk lirası cinsindendir ve aksi belirtilmedikçe vergiler hariçtir. Ücretlendirme şu an Turventa ekibi tarafından yürütülür; ödeme ve fatura bilgileri Acente'ye ayrıca bildirilir",
            "Özel alan adı özelliği olan planlarda alan adının kendisi (ör. acente.com) plan ücretine dahil değildir; alan adı kayıt şirketinde ayrıca ve yıllık olarak ücretlendirilir",
            "Plan değişikliği (yükseltme veya düşürme) Plan & Ödeme sayfasından yapılabilir. Daha küçük bir plana geçişte mevcut kullanım yeni planın sınırlarına sığmıyorsa geçiş yapılamaz; verileriniz bu nedenle silinmez",
            "Planlardaki ücret ve limitleri makul bir ön bildirimle değiştirebiliriz; değişiklik, mevcut ödenmiş dönem bitene kadar sizi etkilemez"
          ),
        ],
      },
      {
        id: "sure-sonu",
        title: "4. Abonelik süresinin sona ermesi",
        blocks: [
          p("Deneme veya abonelik süresi sona erdiğinde:"),
          ul(
            "Acente paneli salt okunur hâle gelir: verilerinizi görüntüleyebilir ve dışa aktarabilirsiniz, ancak ekleme ve düzenleme yapılamaz",
            "Acente'nin herkese açık web sitesi ve rezervasyon akışı yayından kalkar; ziyaretçilere acentenin iletişim bilgilerini içeren bir bilgilendirme sayfası gösterilir",
            "Verileriniz silinmeden saklanır; plan yenilendiğinde tüm özellikler yeniden açılır",
            "Hesabınızı dilediğiniz zaman Plan & Ödeme sayfasından silebilirsiniz"
          ),
        ],
      },
      {
        id: "kabul-edilebilir-kullanim",
        title: "5. Kabul edilebilir kullanım",
        blocks: [
          p("Aşağıdakiler yasaktır:"),
          ul(
            "Hukuka, genel ahlaka veya üçüncü kişilerin haklarına aykırı içerik yayımlamak; yanıltıcı fiyat veya tur bilgisi vermek",
            "Hizmetin güvenliğini veya performansını bozmaya yönelik girişimler; yetkisiz erişim, tersine mühendislik, otomatik toplu veri çekme",
            "Başka bir acentenin verisine erişmeye çalışmak",
            "Hizmeti yasa dışı faaliyetler, spam veya dolandırıcılık için kullanmak"
          ),
          p("Bu kuralların ihlali hâlinde hesabı uyarı yaparak veya yapmaksızın kısıtlama, askıya alma veya sonlandırma hakkımız saklıdır."),
        ],
      },
      {
        id: "icerik",
        title: "6. Acente içeriği ve yasal yükümlülükler",
        blocks: [
          ul(
            "Tur, fiyat, görsel, kampanya ve diğer içerikler Acente'ye aittir; bunların doğruluğundan ve hukuka uygunluğundan Acente sorumludur",
            "Acente, 1618 sayılı Seyahat Acentaları ve Seyahat Acentaları Birliği Kanunu başta olmak üzere turizm, tüketici ve ticaret mevzuatına uymakla, gerekli belge ve izinlere (ör. TÜRSAB üyeliği ve işletme belgesi) sahip olmakla yükümlüdür",
            "Acente, müşterileri için kişisel verilerin işlenmesinde veri sorumlusudur; Turventa bu verilerde veri işleyendir ve Veri İşleme Sözleşmesi uygulanır",
            "Acente, içeriklerini Turventa'da yayımlayabilmemiz için gerekli sınırlı kullanım hakkını bize verir"
          ),
        ],
      },
      {
        id: "fikri-mulkiyet",
        title: "7. Fikri mülkiyet",
        blocks: [p("Turventa yazılımı, arayüzü, tasarım şablonları ve markası Turventa'ya aittir. Size, üyelik süresince hizmeti kullanmanız için münhasır olmayan, devredilemez bir kullanım hakkı tanınır. Acente içeriğinin hakları Acente'de kalır.")],
      },
      {
        id: "hizmet-seviyesi",
        title: "8. Hizmet sürekliliği",
        blocks: [p("Hizmeti kesintisiz ve hatasız sunmak için çaba gösteririz; ancak bakım, güncelleme, üçüncü taraf altyapı sorunları veya mücbir sebeplerle geçici kesintiler yaşanabilir. Bakımları mümkün olduğunca önceden duyururuz.")],
      },
      {
        id: "sorumluluk",
        title: "9. Sorumluluğun sınırlandırılması",
        blocks: [
          p("Hizmet, mevcut hâliyle sunulur. Kanunen sınırlandırılamayan haller saklı kalmak kaydıyla:"),
          ul(
            "Turventa, Acente'nin müşterileriyle yaptığı satış ve rezervasyonlardan, turların gerçekleştirilmesinden ve içeriklerin doğruluğundan sorumlu değildir",
            "Dolaylı zararlar, kâr kaybı ve itibar kaybından sorumluluk kabul etmeyiz",
            "Turventa'nın toplam sorumluluğu, olayın gerçekleştiği tarihten önceki on iki ayda Acente'nin Turventa'ya ödediği ücretle sınırlıdır; ağır kusur ve kasıt hâlleri bu sınırın dışındadır"
          ),
        ],
      },
      {
        id: "fesih",
        title: "10. Fesih",
        blocks: [
          p("Acente, hesabını dilediği zaman silerek sözleşmeyi sonlandırabilir. Turventa, şartların ihlali veya yasal zorunluluk hâlinde hesabı askıya alabilir ya da sonlandırabilir. Fesih hâlinde, ödenmiş ve kullanılmamış dönem ücretlerinin iadesi mevzuata ve yapılan yazılı anlaşmaya göre belirlenir. Hesap silindiğinde veriler Gizlilik Politikası'nda belirtildiği şekilde silinir."),
        ],
      },
      {
        id: "degisiklik",
        title: "11. Şartlarda değişiklik",
        blocks: [p("Şartları güncelleyebiliriz. Önemli değişiklikleri makul bir süre önceden bildiririz; güncel sürüm bu sayfadadır. Değişiklikten sonra hizmeti kullanmaya devam etmeniz yeni şartları kabul ettiğiniz anlamına gelir.")],
      },
      {
        id: "hukuk",
        title: "12. Uygulanacak hukuk ve yetkili mahkeme",
        blocks: [p(`Bu sözleşmeye Türkiye Cumhuriyeti hukuku uygulanır. Uyuşmazlıklarda ${c.city} mahkemeleri ve icra daireleri yetkilidir.`)],
      },
      {
        id: "iletisim",
        title: "13. İletişim",
        blocks: [p(`${c.name} — ${c.address} — ${c.email}`)],
      },
    ],
  };
}

// ---------------------------------------------------------------------------

export function cookieDocument(company: CompanyInfo): LegalDocument {
  const c = identity(company);
  return {
    slug: "cerez-politikasi",
    title: "Çerez Politikası",
    description: "Turventa ve acente web sitelerinde tarayıcınızda hangi verilerin saklandığı ve tercihlerinizi nasıl yönetebileceğiniz.",
    intro:
      "Bu politika, Turventa platformu ve Turventa ile hazırlanan acente web siteleri tarayıcınızda çerez ve benzeri depolama teknolojilerini (tarayıcı yerel depolaması) nasıl kullandığını açıklar.",
    sections: [
      {
        id: "genel",
        title: "1. Neleri kullanıyoruz",
        blocks: [
          p("Üçüncü taraf reklam, profilleme veya sosyal medya takip çerezi kullanmıyoruz. Yalnızca hizmetin çalışması için gerekli olanları ve — onayınıza bağlı olarak — acente sitelerinde anonim ziyaret istatistiği için tek bir oturum numarasını kullanıyoruz."),
        ],
      },
      {
        id: "tablo",
        title: "2. Kullanılan kayıtlar",
        blocks: [
          table(
            ["Ad", "Tür", "Amaç", "Süre"],
            ["turventa_token", "Zorunlu", "Acente panelinde oturumunuzu açık tutar", "Çıkış yapana veya oturum süresi (7 gün) dolana kadar"],
            ["turventa_admin_token", "Zorunlu", "Platform yönetimi oturumu (yalnızca yetkili personel)", "Çıkış yapana veya oturum süresi dolana kadar"],
            ["turventa_customer_token:<acente>", "Zorunlu", "Acente sitesinde müşteri hesabı oturumunuzu açık tutar (acente başına ayrı)", "Çıkış yapana veya oturum süresi dolana kadar"],
            ["turventa_consent", "Zorunlu (tercih kaydı)", "Çerez tercihinizi hatırlar", "Siz değiştirene veya silene kadar"],
            ["turventa_analytics_session:<acente>", "İstatistik (onay gerekir)", "Acente sitesindeki ziyaretin hangi sayfalardan geçtiğini anonim olarak saymak için rastgele bir numara", "Siz silene veya tercihi geri çekene kadar"],
            ["tv_demo_theme, tv_demo_theme_<demo> (çerez), tv_demo_panel_seen", "Tercih", "Örnek (demo) acente sitelerinde seçtiğiniz tasarım ayarlarını ve bilgi panelini gördüğünüzü hatırlar (her demo için ayrı)", "24 saat / siz silene kadar"],
            ["tv_dashboard_demo (oturum belleği)", "Tercih", "Yönetim paneli demosunun bu sekmede açık olduğunu hatırlar; gerçek hesabınızdan bağımsızdır ve hiçbir veri göndermez", "Sekmeyi kapatana veya demodan çıkana kadar"]
          ),
          p("İstatistik amaçlı numara, kim olduğunuzu belirlemeye yaramaz; yalnızca aynı ziyaretçinin gezintisini sayıların doğru çıkması için birbirine bağlar."),
        ],
      },
      {
        id: "tercihler",
        title: "3. Tercihlerinizi yönetme",
        blocks: [
          p("Acente sitelerini ilk ziyaretinizde istatistik tercihi sorulur. Seçiminizi dilediğiniz zaman sitenin alt bölümündeki \"Çerez tercihleri\" bağlantısından değiştirebilirsiniz; istatistiği reddettiğinizde veya geri çektiğinizde oturum numarası silinir ve ziyaretiniz sayılmaz."),
          p("Ayrıca tarayıcınızın ayarlarından çerezleri ve site verilerini silebilir veya engelleyebilirsiniz. Zorunlu kayıtları engellemeniz hâlinde giriş yapma ve rezervasyon talebi gönderme gibi işlevler çalışmayabilir."),
        ],
      },
      {
        id: "hukuki",
        title: "4. Hukuki dayanak",
        blocks: [p("Zorunlu kayıtlar, hizmetin sunulması için sözleşmenin ifasına ve meşru menfaate; istatistik amaçlı kayıt ise açık rızanıza dayanır. Ayrıntılar için KVKK Aydınlatma Metni'ne bakınız.")],
      },
      {
        id: "iletisim",
        title: "5. İletişim",
        blocks: [p(`Sorularınız için: ${c.email}`)],
      },
    ],
  };
}

// ---------------------------------------------------------------------------

export function dpaDocument(company: CompanyInfo): LegalDocument {
  const c = identity(company);
  return {
    slug: "veri-isleme-sozlesmesi",
    title: "Veri İşleme Sözleşmesi",
    description: "Acentelerin müşteri verileri bakımından Turventa ile aralarındaki veri sorumlusu – veri işleyen ilişkisi.",
    intro: `Bu sözleşme, Kullanım Şartları'nın ekidir ve Acente ("Veri Sorumlusu") ile ${c.name}${c.mersis} ("Turventa" veya "Veri İşleyen") arasında, 6698 sayılı KVKK m.12 kapsamında akdedilmiş sayılır. Acente hesabı oluşturularak Kullanım Şartları kabul edildiğinde yürürlüğe girer.`,
    sections: [
      {
        id: "konu",
        title: "1. Konu ve kapsam",
        blocks: [
          p("Acente, Turventa üzerinde kendi müşterilerinin kişisel verilerini toplar ve işler (rezervasyon talebi veren, hesap oluşturan veya Acente tarafından kaydedilen kişiler). Bu verilerin işlenme amaç ve araçlarını Acente belirler; Turventa bunları yalnızca Acente adına ve Acente'nin talimatları doğrultusunda barındırır ve işler."),
        ],
      },
      {
        id: "veriler",
        title: "2. İşlenen veriler ve ilgili kişiler",
        blocks: [
          table(
            ["Konu", "İçerik"],
            ["İlgili kişiler", "Acente'nin müşterileri ve potansiyel müşterileri; Acente'nin ekip kullanıcıları"],
            ["Veri kategorileri", "Ad, soyad, e-posta, telefon; hesap bilgileri (şifre özeti); rezervasyon ve tur bilgileri, kişi sayısı, tutar, ödeme kayıtları, müşteri notları ve görev kayıtları; ziyaret istatistikleri (onaya bağlı)"],
            ["İşleme faaliyetleri", "Barındırma, depolama, listeleme, raporlama, e-posta bildirimi gönderme, silme"],
            ["Süre", "Acente hesabının açık olduğu süre; hesap silindiğinde veriler silinir"],
          ),
        ],
      },
      {
        id: "talimat",
        title: "3. Veri İşleyen'in yükümlülükleri",
        blocks: [
          ul(
            "Verileri yalnızca Acente'nin yazılı talimatları (Turventa'nın kullanımı ve ayarları bu talimatı oluşturur) ve hizmetin sunulması amacıyla işler; kendi amaçları için kullanmaz, satmaz veya başka amaçla paylaşmaz",
            "Verilere erişen personelin gizlilik yükümlülüğü altında olmasını sağlar",
            "KVKK m.12 uyarınca uygun teknik ve idari güvenlik tedbirlerini alır (erişim yetkilendirmesi, acentelerin verilerinin birbirinden ayrılması, şifrelerin özetlenerek saklanması, kayıt tutma, yedekleme ve erişim kontrolü gibi)",
            "Veri sahiplerinin KVKK m.11 başvurularının yanıtlanmasında Acente'ye makul ölçüde yardımcı olur; kendisine doğrudan gelen başvuruları Acente'ye yönlendirir",
            "Verilere ilişkin bir ihlali öğrendiğinde Acente'yi gecikmeksizin bilgilendirir; böylece Acente yükümlülüğü olan bildirimi Kurul'a ve ilgili kişilere zamanında yapabilir"
          ),
        ],
      },
      {
        id: "alt-isleyen",
        title: "4. Alt veri işleyenler",
        blocks: [
          p("Acente, hizmetin sunulması için Turventa'nın barındırma, e-posta gönderimi ve hata izleme gibi alanlarda alt veri işleyenlerden yararlanmasına genel olarak izin verir. Turventa, alt işleyenlerle bu sözleşmedekine eşdeğer koruma sağlayan yükümlülükler kararlaştırır ve onların faaliyetlerinden sorumludur. Alt işleyen listesi Acente'nin talebi üzerine iletilir; yurt dışına aktarımlar KVKK m.9'a uygun yapılır."),
        ],
      },
      {
        id: "acente",
        title: "5. Veri Sorumlusu'nun (Acente) yükümlülükleri",
        blocks: [
          ul(
            "Müşterilerine KVKK m.10 kapsamındaki aydınlatmayı yapmak, gerekli olduğunda açık rıza almak ve verileri hukuka uygun işlemek (Turventa, acente sitelerinde standart bir aydınlatma metni sunar; metnin Acente'nin faaliyetine uygunluğunu kontrol etmek Acente'nin sorumluluğundadır)",
            "Turventa'ya yalnızca işleme hakkı bulunan verileri yüklemek",
            "Kendi ekip kullanıcılarının yetkilerini ve şifre güvenliğini yönetmek",
            "Gerektiğinde VERBİS kaydı gibi kendi yükümlülüklerini yerine getirmek"
          ),
        ],
      },
      {
        id: "iade-silme",
        title: "6. Sözleşmenin sona ermesi: iade ve silme",
        blocks: [
          p("Hesap silindiğinde Acente'ye ait veriler kalıcı olarak silinir. Silmeden önce Acente verilerini panelden dışa aktarabilir. Mevzuatın saklamayı zorunlu kıldığı kayıtlar yalnızca gereken süre boyunca ve yalnızca bu amaçla tutulur. Süresi dolan abonelikte veriler, hesap silinene kadar salt okunur olarak saklanır."),
        ],
      },
      {
        id: "denetim",
        title: "7. Denetim ve bilgi",
        blocks: [p("Turventa, bu sözleşmedeki yükümlülüklere uyduğunu gösterecek bilgileri Acente'nin makul talebi üzerine sağlar ve makul bir ön bildirimle yapılacak denetimlere, hizmetin güvenliğini ve diğer müşterilerin verilerini tehlikeye atmamak kaydıyla katlanır.")],
      },
      {
        id: "sorumluluk",
        title: "8. Sorumluluk ve uygulanacak hukuk",
        blocks: [p(`Taraflar kendi yükümlülüklerini ihlalden sorumludur; sorumluluğun kapsamı ve sınırı Kullanım Şartları'ndaki hükümlere tabidir. Bu sözleşmeye Türkiye Cumhuriyeti hukuku uygulanır, yetkili mahkeme ${c.city} mahkemeleridir. İletişim: ${c.email}`)],
      },
    ],
  };
}

// ---------------------------------------------------------------------------

/** What a visitor of one agency's site is told about their data. The agency is the data controller. */
export interface AgencyNoticeInput {
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
}

export function agencyCustomerNotice(agency: AgencyNoticeInput, company: CompanyInfo): LegalDocument {
  const c = identity(company);
  const contact = [agency.address, agency.city].filter(Boolean).join(", ");
  const reach = [agency.phone, agency.email].filter(Boolean).join(" · ");
  return {
    slug: "gizlilik",
    title: "Gizlilik ve KVKK Aydınlatma Metni",
    description: `${agency.name} web sitesini kullanırken kişisel verilerinizin nasıl işlendiği.`,
    intro: `Bu metin, ${agency.name} web sitesini kullanırken (hesap oluşturma, rezervasyon talebi gönderme, iletişim) kişisel verilerinizin işlenmesine ilişkin olarak 6698 sayılı KVKK m.10 uyarınca hazırlanmıştır.`,
    sections: [
      {
        id: "veri-sorumlusu",
        title: "1. Veri sorumlusu",
        blocks: [
          p(`Verileriniz bakımından veri sorumlusu ${agency.name}'dır.`),
          ul(
            ...(contact ? [`Adres: ${contact}`] : []),
            ...(reach ? [`İletişim: ${reach}`] : []),
            ...(!contact && !reach ? ["İletişim bilgileri için sitedeki İletişim sayfasına bakınız."] : [])
          ),
          p(`Bu site, ${c.name} tarafından işletilen Turventa yazılımıyla çalışır. Turventa, verilerinizi yalnızca ${agency.name} adına ve onun talimatlarıyla barındıran ve işleyen veri işleyendir.`),
        ],
      },
      {
        id: "veriler",
        title: "2. İşlenen veriler",
        blocks: [
          ul(
            "Kimlik ve iletişim: ad, soyad, e-posta adresi, telefon numarası",
            "Hesap: şifrenizin geri döndürülemez özeti (şifrenin kendisi saklanmaz), favori turlarınız",
            "Rezervasyon: seçtiğiniz tur ve kalkış tarihi, kişi sayısı, tutar, indirim kodu, notlarınız, rezervasyon durumu ve ödeme kayıtları",
            "Ziyaret istatistikleri: yalnızca onay vermeniz hâlinde, hangi sayfaları gezdiğinize dair anonim kayıt (bkz. Çerez Politikası)"
          ),
        ],
      },
      {
        id: "amac",
        title: "3. Amaçlar ve hukuki sebepler",
        blocks: [
          table(
            ["Amaç", "Hukuki sebep (KVKK m.5)"],
            ["Hesabınızın oluşturulması ve yönetilmesi", "Sözleşmenin kurulması ve ifası (m.5/2-c)"],
            ["Rezervasyon talebinizin alınması, değerlendirilmesi ve yönetilmesi; size onay, iptal gibi bilgilendirmelerin yapılması", "Sözleşmenin kurulması ve ifası (m.5/2-c)"],
            ["Kampanya ve indirim kodlarının uygulanması", "Sözleşmenin ifası; meşru menfaat (m.5/2-f)"],
            ["Yasal yükümlülükler (muhasebe, turizm ve tüketici mevzuatı)", "Hukuki yükümlülük (m.5/2-ç)"],
            ["Hak taleplerinin ve uyuşmazlıkların yönetimi", "Hakkın tesisi, kullanılması veya korunması (m.5/2-e)"],
            ["Site ziyaret istatistikleri", "Açık rıza (m.5/1) — dilediğiniz zaman geri çekebilirsiniz"],
          ),
          p("Açık rızanız olmadan size pazarlama amaçlı ticari elektronik ileti gönderilmez."),
        ],
      },
      {
        id: "aktarim",
        title: "4. Aktarım",
        blocks: [
          p(`Verileriniz; sitenin çalışmasını sağlayan Turventa'ya (barındırma ve yazılım hizmeti), rezervasyonunuzun gerçekleştirilmesi için gerekli ölçüde ${agency.name}'nın hizmet aldığı otel, ulaşım ve benzeri hizmet sağlayıcılarına ve mevzuat gereği yetkili kamu kurumlarına aktarılabilir. Verileriniz satılmaz.`),
        ],
      },
      {
        id: "saklama",
        title: "5. Saklama",
        blocks: [p("Verileriniz hesabınız ve rezervasyon geçmişiniz için gerekli süre boyunca, ayrıca mevzuatta öngörülen saklama süreleri kadar tutulur; sürenin sonunda silinir veya anonim hâle getirilir.")],
      },
      {
        id: "haklar",
        title: "6. Haklarınız ve başvuru",
        blocks: [
          p("KVKK m.11 uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, amacını öğrenme, aktarıldığı kişileri bilme, düzeltilmesini veya silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz."),
          p(`Taleplerinizi ${agency.name}'ya ${reach || "sitedeki iletişim bilgilerinden"} yoluyla iletebilirsiniz. Başvurunuz en geç otuz gün içinde yanıtlanır; yanıtı yetersiz bulursanız Kişisel Verileri Koruma Kurulu'na şikâyet hakkınız saklıdır.`),
        ],
      },
    ],
  };
}

export function getPlatformDocuments(company: CompanyInfo): Record<string, LegalDocument> {
  const docs = [termsDocument(company), privacyDocument(company), kvkkDocument(company), cookieDocument(company), dpaDocument(company)];
  return Object.fromEntries(docs.map((doc) => [doc.slug, doc]));
}
