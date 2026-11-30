import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import pg from 'pg';

const {Client} = pg;

async function main() {
  const sqlPath = path.resolve(process.cwd(), 'supabase/schema.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const client = new Client({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    ssl: {rejectUnauthorized: false},
  });

  await client.connect();
  console.log('Connected to Supabase PostgreSQL');
  await client.query(sql);
  console.log('Applied supabase/schema.sql successfully');

  const playersRes = await client.query('select count(*)::int as cnt from public.lc_players');
  const coachesRes = await client.query('select count(*)::int as cnt from public.lc_coaches');
  const gamesRes = await client.query('select count(*)::int as cnt from public.lc_shared_games');

  console.log(
    `Verified rows -> lc_players: ${playersRes.rows[0].cnt}, lc_coaches: ${coachesRes.rows[0].cnt}, lc_shared_games: ${gamesRes.rows[0].cnt}`
  );
  await client.end();
}

main().catch((err) => {
  console.error('Supabase bootstrap failed:', err.message);
  process.exit(1);
});
