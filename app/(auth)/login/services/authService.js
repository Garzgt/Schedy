import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function getAuthClient(rememberMe = false) {
  if (typeof window === 'undefined') {
    return createClient(supabaseUrl, supabaseKey);
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      storage: rememberMe ? window.localStorage : window.sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export async function loginAdmin(email, password, rememberMe = false) {
  const client = getAuthClient(rememberMe);

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw 'Invalid email or password.';
  return data;
}

export async function logoutAdmin() {
  const localClient = getAuthClient(true);
  const sessionClient = getAuthClient(false);

  await Promise.all([
    localClient.auth.signOut(),
    sessionClient.auth.signOut(),
  ]);
}

export async function getSession() {
  const localClient = getAuthClient(true);
  const sessionClient = getAuthClient(false);

  const [localSession, sessionSession] = await Promise.all([
    localClient.auth.getSession(),
    sessionClient.auth.getSession(),
  ]);

  return localSession.data.session || sessionSession.data.session;
}

export async function getUser() {
  const localClient = getAuthClient(true);
  const sessionClient = getAuthClient(false);

  const [localUser, sessionUser] = await Promise.all([
    localClient.auth.getUser(),
    sessionClient.auth.getUser(),
  ]);

  return localUser.data.user || sessionUser.data.user;
}