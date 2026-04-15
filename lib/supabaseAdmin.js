import { createClient } from '@supabase/supabase-js';

const supabaseUrl        = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const MAX_NETWORK_RETRIES = 2;
const BASE_RETRY_DELAY_MS = 250;

function isRetryableNetworkError(error) {
  const message = String(error?.message || '').toLowerCase();
  const causeMessage = String(error?.cause?.message || '').toLowerCase();
  const causeCode = String(error?.cause?.code || '').toLowerCase();
  const stackText = `${message} ${causeMessage} ${causeCode}`;

  return (
    stackText.includes('fetch failed') ||
    stackText.includes('und_err_socket') ||
    stackText.includes('socket') ||
    stackText.includes('econnreset') ||
    stackText.includes('etimedout') ||
    stackText.includes('eai_again')
  );
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fetchWithRetry(input, init) {
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_NETWORK_RETRIES; attempt += 1) {
    try {
      return await globalThis.fetch(input, init);
    } catch (error) {
      lastError = error;
      const retryable = isRetryableNetworkError(error);

      if (!retryable || attempt >= MAX_NETWORK_RETRIES) {
        throw error;
      }

      const delayMs = BASE_RETRY_DELAY_MS * (attempt + 1);
      console.warn(
        `[supabaseAdmin] transient fetch error; retrying ` +
        `(${attempt + 1}/${MAX_NETWORK_RETRIES + 1}) in ${delayMs}ms`
      );
      await wait(delayMs);
    }
  }

  throw lastError;
}

// Server-side only — bypasses RLS, never expose to client
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  global: { fetch: fetchWithRetry },
});
