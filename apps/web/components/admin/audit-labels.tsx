export const AUDIT_ACTION_LABELS_TR: Record<string, string> = {
  "agency.suspend": "bir acenteyi askıya aldı",
  "agency.activate": "bir acenteyi yeniden etkinleştirdi",
  "agency.delete": "bir acenteyi tüm verileriyle sildi",
  "package.create": "yeni bir paket oluşturdu",
  "package.update": "bir paketi güncelledi",
  "subscription.change_plan": "bir aboneliğin paketini değiştirdi",
  "subscription.change_status": "bir aboneliğin durumunu değiştirdi",
  "subscription.extend_period": "bir aboneliğin süresini uzattı",
  "subscription.change_trial": "bir aboneliğin deneme süresini değiştirdi",
  "subscription.renew": "bir aboneliğe süre ekledi",
  "subscription.set_end_date": "bir aboneliğin bitiş tarihini değiştirdi",
  "demo.create": "bir demo site oluşturdu",
  "demo.update": "bir demo siteyi güncelledi",
  "demo.delete": "bir demo siteyi sildi",
  "offer.create": "yeni bir teklif kodu oluşturdu",
  "offer.update": "bir teklif kodunu güncelledi",
  "subscription.set_offer": "bir acenteye özel fiyat tanımladı",
  "subscription.clear_offer": "bir acentenin özel fiyatını kaldırdı",
};

export const SUBSCRIPTION_STATUS_LABELS_TR: Record<string, string> = {
  trial: "Deneme",
  active: "Aktif",
  expired: "Süresi Dolmuş",
  cancelled: "İptal Edildi",
};
