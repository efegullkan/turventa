import { Request, Response } from "express";
import * as offersService from "../services/offers.service";
import { sendSuccess } from "../utils/api-response";

export async function list(_req: Request, res: Response): Promise<void> {
  sendSuccess(res, await offersService.listOffers());
}

export async function create(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await offersService.createOffer(req.body ?? {}, req.superAdmin!), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await offersService.updateOffer(req.params.id, req.body ?? {}, req.superAdmin!));
}

export async function setForAgency(req: Request, res: Response): Promise<void> {
  await offersService.setAgencyOffer(req.params.id, req.body ?? {}, req.superAdmin!);
  sendSuccess(res, { message: "Özel fiyat tanımlandı." });
}

export async function clearForAgency(req: Request, res: Response): Promise<void> {
  await offersService.clearAgencyOffer(req.params.id, req.superAdmin!);
  sendSuccess(res, { message: "Özel fiyat kaldırıldı." });
}
