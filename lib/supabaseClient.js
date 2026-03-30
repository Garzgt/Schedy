import { createClient } from '@supabase/supabase-js';

const supabaseUrl     = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('==================== SUPABASE CLIENT INIT ====================');
console.log('[supabaseClient] Initializing...');
console.log('[supabaseClient] URL:', supabaseUrl);
console.log('[supabaseClient] Anon Key:', supabaseAnonKey?.substring(0, 20) + '...');
console.log('[supabaseClient] Anon Key exists:', !!supabaseAnonKey);
console.log('[supabaseClient] Environment:', process.env.NODE_ENV);
console.log('[supabaseClient] Window exists:', typeof window !== 'undefined');

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ [supabaseClient] CRITICAL: Missing environment variables!');
  console.error('[supabaseClient] NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl);
  console.error('[supabaseClient] NEXT_PUBLIC_SUPABASE_ANON_KEY exists:', !!supabaseAnonKey);
  throw new Error('Supabase environment variables are missing');
}

// Browser-side client — uses anon key + RLS
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

console.log('✅ [supabaseClient] Client created successfully');
console.log('==============================================================');