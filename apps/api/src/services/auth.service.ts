import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { fn, col, where } from "sequelize";
import { LEGAL_VERSION } from "@turventa/shared";
import { Agency, Package, User } from "../models";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { generateUniqueAgencySlug } from "./agencies.service";
import { createInitialSubscription } from "./subscriptions.service";
import { assertCodeUsableForSignup, redeemCode } from "./offers.service";
import { consumeAuthToken, EMAIL_VERIFY_TTL_MS, issueAuthToken, lastIssuedAt, PASSWORD_RESET_TTL_MS } from "./auth-tokens.service";
import { sendMail, sendMailSafely } from "./mailer.service";
import { passwordResetEmail, verifyEmailEmail } from "../utils/email-templates";

const PASSWORD_SALT_ROUNDS = 10;
/** Compared against when the email is unknown, so a miss costs as much as a hit. */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("turventa-no-such-user", PASSWORD_SALT_ROUNDS);
const MIN_PASSWORD_LENGTH = 8;
// bcrypt only looks at the first 72 bytes — refuse longer ones instead of silently truncating.
const MAX_PASSWORD_LENGTH = 72;
const RESEND_VERIFICATION_COOLDOWN_MS = 60 * 1000;

function assertValidNewPassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(`Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`, 422);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new AppError(`Şifre en fazla ${MAX_PASSWORD_LENGTH} karakter olabilir.`, 422);
  }
}

function findUserByEmail(email: string): Promise<User | null> {
  return User.findOne({ where: where(fn("lower", col("email")), email.trim().toLowerCase()) });
}

interface RegisterAgencyInput {
  agencyName: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  packageId?: string | null;
  /** A special-price code typed on the sign-up form, if any. */
  offerCode?: string | null;
  /** The sign-up form's "I accept the terms" box; registration is refused without it. */
  acceptedTerms: boolean;
}

interface LoginInput {
  email: string;
  password: string;
}

interface UpdateProfileInput {
  firstName: string;
  lastName: string;
}

function signToken(user: User): string {
  // `tv` ties the session to the password: changing it signs every older session out.
  return jwt.sign({ sub: user.id, acentaId: user.acentaId, role: user.role, tv: user.tokenVersion }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  } as jwt.SignOptions);
}

export async function registerAgency(input: RegisterAgencyInput) {
  input = { ...input, email: input.email.trim().toLowerCase() };
  if (input.acceptedTerms !== true) {
    throw new AppError("Devam etmek için Kullanım Şartları'nı ve Gizlilik Politikası'nı kabul etmelisiniz.", 422);
  }
  assertValidNewPassword(input.password);
  const existingUser = await findUserByEmail(input.email);
  if (existingUser) {
    throw new AppError("Bu e-posta adresi zaten kullanılıyor.", 409);
  }

  // A bad code is told to the visitor now, not after their account exists.
  const offerCode = input.offerCode?.trim() || null;
  if (offerCode) {
    const chosen =
      input.packageId ?? (await Package.findOne({ where: { isActive: true }, order: [["monthlyPrice", "ASC"]] }))?.id ?? null;
    await assertCodeUsableForSignup(offerCode, chosen);
  }

  const slug = await generateUniqueAgencySlug(input.agencyName);
  const agency = await Agency.create({ name: input.agencyName, slug });

  const passwordHash = await bcrypt.hash(input.password, PASSWORD_SALT_ROUNDS);
  const user = await User.create({
    acentaId: agency.id,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    passwordHash,
    role: "admin",
    termsAcceptedAt: new Date(),
    termsVersion: LEGAL_VERSION,
  });

  await createInitialSubscription(agency.id, input.packageId);
  if (offerCode) {
    // Checked above; only losing the last redemption to someone else in the meantime lands here.
    await redeemCode(agency.id, offerCode).catch((err) => console.warn("registerAgency: offer code not applied:", err?.message));
  }
  await sendVerificationEmail(user);

  return { agency, user, token: signToken(user) };
}

export async function login(input: LoginInput) {
  const user = await findUserByEmail(input.email);
  // Same answer and similar work whether the address exists or not, so the
  // login form can't be used to find out who has an account.
  const isValid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !isValid) {
    throw new AppError("E-posta veya şifre hatalı.", 401);
  }

  const agency = await Agency.findByPk(user.acentaId);
  if (agency?.status === "suspended") {
    throw new AppError("Acente hesabı askıya alınmış. Lütfen acenteniz ile iletişime geçin.", 403);
  }
  if (!user.isActive) {
    throw new AppError("Hesabınız devre dışı bırakıldı. Lütfen acente yöneticinizle iletişime geçin.", 403);
  }

  user.lastLoginAt = new Date();
  await user.save({ fields: ["lastLoginAt"], silent: true });

  return { agency, user, token: signToken(user) };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<string> {
  assertValidNewPassword(newPassword);
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("Kullanıcı bulunamadı.", 404);
  }
  const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValid) {
    throw new AppError("Mevcut şifre hatalı.", 422);
  }
  user.passwordHash = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);
  user.tokenVersion += 1; // signs out every other device
  await user.save();
  // The caller keeps working: hand back a session that matches the new version.
  return signToken(user);
}

// --- password reset ---------------------------------------------------------

/** Emails a reset link if the address belongs to an account. Says nothing
 * about whether it does — the caller always answers the same. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await findUserByEmail(email);
  if (!user || !user.isActive) return;
  const token = await issueAuthToken(user.id, "password_reset", PASSWORD_RESET_TTL_MS);
  await sendMailSafely(passwordResetEmail(user.email, user.firstName, token));
}

export async function resetPassword(rawToken: string, newPassword: string): Promise<void> {
  assertValidNewPassword(newPassword);
  const token = await consumeAuthToken(rawToken, "password_reset");
  if (!token) {
    throw new AppError("Bu bağlantı geçersiz veya süresi dolmuş. Lütfen yeni bir sıfırlama bağlantısı isteyin.", 400);
  }
  const user = await User.findByPk(token.userId);
  if (!user) {
    throw new AppError("Bu bağlantı geçersiz veya süresi dolmuş. Lütfen yeni bir sıfırlama bağlantısı isteyin.", 400);
  }
  user.passwordHash = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);
  user.tokenVersion += 1; // every existing session is signed out
  // Clicking a link sent to the address proves it belongs to them.
  if (!user.emailVerifiedAt) user.emailVerifiedAt = new Date();
  await user.save();
}

// --- email verification -----------------------------------------------------

async function sendVerificationEmail(user: User): Promise<void> {
  const token = await issueAuthToken(user.id, "email_verify", EMAIL_VERIFY_TTL_MS);
  await sendMailSafely(verifyEmailEmail(user.email, user.firstName, token));
}

export async function verifyEmail(rawToken: string): Promise<void> {
  const token = await consumeAuthToken(rawToken, "email_verify");
  if (!token) {
    throw new AppError("Doğrulama bağlantısı geçersiz veya süresi dolmuş. Panelden yeni bir bağlantı isteyebilirsiniz.", 400);
  }
  await User.update({ emailVerifiedAt: new Date() }, { where: { id: token.userId, emailVerifiedAt: null } });
}

export async function resendVerification(userId: string): Promise<void> {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("Kullanıcı bulunamadı.", 404);
  }
  if (user.emailVerifiedAt) {
    throw new AppError("E-posta adresiniz zaten doğrulanmış.", 409);
  }
  const last = await lastIssuedAt(user.id, "email_verify");
  if (last && Date.now() - last.getTime() < RESEND_VERIFICATION_COOLDOWN_MS) {
    throw new AppError("Doğrulama e-postası az önce gönderildi. Lütfen bir dakika sonra tekrar deneyin.", 429);
  }
  const token = await issueAuthToken(user.id, "email_verify", EMAIL_VERIFY_TTL_MS);
  // Unlike the automatic one, a failure here is the user's whole request.
  await sendMail(verifyEmailEmail(user.email, user.firstName, token));
}

export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<User> {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("Kullanıcı bulunamadı.", 404);
  }

  user.firstName = input.firstName;
  user.lastName = input.lastName;
  await user.save();

  return user;
}
