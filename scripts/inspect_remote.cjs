const { createClient } = require('@supabase/supabase-js');
const url = process.env.SUPABASE_URL || 'https://pigolhuuhelblmyfyacf.supabase.co';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sb = createClient(url, key);

(async () => {
  const tables = ['supabase_migrations.schema_migrations', 'schema_migrations', 'supabase_migrations.migrations'];
  for (const t of tables) {
    const { data, error } = await sb.rpc('supabase_functions.rpc_query', { query: `SELECT version, name, inserted_at FROM ${t} ORDER BY version;` });
    console.log(`\n=== ${t} ===`);
    console.log(error ? error.message : JSON.stringify(data, null, 2));
  }

  // List tables in public to confirm what exists
  const { data: tablesData, error: tablesErr } = await sb.rpc('supabase_functions.rpc_query', {
    query: `SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema IN ('public','supabase_migrations') ORDER BY table_schema, table_name;`
  });
  console.log('\n=== TABLES (public + supabase_migrations) ===');
  console.log(tablesErr ? tablesErr.message : JSON.stringify(tablesData, null, 2));
})();
