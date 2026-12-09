import { Request, Response } from "express";
import * as teamService from "../services/team.service";
import { sendSuccess } from "../utils/api-response";
import { serializeUser } from "../utils/serializers";

export async function overview(req: Request, res: Response): Promise<void> {
  const { users, limit, activeCount, packageName } = await teamService.getTeamOverview(req.auth!.acentaId);
  sendSuccess(res, { members: users.map(serializeUser), limit, activeCount, packageName });
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  const user = await teamService.createTeamMember(req.auth!.acentaId, {
    firstName: String(body.firstName ?? ""),
    lastName: String(body.lastName ?? ""),
    email: String(body.email ?? ""),
    password: String(body.password ?? ""),
    permissions: body.permissions,
  });
  sendSuccess(res, serializeUser(user), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  const user = await teamService.updateTeamMember(req.auth!.acentaId, req.params.id, {
    firstName: body.firstName !== undefined ? String(body.firstName) : undefined,
    lastName: body.lastName !== undefined ? String(body.lastName) : undefined,
    permissions: body.permissions,
    isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
  });
  sendSuccess(res, serializeUser(user));
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  await teamService.resetTeamMemberPassword(req.auth!.acentaId, req.params.id, String(req.body?.password ?? ""));
  sendSuccess(res, { message: "Şifre güncellendi." });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await teamService.removeTeamMember(req.auth!.acentaId, req.params.id);
  sendSuccess(res, { message: "Kullanıcı kaldırıldı." });
}
