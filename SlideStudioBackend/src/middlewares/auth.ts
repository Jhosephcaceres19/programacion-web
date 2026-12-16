import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import { UnauthorizedError } from './AppError.js';

const tokenLifetimeSeconds = 60 * 60 * 24 * 7;

interface RequestWithUserId extends Request {
  userId: string;
}

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error('AUTH_SECRET debe configurarse con al menos 32 caracteres.');
  }
  return value;
}

function sign(value: string): string {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}

export function createAccessToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({
    sub: userId,
    exp: Math.floor(Date.now() / 1000) + tokenLifetimeSeconds,
  })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function readAccessToken(token: string): string | null {
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;

  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as {
      sub?: unknown;
      exp?: unknown;
    };
    if (typeof data.sub !== 'string' || typeof data.exp !== 'number' || data.exp <= Date.now() / 1000) {
      return null;
    }
    return data.sub;
  } catch {
    return null;
  }
}

export function authenticatedUserId(req: Request): string {
  const userId = (req as RequestWithUserId).userId;
  if (typeof userId !== 'string' || userId.length === 0) {
    throw new UnauthorizedError('Inicia sesión para continuar.');
  }
  return userId;
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  try {
    const authorization = req.header('authorization');
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : '';
    const userId = readAccessToken(token);
    if (!userId) throw new UnauthorizedError('Inicia sesión para continuar.');
    (req as RequestWithUserId).userId = userId;
    next();
  } catch (error) {
    next(error);
  }
};
