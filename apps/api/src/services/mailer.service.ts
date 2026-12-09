import { env } from "../config/env";

export interface MailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  /** Where a reply should go (e.g. the person who filled in the contact form). */
  replyTo?: string;
}

/** Everything the "console" provider "sent" — what the tests look at, and
 * what makes local development possible without an email account. */
const outbox: Array<MailMessage & { sentAt: Date }> = [];
const OUTBOX_LIMIT = 100;

export function getOutbox(): ReadonlyArray<MailMessage & { sentAt: Date }> {
  return outbox;
}

export function clearOutbox(): void {
  outbox.length = 0;
}

async function sendWithResend(message: MailMessage): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.mail.resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.mail.from,
      to: Array.isArray(message.to) ? message.to : [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Resend answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }
}

/** Sends one email. Throws if the provider refuses it. */
export async function sendMail(message: MailMessage): Promise<void> {
  if (env.mail.provider === "resend") {
    await sendWithResend(message);
    return;
  }
  outbox.push({ ...message, sentAt: new Date() });
  if (outbox.length > OUTBOX_LIMIT) outbox.shift();
  if (env.nodeEnv !== "test") {
    console.log(`\n[mail:console] to=${[message.to].flat().join(", ")} subject="${message.subject}"\n${message.text}\n`);
  }
}

/** For emails that are a side effect of something that already succeeded
 * (a booking, a registration): a delivery problem is logged, never raised. */
export async function sendMailSafely(message: MailMessage): Promise<boolean> {
  try {
    await sendMail(message);
    return true;
  } catch (err) {
    console.error("[mail] could not send:", message.subject, err instanceof Error ? err.message : err);
    return false;
  }
}
