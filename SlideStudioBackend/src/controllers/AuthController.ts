import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { RequestHandler } from 'express';
import { z } from 'zod';
import { pool } from '../config/database.js';
import { authenticatedUserId, createAccessToken, requireAuth } from '../middlewares/auth.js';
import { UnauthorizedError } from '../middlewares/AppError.js';

const scrypt = promisify(scryptCallback);
const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

async function matchesPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const actual = await scrypt(password, salt, 64) as Buffer;
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const authStatus: RequestHandler = async (_req, res) => {
  const result = await pool.query<{ has_users: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM users) AS has_users',
  );
  res.json({ success: true, needsSetup: !result.rows[0]?.has_users });
};

export const registerUser: RequestHandler = async (req, res) => {
  const { email, password } = credentialsSchema.parse(req.body);
  const client = await pool.connect();
  const userId = randomUUID();

  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(73184219)');
    const count = await client.query<{ has_users: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM users) AS has_users',
    );
    const isFirstUser = !count.rows[0]?.has_users;
    const passwordHash = await hashPassword(password);
    const normalizedEmail = email.toLowerCase();
    await client.query(
      'INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)',
      [userId, normalizedEmail, passwordHash],
    );
    // La primera cuenta recibe los proyectos existentes sin propietario.
    if (isFirstUser) {
      await client.query(
        'UPDATE projects SET user_id = $1 WHERE user_id IS NULL',
        [userId],
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  res.status(201).json({
    success: true,
    token: createAccessToken(userId),
    user: { id: userId, email: email.toLowerCase() },
  });
};

export const login: RequestHandler = async (req, res) => {
  const { email, password } = credentialsSchema.parse(req.body);
  const result = await pool.query<{ id: string; email: string; password_hash: string }>(
    'SELECT id, email, password_hash FROM users WHERE email = $1',
    [email.toLowerCase()],
  );
  const user = result.rows[0];
  if (!user || !(await matchesPassword(password, user.password_hash))) {
    throw new UnauthorizedError('Correo o contraseña incorrectos.');
  }
  res.json({ success: true, token: createAccessToken(user.id), user: { id: user.id, email: user.email } });
};

export const currentUser: RequestHandler[] = [requireAuth, async (req, res) => {
  const result = await pool.query<{ id: string; email: string }>(
    'SELECT id, email FROM users WHERE id = $1',
    [authenticatedUserId(req)],
  );
  const user = result.rows[0];
  if (!user) throw new UnauthorizedError('La sesión ya no es válida.');
  res.json({ success: true, user });
}];
