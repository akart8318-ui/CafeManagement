import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { idbGet, idbSet, idbDelete } from './idb';

declare const __RESOLVED_SUPABASE_URL__: string | undefined;
declare const __RESOLVED_SUPABASE_ANON_KEY__: string | undefined;

const RUNTIME_CREDS_IDB_KEY = 'runtime_supabase_creds';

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

export function setRuntimeSupabaseCredentials(
  url: string,
  key: string,
  persist: boolean = true
): boolean {
  const cleanUrl = url.trim();
  const cleanKey = key.trim();
  if (!isValidSupabaseCreds(cleanUrl, cleanKey)) return false;

  supabase = createClient(cleanUrl, cleanKey);
  isSupabaseConfigured = true;
  if (persist) {
    idbSet(RUNTIME_CREDS_IDB_KEY, { url: cleanUrl, anonKey: cleanKey }).catch(() => {});
  }
  return true;
}

export async function clearRuntimeSupabaseCredentials(): Promise<void> {
  await idbDelete(RUNTIME_CREDS_IDB_KEY);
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
          if (
            setRuntimeSupabaseCredentials(
              data.supabaseUrl || '',
              data.supabaseAnonKey || '',
              false
            )
          ) {
            return true;
          }
        }
      }
    } catch {
      // Ignore in non-Vercel local dev without /api/config
    }

    try {
      const saved = await idbGet<{ url?: string; anonKey?: string }>(RUNTIME_CREDS_IDB_KEY);
      if (saved?.url && saved?.anonKey) {
        if (setRuntimeSupabaseCredentials(saved.url, saved.anonKey, false)) {
          return true;
        }
      }
    } catch {
      // Ignore IDB read issues
    }

    return false;
  })();

  return runtimeInitPromise;
}
