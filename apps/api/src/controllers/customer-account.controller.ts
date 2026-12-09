import { Request, Response } from "express";
import * as customerAccountService from "../services/customer-account.service";
import { sendSuccess } from "../utils/api-response";
import { serializeBooking } from "../utils/serializers";

export async function listBookings(req: Request, res: Response): Promise<void> {
  const { acentaId, sub } = req.customerAuth!;
  const bookings = await customerAccountService.listOwnBookings(acentaId, sub);
  sendSuccess(res, bookings.map(serializeBooking));
}
