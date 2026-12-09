import { Request, Response } from "express";
import * as packagesService from "../services/packages.service";
import type { PackageInput } from "../services/packages.service";
import { sendSuccess } from "../utils/api-response";
import { serializePackage } from "../utils/serializers";

function optionalLimit(value: unknown): number | null {
  return value === null || value === undefined || value === "" ? null : Number(value);
}

function parseInput(body: Record<string, unknown>): PackageInput {
  return {
    name: String(body.name ?? ""),
    description: body.description ? String(body.description) : null,
    monthlyPrice: Number(body.monthlyPrice),
    yearlyPrice: Number(body.yearlyPrice),
    currency: String(body.currency ?? "TRY"),
    maxTours: body.maxTours === null || body.maxTours === undefined || body.maxTours === "" ? null : Number(body.maxTours),
    maxUsers: body.maxUsers === null || body.maxUsers === undefined || body.maxUsers === "" ? null : Number(body.maxUsers),
    maxCampaigns: optionalLimit(body.maxCampaigns),
    maxBlogPosts: optionalLimit(body.maxBlogPosts),
    maxStorageMb: body.maxStorageMb === undefined ? undefined : optionalLimit(body.maxStorageMb),
    customDomainEnabled: Boolean(body.customDomainEnabled),
    features:
      body.features && typeof body.features === "object" ? (body.features as Record<string, boolean>) : {},
    isActive: body.isActive === undefined ? true : Boolean(body.isActive),
  };
}

export async function list(_req: Request, res: Response): Promise<void> {
  const packages = await packagesService.listPackages();
  sendSuccess(res, packages.map(serializePackage));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = parseInput(req.body ?? {});
  const pkg = await packagesService.createPackage(input, req.superAdmin!);
  sendSuccess(res, serializePackage(pkg), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const input = parseInput(req.body ?? {});
  const pkg = await packagesService.updatePackage(req.params.id, input, req.superAdmin!);
  sendSuccess(res, serializePackage(pkg));
}
