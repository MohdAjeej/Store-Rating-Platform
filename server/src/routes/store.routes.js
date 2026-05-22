import { Router } from 'express';
import { query } from '../db/pool.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { parseSort } from '../utils/sort.js';
import { validateRating } from '../validation.js';

export const storeRouter = Router();

storeRouter.get('/', authenticate, asyncHandler(async (req, res) => {
  const { sortBy, order } = parseSort(req.query, ['name', 'address', 'rating'], 'name');
  const filters = [];
  const values = [req.user.id];

  if (req.query.search) {
    values.push(`%${String(req.query.search).trim()}%`);
    filters.push(`(s.name ILIKE $${values.length} OR s.address ILIKE $${values.length})`);
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const result = await query(
    `SELECT s.id, s.name, s.email, s.address,
            COALESCE(ROUND(AVG(r.rating)::numeric, 2), 0) AS rating,
            COUNT(r.id)::int AS rating_count,
            ur.rating AS user_rating
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = $1
     ${where}
     GROUP BY s.id, ur.rating
     ORDER BY ${sortBy === 'rating' ? 'rating' : `s.${sortBy}`} ${order}`,
    values
  );
  res.json({ stores: result.rows });
}));

storeRouter.put('/:id/rating', authenticate, authorize('user'), asyncHandler(async (req, res) => {
  if (!validateRating(req.body.rating)) throw httpError(400, 'Rating must be an integer between 1 and 5.');
  const store = await query('SELECT id FROM stores WHERE id = $1', [req.params.id]);
  if (!store.rows[0]) throw httpError(404, 'Store not found.');

  const result = await query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, store_id)
     DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()
     RETURNING id, user_id, store_id, rating`,
    [req.user.id, req.params.id, Number(req.body.rating)]
  );
  res.json({ rating: result.rows[0] });
}));

storeRouter.get('/owner/dashboard', authenticate, authorize('owner'), asyncHandler(async (req, res) => {
  const storeResult = await query('SELECT id, name, email, address FROM stores WHERE owner_id = $1 LIMIT 1', [req.user.id]);
  const store = storeResult.rows[0];
  if (!store) {
    res.json({ store: null, averageRating: 0, ratings: [] });
    return;
  }

  const ratings = await query(
    `SELECT r.id, r.rating, r.created_at, r.updated_at,
            u.id AS user_id, u.name AS user_name, u.email AS user_email, u.address AS user_address
     FROM ratings r
     JOIN users u ON u.id = r.user_id
     WHERE r.store_id = $1
     ORDER BY r.updated_at DESC`,
    [store.id]
  );
  const average = await query(
    'SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0) AS average_rating FROM ratings WHERE store_id = $1',
    [store.id]
  );
  res.json({ store, averageRating: average.rows[0].average_rating, ratings: ratings.rows });
}));
