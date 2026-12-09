import { Request, Response } from "express";
import * as customersService from "../services/customers.service";
import type { CustomerSegment } from "../services/customers.service";
import { sendSuccess } from "../utils/api-response";
import { serializeBooking, serializeCustomer } from "../utils/serializers";
import { AppError } from "../utils/app-error";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_SEGMENTS: CustomerSegment[] = ["all", "never_booked", "has_booked", "repeat", "recent", "dormant"];

function parseTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((tag): tag is string => typeof tag === "string" && tag.trim().length > 0)
    .map((tag) => tag.trim().slice(0, 40))
    .slice(0, 20);
}

export async function list(req: Request, res: Response): Promise<void> {
  const { search, segment, tag } = req.query;
  const page = Number(req.query.page) || 1;
  const pageSize = Number(req.query.pageSize) || 20;

  const result = await customersService.listCustomersPaginated(
    req.auth!.acentaId,
    {
      search: typeof search === "string" && search.trim() ? search.trim() : undefined,
      segment: typeof segment === "string" && VALID_SEGMENTS.includes(segment as CustomerSegment)
        ? (segment as CustomerSegment)
        : undefined,
      tag: typeof tag === "string" && tag.trim() ? tag.trim() : undefined,
    },
    page,
    pageSize
  );

  sendSuccess(res, {
    items: result.items.map(({ customer, stats, nextFollowUpAt }) => ({
      customer: serializeCustomer(customer),
      stats,
      nextFollowUpAt,
    })),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
  });
}

export async function segments(req: Request, res: Response): Promise<void> {
  const counts = await customersService.getSegmentCounts(req.auth!.acentaId);
  sendSuccess(res, counts);
}

export async function checkDuplicate(req: Request, res: Response): Promise<void> {
  const { email, phone } = req.query;
  const matches = await customersService.checkDuplicate(req.auth!.acentaId, {
    email: typeof email === "string" && email.trim() ? email.trim() : undefined,
    phone: typeof phone === "string" && phone.trim() ? phone.trim() : undefined,
  });
  sendSuccess(res, matches);
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const result = await customersService.getCustomerDetail(req.auth!.acentaId, req.params.id);
  if (!result) {
    throw new AppError("Müşteri bulunamadı.", 404);
  }
  sendSuccess(res, {
    customer: serializeCustomer(result.customer),
    bookings: result.bookings.map(serializeBooking),
    stats: result.stats,
    nextFollowUpAt: result.nextFollowUpAt,
  });
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};

  if (!body.firstName || !body.lastName || !body.email) {
    throw new AppError("Ad, soyad ve e-posta zorunludur.", 422);
  }
  if (!EMAIL_PATTERN.test(String(body.email))) {
    throw new AppError("Geçerli bir e-posta adresi giriniz.", 422);
  }

  const customer = await customersService.createCustomer(req.auth!.acentaId, {
    firstName: String(body.firstName),
    lastName: String(body.lastName),
    email: String(body.email),
    phone: body.phone ? String(body.phone) : null,
    city: body.city ? String(body.city) : null,
    tags: parseTags(body.tags),
  });

  sendSuccess(res, serializeCustomer(customer), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};

  if (body.email !== undefined && !EMAIL_PATTERN.test(String(body.email))) {
    throw new AppError("Geçerli bir e-posta adresi giriniz.", 422);
  }
  if (body.firstName !== undefined && !String(body.firstName).trim()) {
    throw new AppError("Ad zorunludur.", 422);
  }
  if (body.lastName !== undefined && !String(body.lastName).trim()) {
    throw new AppError("Soyad zorunludur.", 422);
  }

  const customer = await customersService.updateCustomer(req.auth!.acentaId, req.params.id, {
    firstName: body.firstName !== undefined ? String(body.firstName) : undefined,
    lastName: body.lastName !== undefined ? String(body.lastName) : undefined,
    email: body.email !== undefined ? String(body.email) : undefined,
    phone: body.phone !== undefined ? (body.phone ? String(body.phone) : null) : undefined,
    city: body.city !== undefined ? (body.city ? String(body.city) : null) : undefined,
    tags: body.tags !== undefined ? parseTags(body.tags) : undefined,
  });

  if (!customer) {
    throw new AppError("Müşteri bulunamadı.", 404);
  }

  sendSuccess(res, serializeCustomer(customer));
}
