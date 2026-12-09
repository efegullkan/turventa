import { Request, Response } from "express";
import { loginSuperAdmin } from "../services/super-admin-auth.service";
import { sendSuccess } from "../utils/api-response";
import { serializeSuperAdmin } from "../utils/serializers";
import { AppError } from "../utils/app-error";

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    throw new AppError("E-posta ve şifre zorunludur.", 422);
  }

  const { admin, token } = await loginSuperAdmin(String(email), String(password));
  sendSuccess(res, { token, admin: serializeSuperAdmin(admin) });
}

export async function me(req: Request, res: Response): Promise<void> {
  sendSuccess(res, { admin: serializeSuperAdmin(req.superAdmin!) });
}
