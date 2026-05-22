import bcrypt from 'bcryptjs';
import { pool, query } from './pool.js';

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) NOT NULL CHECK (char_length(name) BETWEEN 20 AND 60),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  address VARCHAR(400) NOT NULL CHECK (char_length(address) <= 400),
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'user', 'owner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stores (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  address VARCHAR(400) NOT NULL CHECK (char_length(address) <= 400),
  owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ratings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, store_id)
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_name ON users(name);
CREATE INDEX IF NOT EXISTS idx_stores_name ON stores(name);
CREATE INDEX IF NOT EXISTS idx_ratings_store_id ON ratings(store_id);
`;

async function ensureUser({ name, email, address, role }) {
  const passwordHash = await bcrypt.hash('Password@123', 12);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
     RETURNING id`,
    [name, email, passwordHash, address, role]
  );
  return result.rows[0].id;
}

async function main() {
  await query(schema);

  const adminId = await ensureUser({
    name: 'System Administrator Demo',
    email: 'admin@store.test',
    address: '100 Admin Avenue, Demo City',
    role: 'admin'
  });

  const userId = await ensureUser({
    name: 'Normal Platform User Demo',
    email: 'user@store.test',
    address: '200 User Street, Demo City',
    role: 'user'
  });

  const ownerId = await ensureUser({
    name: 'Registered Store Owner Demo',
    email: 'owner@store.test',
    address: '300 Owner Road, Demo City',
    role: 'owner'
  });

  const store = await query(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET owner_id = EXCLUDED.owner_id
     RETURNING id`,
    ['Demo Central Grocery', 'central@store.test', '11 Market Lane, Demo City', ownerId]
  );

  await query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, store_id) DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()`,
    [userId, store.rows[0].id, 4]
  );

  console.log(`Database ready. Demo admin id: ${adminId}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
