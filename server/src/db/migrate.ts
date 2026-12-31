import 'dotenv/config';
import path from 'node:path';
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { config } from '../config';
import { backfillPathway } from '../modules/pathway/service';
import * as schema from './schema';

async function main() {
  const pool = new Pool({ connectionString: config.databaseUrl });
  try {
    const db = drizzle(pool, { schema });
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), 'drizzle'),
    });
    await backfillPathway(db);
    // eslint-disable-next-line no-console
    console.log(`Migrations applied to ${config.databaseUrl}`);
  } finally {
    await pool.end();
  }
}

main().catch(error => {
  // eslint-disable-next-line no-console
  console.error('Migration failed', error);
  process.exit(1);
});
