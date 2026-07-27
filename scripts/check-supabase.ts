import { getSupabaseClient } from '../lib/services/supabase';

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
    process.exit(1);
  }
  try {
    const client = getSupabaseClient();
    const { error } = await client.from('products').select('id', { head: true, count: 'exact' });
    if (error) throw error;
    console.log('Supabase connection OK');
  } catch (err) {
    console.error('Supabase connection failed:', err);
    process.exit(1);
  }
}

main();
