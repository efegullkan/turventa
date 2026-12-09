import { Request, Response } from "express";
import * as demoSites from "../services/demo-sites.service";
import { sendSuccess } from "../utils/api-response";

export async function getOne(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await demoSites.getPublicDemoSite(req.params.slug));
}
