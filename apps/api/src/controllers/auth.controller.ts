import { Request, Response } from "express";
import * as authService from "../services/auth.service";
import { Agency, User } from "../models";
import { isAgencyLapsed } from "../services/agencies.service";
import { getEffectiveLimits } from "../services/subscriptions.service";
import { sendSuccess } from "../utils/api-response";
import { serializeAgency, serializeOnboardingStatus, serializeUser } from "../utils/serializers";
import { AppError } from "../utils/app-error";

export async function register(req: Request, res: Response): Promise<void> {
  const { agencyName, firstName, lastName, email, password, packageId, offerCode, acceptedTerms } = req.body ?? {};

  if (!agencyName || !firstName || !lastName || !email || !password) {
    throw new AppError("Tüm alanları doldurunuz.", 422);
  }

  const { agency, user, token } = await authService.registerAgency({
    agencyName,
    firstName,
    lastName,
    email,
    password,
    packageId: packageId ? String(packageId) : null,
    offerCode: typeof offerCode === "string" ? offerCode : null,
    acceptedTerms: acceptedTerms === true,
  });

  sendSuccess(
    res,
    {
      token,
      agency: serializeAgency(agency),
      user: serializeUser(user),
      onboarding: serializeOnboardingStatus(agency),
    },
    201
  );
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    throw new AppError("E-posta ve şifre zorunludur.", 422);
  }

  const { agency, user, token } = await authService.login({ email, password });

  sendSuccess(res, {
    token,
    agency: agency ? serializeAgency(agency) : null,
    user: serializeUser(user),
    onboarding: agency ? serializeOnboardingStatus(agency) : null,
  });
}

export function logout(_req: Request, res: Response): void {
  sendSuccess(res, { message: "Çıkış yapıldı." });
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const { firstName, lastName } = req.body ?? {};

  if (!firstName || !lastName) {
    throw new AppError("Ad ve soyad zorunludur.", 422);
  }

  const user = await authService.updateProfile(req.auth!.sub, { firstName, lastName });
  sendSuccess(res, { user: serializeUser(user) });
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!currentPassword || !newPassword) {
    throw new AppError("Mevcut ve yeni şifre zorunludur.", 422);
  }
  // Changing the password signs every other device out; this one gets a fresh session.
  const token = await authService.changePassword(req.auth!.sub, String(currentPassword), String(newPassword));
  sendSuccess(res, { message: "Şifreniz güncellendi.", token });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  if (email && email.length <= 255) {
    await authService.requestPasswordReset(email);
  }
  // Identical answer for known and unknown addresses.
  sendSuccess(res, { message: "Bu adres bir hesaba aitse, şifre sıfırlama bağlantısı e-posta ile gönderildi." });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { token, password } = req.body ?? {};
  if (typeof token !== "string" || typeof password !== "string" || !token || !password) {
    throw new AppError("Bağlantı ve yeni şifre zorunludur.", 422);
  }
  await authService.resetPassword(token, password);
  sendSuccess(res, { message: "Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz." });
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  const token = req.body?.token;
  if (typeof token !== "string" || !token) {
    throw new AppError("Doğrulama bağlantısı eksik.", 422);
  }
  await authService.verifyEmail(token);
  sendSuccess(res, { message: "E-posta adresiniz doğrulandı." });
}

export async function resendVerification(req: Request, res: Response): Promise<void> {
  await authService.resendVerification(req.auth!.sub);
  sendSuccess(res, { message: "Doğrulama e-postası gönderildi." });
}

export async function me(req: Request, res: Response): Promise<void> {
  const authPayload = req.auth!;
  const user = await User.findByPk(authPayload.sub);
  if (!user) {
    throw new AppError("Kullanıcı bulunamadı.", 404);
  }

  const agency = await Agency.findByPk(user.acentaId);

  sendSuccess(res, {
    user: serializeUser(user),
    agency: agency ? serializeAgency(agency) : null,
    onboarding: agency ? serializeOnboardingStatus(agency) : null,
    readOnly: agency ? await isAgencyLapsed(agency.id) : false,
    planFeatures: agency ? (await getEffectiveLimits(agency.id)).features : {},
  });
}
