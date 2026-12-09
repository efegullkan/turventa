import { Request, Response } from "express";
import { env } from "../config/env";
import { sendMail } from "../services/mailer.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import { supportMessageEmail } from "../utils/email-templates";

const TOPICS = ["Genel soru", "Teknik sorun", "Plan ve ödeme", "Diğer"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Lets the page know whether the form can deliver anywhere before a visitor writes a message. */
export function status(_req: Request, res: Response): void {
  sendSuccess(res, { enabled: Boolean(env.supportEmail) });
}

/** The public contact form (/destek): delivers the message to the support
 * mailbox. Off until SUPPORT_EMAIL is configured. */
export async function send(req: Request, res: Response): Promise<void> {
  if (!env.supportEmail) {
    throw new AppError("İletişim formu şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.", 503);
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  // A hidden field real visitors never see: if it is filled, a bot did it.
  // Answer as if it worked so the bot learns nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    sendSuccess(res, { message: "Mesajınız iletildi." });
    return;
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const topic = typeof body.topic === "string" && TOPICS.includes(body.topic) ? body.topic : TOPICS[0];

  if (name.length < 2 || name.length > 100) throw new AppError("Lütfen adınızı giriniz.", 422);
  if (!EMAIL_PATTERN.test(email) || email.length > 255) throw new AppError("Geçerli bir e-posta adresi giriniz.", 422);
  if (message.length < 10 || message.length > 3000) throw new AppError("Mesajınız 10 ile 3000 karakter arasında olmalıdır.", 422);

  try {
    await sendMail(supportMessageEmail(env.supportEmail, { name, email, topic, message }));
  } catch (err) {
    console.error("[support] could not deliver message:", err instanceof Error ? err.message : err);
    throw new AppError("Mesajınız gönderilemedi. Lütfen biraz sonra tekrar deneyin.", 502);
  }
  sendSuccess(res, { message: "Mesajınız iletildi. En kısa sürede size dönüş yapacağız." });
}
