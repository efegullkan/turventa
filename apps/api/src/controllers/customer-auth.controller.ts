import { Request, Response } from "express";
import * as customerAuthService from "../services/customer-auth.service";
import { sendSuccess } from "../utils/api-response";
import { serializeCustomer } from "../utils/serializers";
import { AppError } from "../utils/app-error";

function optionalPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function register(req: Request, res: Response): Promise<void> {
  const { agencySlug } = req.params;
  const { firstName, lastName, email, password, phone } = req.body ?? {};

  if (!firstName || !lastName || !email || !password) {
    throw new AppError("Tüm zorunlu alanları doldurunuz.", 422);
  }

  const { customer, token } = await customerAuthService.registerCustomer({
    agencySlug,
    firstName: String(firstName),
    lastName: String(lastName),
    email: String(email),
    password: String(password),
    phone: optionalPhone(phone),
  });

  sendSuccess(res, { token, customer: serializeCustomer(customer) }, 201);
}

export async function login(req: Request, res: Response): Promise<void> {
  const { agencySlug } = req.params;
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    throw new AppError("E-posta ve şifre zorunludur.", 422);
  }

  const { customer, token } = await customerAuthService.loginCustomer({
    agencySlug,
    email: String(email),
    password: String(password),
  });

  sendSuccess(res, { token, customer: serializeCustomer(customer) });
}

export function logout(_req: Request, res: Response): void {
  sendSuccess(res, { message: "Çıkış yapıldı." });
}

export async function me(req: Request, res: Response): Promise<void> {
  const { acentaId, sub } = req.customerAuth!;
  const customer = await customerAuthService.getCustomerProfile(acentaId, sub);
  sendSuccess(res, { customer: serializeCustomer(customer) });
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const { acentaId, sub } = req.customerAuth!;
  const { firstName, lastName, phone } = req.body ?? {};

  if (!firstName || !lastName) {
    throw new AppError("Ad ve soyad zorunludur.", 422);
  }

  const customer = await customerAuthService.updateCustomerProfile(acentaId, sub, {
    firstName: String(firstName),
    lastName: String(lastName),
    phone: optionalPhone(phone),
  });

  sendSuccess(res, { customer: serializeCustomer(customer) });
}
