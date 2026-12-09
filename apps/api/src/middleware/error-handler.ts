import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/app-error";
import { sendError } from "../utils/api-response";
import { reportError } from "../config/monitoring";

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.message, err.status);
    return;
  }

  console.error(err);
  reportError(err, { method: req.method, url: req.originalUrl.split("?")[0] });
  sendError(res, "Beklenmeyen bir hata oluştu.", 500);
}
