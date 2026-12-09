import { Request, Response } from "express";

export function healthCheck(_req: Request, res: Response): void {
  res.status(200).json({ success: true, message: "TURVENTA API is running" });
}
