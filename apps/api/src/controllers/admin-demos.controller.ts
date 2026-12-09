import { Request, Response } from "express";
import * as demoSites from "../services/demo-sites.service";
import { sendSuccess } from "../utils/api-response";

export async function list(_req: Request, res: Response): Promise<void> {
  sendSuccess(res, await demoSites.listDemoSites());
}

export async function getOne(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await demoSites.getDemoSite(req.params.id));
}

export async function create(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await demoSites.createDemoSite(req.body ?? {}, req.superAdmin!), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await demoSites.updateDemoSite(req.params.id, req.body ?? {}, req.superAdmin!));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await demoSites.deleteDemoSite(req.params.id, req.superAdmin!);
  sendSuccess(res, { message: "Demo silindi." });
}
