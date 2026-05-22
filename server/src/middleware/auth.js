import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../db/pool.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw httpError(401, 'Authentication required.');

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const result = await query('SELECT id, name, email, address, role FROM users WHERE id = $1', [payload.sub]);
    if (!result.rows[0]) throw httpError(401, 'User no longer exists.');
    req.user = result.rows[0];
    next();
  } catch (error) {
    if (error.status) throw error;
    throw httpError(401, 'Invalid or expired token.');
  }
});

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) throw httpError(403, 'You do not have access to this resource.');
    next();
  };
}
