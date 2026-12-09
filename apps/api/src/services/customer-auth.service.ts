import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Customer } from "../models";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { findPublicBySlug } from "./agencies.service";
import type { CustomerAuthPayload } from "../middleware/customer-auth";

const PASSWORD_SALT_ROUNDS = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RegisterCustomerInput {
  agencySlug: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string | null;
}

interface LoginCustomerInput {
  agencySlug: string;
  email: string;
  password: string;
}

interface UpdateCustomerProfileInput {
  firstName: string;
  lastName: string;
  phone: string | null;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function signCustomerToken(customer: Customer): string {
  const payload: CustomerAuthPayload = { sub: customer.id, acentaId: customer.acentaId, scope: "customer" };
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn } as jwt.SignOptions);
}

/**
 * Finds-or-claims the Customer row for this (agency, email) pair. A row can
 * already exist without a password — the agency added it manually, or a
 * guest booking created it before this feature shipped — in which case
 * registering under the same email sets the password on that existing row
 * instead of creating a duplicate (the unique index on (acenta_id, email)
 * is what makes this safe at the DB level). A row that already has a
 * password can't be re-claimed; that's a normal "already registered" error.
 */
export async function registerCustomer(input: RegisterCustomerInput) {
  const email = normalizeEmail(input.email);
  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError("Geçerli bir e-posta adresi giriniz.", 422);
  }
  if (input.password.length < 8) {
    throw new AppError("Şifre en az 8 karakter olmalıdır.", 422);
  }

  const agency = await findPublicBySlug(input.agencySlug);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }

  const passwordHash = await bcrypt.hash(input.password, PASSWORD_SALT_ROUNDS);
  let customer = await Customer.findOne({ where: { acentaId: agency.id, email } });

  if (customer) {
    if (customer.passwordHash) {
      throw new AppError("Bu e-posta adresiyle zaten bir hesap var. Giriş yapmayı deneyin.", 409);
    }
    customer.passwordHash = passwordHash;
    customer.firstName = input.firstName.trim();
    customer.lastName = input.lastName.trim();
    if (input.phone) customer.phone = input.phone;
    await customer.save();
  } else {
    customer = await Customer.create({
      acentaId: agency.id,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email,
      phone: input.phone,
      passwordHash,
      source: "website",
    });
  }

  return { customer, token: signCustomerToken(customer) };
}

export async function loginCustomer(input: LoginCustomerInput) {
  const email = normalizeEmail(input.email);
  const agency = await findPublicBySlug(input.agencySlug);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }

  const customer = await Customer.findOne({ where: { acentaId: agency.id, email } });
  if (!customer || !customer.passwordHash) {
    throw new AppError("E-posta veya şifre hatalı.", 401);
  }

  const isValid = await bcrypt.compare(input.password, customer.passwordHash);
  if (!isValid) {
    throw new AppError("E-posta veya şifre hatalı.", 401);
  }

  return { customer, token: signCustomerToken(customer) };
}

/** Tenant-scoped on purpose — a customer id alone is never enough to load a
 * profile, the acentaId from the verified token must match too. */
export async function getCustomerProfile(acentaId: string, customerId: string): Promise<Customer> {
  const customer = await Customer.findOne({ where: { id: customerId, acentaId } });
  if (!customer) {
    throw new AppError("Hesap bulunamadı.", 404);
  }
  return customer;
}

export async function updateCustomerProfile(
  acentaId: string,
  customerId: string,
  input: UpdateCustomerProfileInput
): Promise<Customer> {
  const customer = await getCustomerProfile(acentaId, customerId);
  customer.firstName = input.firstName.trim();
  customer.lastName = input.lastName.trim();
  customer.phone = input.phone;
  await customer.save();
  return customer;
}
