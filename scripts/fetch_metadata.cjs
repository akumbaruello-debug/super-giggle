const { createClient } = require('@supabase/supabase-js');
const url = process.env.SUPABASE_URL || 'https://pigolhuuhelblmyfyacf.supabase.co';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sb = createClient(url, key);

(async () => {
  try {
    const queries = {
      functions: `SELECT proname FROM pg_proc WHERE pronamespace = 'public'::regnamespace;`,
      triggers: `SELECT trigger_name FROM information_schema.triggers WHERE trigger_schema = 'public';`,
      rls: `SELECT table_name, bool_or(pol.polenabled) AS rls_enabled FROM pg_policies pol WHERE pol.polname IS NOT NULL GROUP BY table_name;`,
      policies: `SELECT tablename, policyname, permissive, command, roles, usingqual, withcheck FROM pg_policies WHERE schemaname='public';`
    };

    for (const [key, query] of Object.entries(queries)) {
      const { data, error } = await sb.rpc('supabase_functions.rpc_query', { query });
      console.log(`\n=== ${key.toUpperCase()} ===`);
      if (error) console.error(error.message);
      else console.dir(data, { depth: null });
    }
  } catch (err) {
    console.error('Failed to fetch metadata:', err);
  }
})();