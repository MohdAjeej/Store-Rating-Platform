import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Router } from 'express';
import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { assertSignupPayload, validatePassword } from '../validation.js';

export const authRouter = Router();

function createToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: '1d' });
}

authRouter.post('/signup', asyncHandler(async (req, res) => {
  assertSignupPayload(req.body);
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, 'user')
     RETURNING id, name, email, address, role`,
    [req.body.name.trim(), req.body.email.trim().toLowerCase(), passwordHash, req.body.address.trim()]
  );
  const user = result.rows[0];
  res.status(201).json({ token: createToken(user), user });
}));

authRouter.post('/login', asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const result = await query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  if (!user) throw httpError(401, 'Invalid email or password.');

  const matches = await bcrypt.compare(req.body.password || '', user.password_hash);
  if (!matches) throw httpError(401, 'Invalid email or password.');

  res.json({
    token: createToken(user),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
      role: user.role
    }
  });
}));

authRouter.get('/me', authenticate, asyncHandler(async (req, res) => {
  res.json({ user: req.user });
}));

authRouter.patch('/me/password', authenticate, asyncHandler(async (req, res) => {
  if (!validatePassword(req.body.password)) {
    throw httpError(400, 'Password must be 8-16 characters and include one uppercase letter and one special character.');
  }
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, req.user.id]);
  res.json({ message: 'Password updated.' });
}));
