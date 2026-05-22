# Store Rating Platform

Full-stack coding challenge implementation with Express, PostgreSQL, and React.

## Features

- Single login for System Administrator, Normal User, and Store Owner roles.
- Normal user signup, store search, rating submission and modification.
- Admin dashboard with user, store, and rating totals.
- Admin management for users and stores with filters and sortable tables.
- Store owner dashboard with average rating and users who rated their store.
- Shared validation rules for name, email, address, password, and rating.

## Prerequisites

- Node.js 20+
- PostgreSQL running locally or remotely

## Setup

1. Copy the server environment file:

   ```bash
   cp server/.env.example server/.env
   ```

2. Update `server/.env` with your PostgreSQL connection string.

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create tables and seed demo data:

   ```bash
   npm --workspace server run db:setup
   ```

5. Start both apps:

   ```bash
   npm run dev
   ```

Frontend: http://localhost:5173  
Backend: http://localhost:5000

## Demo Accounts

All seed passwords use `Password@123`.

- Admin: `admin@store.test`
- Normal user: `user@store.test`
- Store owner: `owner@store.test`

