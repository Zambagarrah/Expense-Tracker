import pg from 'pg';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  return new pg.Pool({ connectionString, max: 10 });
}

/** Creates tables if they do not exist. Safe to run on every start. */
export async function migrate(pool) {
  const sql = readFileSync(path.join(here, 'schema.sql'), 'utf8');
  await pool.query(sql);
}
