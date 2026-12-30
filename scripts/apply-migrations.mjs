import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false }
});

async function runMigrations() {
  const migrationsDir = 'supabase/migrations';
  const files = fs.readdirSync(migrationsDir).sort();

  console.log(`Found ${files.length} migrations.`);

  for (const file of files) {
    if (!file.endsWith('.sql')) continue;

    console.log(`Applying ${file}...`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

    const { error } = await supabase.rpc('exec_sql', { sql_query: sql });

    if (error) {
      if (error.message.includes('exec_sql') && error.message.includes('not found')) {
        console.log('exec_sql RPC not found. Attempting direct query via /rest/v1/rpc/exec_sql is not possible without the function existing. You must run the initial schema via the Supabase Dashboard SQL Editor.');
        process.exit(1);
      }
      console.error(`Error in ${file}:`, error.message);
      // We don't exit here because some migrations might be "already exists" errors if partially run
    }
  }
}

// Direct SQL execution via REST isn't supported without a wrapper function.
// Since we don't have the CLI, the best way to "create the project" (schema)
// is to ask the user to paste the schema into the SQL editor once,
// or we provide a script that uses a library if available.
console.log('To initialize the database, please paste the contents of your migrations into the Supabase SQL Editor.');
console.log('I will prepare a single SQL file for you to paste.');
