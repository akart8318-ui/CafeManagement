import { createClient, SupabaseClient } from '@supabase/supabase-js';

declare const __RESOLVED_SUPABASE_URL__: string | undefined;
declare const __RESOLVED_SUPABASE_ANON_KEY__: string | undefined;

const buildUrl =
  (typeof __RESOLVED_SUPABASE_URL__ !== 'undefined' && __RESOLVED_SUPABASE_URL__) ||
  import.meta.env.VITE_SUPABASE_URL ||
  '';

const buildAnonKey =
  (typeof __RESOLVED_SUPABASE_ANON_KEY__ !== 'undefined' && __RESOLVED_SUPABASE_ANON_KEY__) ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

function isValidSupabaseCreds(url: string, key: string): boolean {
  return Boolean(
    url &&
      key &&
      url.startsWith('http') &&
      url !== 'https://your-project.supabase.co' &&
      !url.includes('placeholder') &&
      !key.includes('your-anon-public-key')
  );
}

export let isSupabaseConfigured = isValidSupabaseCreds(buildUrl, buildAnonKey);
export let supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(buildUrl, buildAnonKey)
  : null;

let runtimeInitPromise: Promise<boolean> | null = null;

export function setRuntimeSupabaseCredentials(url: string, key: string): boolean {
  if (!isValidSupabaseCreds(url, key)) return false;
  supabase = createClient(url.trim(), key.trim());
  isSupabaseConfigured = true;
  return true;
}

export async function ensureSupabaseInitialized(): Promise<boolean> {
  if (isSupabaseConfigured && supabase) return true;
  if (runtimeInitPromise) return runtimeInitPromise;

  runtimeInitPromise = (async () => {
    try {
      const res = await fetch('/api/config', { cache: 'no-store' });
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await res.json();
          if (setRuntimeSupabaseCredentials(data.supabaseUrl || '', data.supabaseAnonKey || '')) {
            return true;
          }
        }
      }
    } catch {
      // Ignore in non-Vercel local dev without /api/config
    }
    return false;
  })();

  return runtimeInitPromise;
}
