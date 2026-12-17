import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { one } from './db';
import { env, isProduction } from './env';
import { forbidden, unauthorized } from './errors';

export type UserRole = 'user' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const COOKIE_NAME = 'dodeptep_session';
const SESSION_DAYS = 7;

export const hashPassword = (password: string): Promise<string> => bcrypt.hash(password, 10);
export const verifyPassword = (password: string, hash: string): Promise<boolean> => bcrypt.compare(password, hash);

export function issueSession(res: Response, user: AuthUser): void {
  const token = jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: `${SESSION_DAYS}d`,
  });

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearSession(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

/** Attaches the session user (if any) — anonymous requests continue normally. */
export async function attachUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    next();
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as { sub?: string };
    if (!payload.sub) {
      next();
      return;
    }
    const row = await one<{ id: string; email: string; display_name: string; role: string }>(
      'SELECT id, email, display_name, role FROM users WHERE id = $1',
      [payload.sub],
    );
    if (row) {
      req.user = {
        id: row.id,
        email: row.email,
        displayName: row.display_name,
        role: row.role === 'admin' ? 'admin' : 'user',
      };
    }
  } catch {
    // Expired or tampered token: treat the request as anonymous.
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) throw unauthorized();
  next();
}

/** Admin rights are enforced on the server, never by hiding UI. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) throw unauthorized();
  if (req.user.role !== 'admin') throw forbidden('Chỉ quản trị viên mới truy cập được khu vực này.');
  next();
}
