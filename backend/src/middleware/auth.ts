import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { AuthPayload, verifyAuthToken } from '../lib/jwt';

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Authentication token is required', 401));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch {
    next(new AppError('Invalid or expired authentication token', 401));
  }
}

export function requireAdmin(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) {
  if (!req.user) {
    next(new AppError('Authentication required', 401));
    return;
  }

  if (req.user.role !== 'ADMIN') {
    next(new AppError('Admin access required', 403));
    return;
  }

  next();
}
