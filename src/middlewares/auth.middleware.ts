import { Request, Response, NextFunction } from "express";
import { sessionService } from "../services/session.service";
import { ACCESS_COOKIE } from "../utils/authCookies";

const sendUnauthenticated = (res: Response) =>
  res.status(401).json({
    error: "Sesiune invalidă sau expirată.",
    code: "UNAUTHENTICATED",
  });

const attachUser = async (req: Request, res: Response, token: unknown) => {
  const auth = await sessionService.authenticate(token);
  if (!auth) return false;

  req.user = { id: auth.userId, sessionId: auth.sessionId, role: auth.role };
  res.setHeader("X-User-Version", String(auth.userVersion));
  return true;
};

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const ok = await attachUser(req, res, req.cookies?.[ACCESS_COOKIE]);
    if (!ok) return sendUnauthenticated(res);
    next();
  } catch (error) {
    next(error);
  }
};

export const optionalAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) return next();

  try {
    const ok = await attachUser(req, res, token);
    if (!ok) return sendUnauthenticated(res);
    next();
  } catch (error) {
    next(error);
  }
};
