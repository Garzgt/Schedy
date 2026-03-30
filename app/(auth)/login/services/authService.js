import { supabase } from '@/lib/supabaseClient';

const REMEMBER_ME_KEY = 'schedy_remember_me';

export async function loginAdmin(email, password, rememberMe = false) {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(REMEMBER_ME_KEY, rememberMe ? 'true' : 'false');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw 'Invalid email or password.';

    return data;
  } catch (err) {
    throw typeof err === 'string' ? err : 'Invalid email or password.';
  }
}

export async function logoutAdmin() {
  try {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(REMEMBER_ME_KEY);
    }
    await supabase.auth.signOut();
  } catch (err) {
    console.error('[logoutAdmin] error:', err);
  }
}

export async function getSession() {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  } catch (err) {
    console.error('[getSession] error:', err);
    return null;
  }
}

export async function getUser() {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  } catch (err) {
    console.error('[getUser] error:', err);
    return null;
  }
}