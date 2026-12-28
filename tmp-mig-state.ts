import 'dotenv/config';
import { Pool } from 'pg';
const u = new URL(process.env.DATABASE_URL!);
if (process.env.DB_PASSWORD) u.password = process.env.DB_PASSWORD;
const pool = new Pool({
  user: decodeURIComponent(u.username),
  password: decodeURIComponent(u.password),
  host: u.hostname,
  port: parseInt(u.port, 10) || 5432,
  database: u.pathname.replace(/^\//, ''),
  ssl: { rejectUnauthorized: false },
});
pool.query(`
  SELECT migration_name, finished_at, checksum, applied_steps_count, rolled_back_at
  FROM _prisma_migrations
  ORDER BY finished_at ASC
`).then(rowRes => {
  console.log('=== rows (' + rowRes.rows.length + ') ===');
  if (rowRes.rows.length === 0) console.log('  (empty — no migrations recorded)');
  rowRes.rows.forEach(r => console.log('  ', JSON.stringify(r)));
  return pool.end();
}).catch(e => { console.log('DB error:', e.message); pool.end(); });
