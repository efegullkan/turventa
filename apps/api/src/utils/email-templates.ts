import { env } from "../config/env";
import type { MailMessage } from "../services/mailer.service";

const BRAND = "#4F6BFF";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string);
}

interface Layout {
  heading: string;
  /** Plain paragraphs, already safe text. */
  paragraphs: string[];
  button?: { label: string; url: string };
  /** Small print under the button. */
  footnote?: string;
  /** Key/value rows shown as a summary box. */
  details?: Array<[string, string]>;
}

/** One wrapper for every email so they look the same. Returns html + text. */
function render(layout: Layout): { html: string; text: string } {
  const paragraphs = layout.paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#344054">${escapeHtml(p)}</p>`).join("");
  const details = layout.details?.length
    ? `<table role="presentation" style="width:100%;margin:6px 0 18px;border-collapse:collapse;background:#F8FAFC;border-radius:10px">${layout.details
        .map(
          ([label, value]) =>
            `<tr><td style="padding:9px 14px;font-size:13px;color:#667085;width:42%">${escapeHtml(label)}</td><td style="padding:9px 14px;font-size:14px;color:#101828;font-weight:600">${escapeHtml(value)}</td></tr>`
        )
        .join("")}</table>`
    : "";
  const button = layout.button
    ? `<p style="margin:22px 0"><a href="${escapeHtml(layout.button.url)}" style="display:inline-block;background:${BRAND};color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 24px;border-radius:10px">${escapeHtml(layout.button.label)}</a></p>`
    : "";
  const footnote = layout.footnote ? `<p style="margin:0;font-size:13px;line-height:1.5;color:#667085">${escapeHtml(layout.footnote)}</p>` : "";

  const html = `<!doctype html><html lang="tr"><body style="margin:0;padding:24px;background:#F6F7FB;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #E4E7EC;border-radius:16px;padding:32px">
<p style="margin:0 0 20px;font-size:18px;font-weight:800;letter-spacing:.5px;color:#101828">TURVENTA</p>
<h1 style="margin:0 0 16px;font-size:21px;line-height:1.3;color:#101828">${escapeHtml(layout.heading)}</h1>
${paragraphs}${details}${button}${footnote}
</div>
<p style="max-width:560px;margin:14px auto 0;text-align:center;font-size:12px;color:#98A2B3">Bu e-posta Turventa tarafından otomatik gönderilmiştir.</p>
</body></html>`;

  const text = [
    layout.heading,
    "",
    ...layout.paragraphs,
    ...(layout.details ? ["", ...layout.details.map(([label, value]) => `${label}: ${value}`)] : []),
    ...(layout.button ? ["", `${layout.button.label}: ${layout.button.url}`] : []),
    ...(layout.footnote ? ["", layout.footnote] : []),
  ].join("\n");

  return { html, text };
}

export function passwordResetEmail(to: string, firstName: string, token: string): MailMessage {
  const url = `${env.webUrl}/reset-password?token=${token}`;
  const body = render({
    heading: "Şifrenizi sıfırlayın",
    paragraphs: [`Merhaba ${firstName},`, "Turventa hesabınız için bir şifre sıfırlama isteği aldık. Yeni şifre belirlemek için aşağıdaki butona tıklayın."],
    button: { label: "Yeni şifre belirle", url },
    footnote: "Bu bağlantı 1 saat geçerlidir ve yalnızca bir kez kullanılabilir. Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz; şifreniz değişmez.",
  });
  return { to, subject: "Turventa şifre sıfırlama", ...body };
}

export function verifyEmailEmail(to: string, firstName: string, token: string): MailMessage {
  const url = `${env.webUrl}/verify-email?token=${token}`;
  const body = render({
    heading: "E-posta adresinizi doğrulayın",
    paragraphs: [`Merhaba ${firstName},`, "Turventa'ya hoş geldiniz. Hesabınızı güvende tutmak ve önemli bildirimleri alabilmeniz için e-posta adresinizi doğrulayın."],
    button: { label: "E-postamı doğrula", url },
    footnote: "Bu bağlantı 48 saat geçerlidir. Hesabı siz oluşturmadıysanız bu e-postayı yok sayabilirsiniz.",
  });
  return { to, subject: "Turventa e-posta doğrulama", ...body };
}

export interface BookingMailData {
  agencyName: string;
  agencyPhone: string | null;
  agencyEmail: string | null;
  tourName: string;
  reference: string;
  departureLabel: string | null;
  participantCount: number;
  totalPrice: string;
  customerName: string;
  customerEmail: string | null;
  lookupUrl: string;
  dashboardUrl: string;
}

function bookingDetails(data: BookingMailData): Array<[string, string]> {
  const rows: Array<[string, string]> = [
    ["Rezervasyon no", data.reference],
    ["Tur", data.tourName],
  ];
  if (data.departureLabel) rows.push(["Kalkış", data.departureLabel]);
  rows.push(["Kişi sayısı", String(data.participantCount)], ["Tutar", data.totalPrice]);
  return rows;
}

export function bookingReceivedForCustomer(to: string, data: BookingMailData): MailMessage {
  const contact = [data.agencyPhone, data.agencyEmail].filter(Boolean).join(" · ");
  const body = render({
    heading: "Rezervasyon talebiniz alındı",
    paragraphs: [
      `Merhaba ${data.customerName},`,
      `${data.agencyName} rezervasyon talebinizi aldı. Acente talebinizi inceleyip sizinle iletişime geçecek; talebiniz onaylanana kadar rezervasyon kesinleşmiş sayılmaz.`,
    ],
    details: bookingDetails(data),
    button: { label: "Rezervasyonumu görüntüle", url: data.lookupUrl },
    footnote: contact ? `Sorularınız için: ${contact}` : undefined,
  });
  return { to, subject: `${data.agencyName} — rezervasyon talebiniz alındı (${data.reference})`, replyTo: data.agencyEmail ?? undefined, ...body };
}

export function bookingRequestForAgency(to: string | string[], data: BookingMailData): MailMessage {
  const body = render({
    heading: "Yeni rezervasyon talebi",
    paragraphs: [`${data.customerName} web sitenizden yeni bir rezervasyon talebi gönderdi.`],
    details: [...bookingDetails(data), ["Müşteri", data.customerName], ...(data.customerEmail ? ([["E-posta", data.customerEmail]] as Array<[string, string]>) : [])],
    button: { label: "Talebi panelde aç", url: data.dashboardUrl },
    footnote: "Talebi onaylamak veya reddetmek için panele giriş yapın.",
  });
  return { to, subject: `Yeni rezervasyon talebi: ${data.tourName} (${data.reference})`, ...body };
}

export function bookingStatusForCustomer(to: string, data: BookingMailData, outcome: "confirmed" | "cancelled" | "rejected"): MailMessage {
  const contact = [data.agencyPhone, data.agencyEmail].filter(Boolean).join(" · ");
  const copy = {
    confirmed: { heading: "Rezervasyonunuz onaylandı", line: `${data.agencyName} rezervasyonunuzu onayladı. İyi yolculuklar dileriz!`, subject: "rezervasyonunuz onaylandı" },
    cancelled: { heading: "Rezervasyonunuz iptal edildi", line: `${data.agencyName} rezervasyonunuzu iptal etti. Ayrıntı için acenteyle iletişime geçebilirsiniz.`, subject: "rezervasyonunuz iptal edildi" },
    rejected: { heading: "Rezervasyon talebiniz kabul edilemedi", line: `${data.agencyName} bu rezervasyon talebini karşılayamadı. Alternatifler için acenteyle iletişime geçebilirsiniz.`, subject: "rezervasyon talebiniz kabul edilemedi" },
  }[outcome];
  const body = render({
    heading: copy.heading,
    paragraphs: [`Merhaba ${data.customerName},`, copy.line],
    details: bookingDetails(data),
    button: { label: "Rezervasyonumu görüntüle", url: data.lookupUrl },
    footnote: contact ? `İletişim: ${contact}` : undefined,
  });
  return { to, subject: `${data.agencyName} — ${copy.subject} (${data.reference})`, replyTo: data.agencyEmail ?? undefined, ...body };
}

export function supportMessageEmail(to: string, from: { name: string; email: string; topic: string; message: string }): MailMessage {
  const body = render({
    heading: "Yeni destek mesajı",
    paragraphs: [from.message],
    details: [
      ["Gönderen", from.name],
      ["E-posta", from.email],
      ["Konu", from.topic],
    ],
  });
  return { to, subject: `[Destek] ${from.topic} — ${from.name}`, replyTo: from.email, ...body };
}
