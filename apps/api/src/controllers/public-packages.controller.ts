import { Request, Response } from "express";
import * as packagesService from "../services/packages.service";
import { sendSuccess } from "../utils/api-response";
import { serializePackage } from "../utils/serializers";

export async function list(_req: Request, res: Response): Promise<void> {
  const packages = await packagesService.listPublicPackages();
  sendSuccess(res, packages.map(serializePackage));
}
