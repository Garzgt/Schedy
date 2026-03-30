import { supabase } from '@/lib/supabaseClient';

const REMEMBER_ME_KEY = 'schedy_remember_me';

export async function loginAdmin(email, password, rememberMe = false) {
  console.log('==================== AUTH SERVICE LOGIN ====================');
  console.log('[authService.loginAdmin] ⏳ Starting login...');
  console.log('[authService.loginAdmin] 📧 Email:', email);
  console.log('[authService.loginAdmin] 🔐 Password length:', password?.length);
  console.log('[authService.loginAdmin] 💾 RememberMe:', rememberMe);
  console.log('[authService.loginAdmin] 🌍 Environment:', process.env.NODE_ENV);
  console.log('[authService.loginAdmin] 🖥️ Window exists:', typeof window !== 'undefined');

  try {
    // Store the preference
    if (typeof window !== 'undefined') {
      console.log('[authService.loginAdmin] 💾 Storing remember me preference...');
      localStorage.setItem(REMEMBER_ME_KEY, rememberMe ? 'true' : 'false');
      console.log('[authService.loginAdmin] ✅ Remember me stored');
    }

    console.log('[authService.loginAdmin] 🔄 Calling supabase.auth.signInWithPassword...');
    console.log('[authService.loginAdmin] 📡 Supabase client exists:', !!supabase);
    console.log('[authService.loginAdmin] 📡 Supabase auth exists:', !!supabase?.auth);

    const startTime = Date.now();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    const duration = Date.now() - startTime;

    console.log('[authService.loginAdmin] ⏱️ Request duration:', duration + 'ms');
    console.log('[authService.loginAdmin] 📦 Supabase response received');
    console.log('[authService.loginAdmin] 📦 Data:', data);
    console.log('[authService.loginAdmin] 📦 Error:', error);
    console.log('[authService.loginAdmin] ✅ Has session:', !!data?.session);
    console.log('[authService.loginAdmin] ✅ Has user:', !!data?.user);
    console.log('[authService.loginAdmin] ✅ Access token exists:', !!data?.session?.access_token);

    if (error) {
      console.error('❌ [authService.loginAdmin] Supabase auth error:', error);
      console.error('[authService.loginAdmin] Error code:', error.code);
      console.error('[authService.loginAdmin] Error message:', error.message);
      console.error('[authService.loginAdmin] Error status:', error.status);
      throw 'Invalid email or password.';
    }

    if (!data?.session) {
      console.error('❌ [authService.loginAdmin] No session returned');
      throw 'Login failed: No session returned';
    }

    console.log('✅ [authService.loginAdmin] Login successful!');
    console.log('[authService.loginAdmin] User ID:', data.user?.id);
    console.log('[authService.loginAdmin] User email:', data.user?.email);
    console.log('==============================================================');
    return data;

  } catch (err) {
    console.error('==================== AUTH ERROR ====================');
    console.error('❌ [authService.loginAdmin] Caught error:', err);
    console.error('[authService.loginAdmin] Error type:', typeof err);
    console.error('[authService.loginAdmin] Error name:', err?.name);
    console.error('[authService.loginAdmin] Error message:', err?.message);
    console.error('[authService.loginAdmin] Error stack:', err?.stack);
    console.error('====================================================');
    throw typeof err === 'string' ? err : 'Invalid email or password.';
  }
}

export async function logoutAdmin() {
  console.log('[authService.logoutAdmin] Logging out...');
  try {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(REMEMBER_ME_KEY);
    }
    await supabase.auth.signOut();
    console.log('[authService.logoutAdmin] ✅ Logged out');
  } catch (err) {
    console.error('[authService.logoutAdmin] Error:', err);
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