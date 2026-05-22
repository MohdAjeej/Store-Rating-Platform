import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { query } from '../db/pool.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { parseSort } from '../utils/sort.js';
import { assertStorePayload, assertUserPayload } from '../validation.js';

export const adminRouter = Router();

adminRouter.use(authenticate, authorize('admin'));

adminRouter.get('/dashboard', asyncHandler(async (_req, res) => {
  const [users, stores, ratings] = await Promise.all([
    query('SELECT COUNT(*)::int AS count FROM users'),
    query('SELECT COUNT(*)::int AS count FROM stores'),
    query('SELECT COUNT(*)::int AS count FROM ratings')
  ]);
  res.json({
    totalUsers: users.rows[0].count,
    totalStores: stores.rows[0].count,
    totalRatings: ratings.rows[0].count
  });
}));

adminRouter.post('/users', asyncHandler(async (req, res) => {
  assertUserPayload(req.body);
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role, created_at`,
    [req.body.name.trim(), req.body.email.trim().toLowerCase(), passwordHash, req.body.address.trim(), req.body.role]
  );
  res.status(201).json({ user: result.rows[0] });
}));

adminRouter.get('/users', asyncHandler(async (req, res) => {
  const { sortBy, order } = parseSort(req.query, ['name', 'email', 'address', 'role', 'created_at'], 'name');
  const filters = [];
  const values = [];
  for (const field of ['name', 'email', 'address', 'role']) {
    if (req.query[field]) {
      values.push(`%${String(req.query[field]).trim()}%`);
      filters.push(`${field} ILIKE $${values.length}`);
    }
  }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const result = await query(
    `SELECT id, name, email, address, role, created_at
     FROM users
     ${where}
     ORDER BY ${sortBy} ${order}`,
    values
  );
  res.json({ users: result.rows });
}));

adminRouter.get('/users/:id', asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT u.id, u.name, u.email, u.address, u.role,
            CASE WHEN u.role = 'owner' THEN COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0) ELSE NULL END AS rating
     FROM users u
     LEFT JOIN stores s ON s.owner_id = u.id
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE u.id = $1
     GROUP BY u.id`,
    [req.params.id]
  );
  if (!result.rows[0]) throw httpError(404, 'User not found.');
  res.json({ user: result.rows[0] });
}));

adminRouter.post('/stores', asyncHandler(async (req, res) => {
  assertStorePayload(req.body);
  const ownerId = req.body.ownerId || null;
  if (ownerId) {
    const owner = await query('SELECT id FROM users WHERE id = $1 AND role = $2', [ownerId, 'owner']);
    if (!owner.rows[0]) throw httpError(400, 'Owner must be a store owner user.');
  }
  const result = await query(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, address, owner_id, created_at`,
    [req.body.name.trim(), req.body.email.trim().toLowerCase(), req.body.address.trim(), ownerId]
  );
  res.status(201).json({ store: result.rows[0] });
}));

adminRouter.get('/stores', asyncHandler(async (req, res) => {
  const { sortBy, order } = parseSort(req.query, ['name', 'email', 'address', 'rating', 'created_at'], 'name');
  const filters = [];
  const values = [];
  for (const field of ['name', 'email', 'address']) {
    if (req.query[field]) {
      values.push(`%${String(req.query[field]).trim()}%`);
      filters.push(`s.${field} ILIKE $${values.length}`);
    }
  }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const result = await query(
    `SELECT s.id, s.name, s.email, s.address, s.owner_id,
            COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0) AS rating,
            COUNT(r.id)::int AS rating_count
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     ${where}
     GROUP BY s.id
     ORDER BY ${sortBy === 'rating' ? 'rating' : `s.${sortBy}`} ${order}`,
    values
  );
  res.json({ stores: result.rows });
}));
