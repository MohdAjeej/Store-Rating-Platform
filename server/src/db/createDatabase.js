import pg from 'pg';
import { env } from '../config/env.js';

const targetUrl = new URL(env.databaseUrl);
const databaseName = targetUrl.pathname.slice(1);
targetUrl.pathname = '/postgres';

const client = new pg.Client({ connectionString: targetUrl.toString() });

function quoteIdentifier(identifier) {
  return `"${identifier.replace(/"/g, '""')}"`;
}

try {
  await client.connect();
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [databaseName]);
  if (!exists.rows.length) {
    await client.query(`CREATE DATABASE ${quoteIdentifier(databaseName)}`);
    console.log(`Created database ${databaseName}.`);
  } else {
    console.log(`Database ${databaseName} already exists.`);
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
