import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function resolveEnvValue(
  env: Record<string, string>,
  priorityKeys: string[],
  suffixPattern: RegExp
): string {
  for (const key of priorityKeys) {
    const val = env[key] || process.env[key];
    if (val && val.trim()) return val.trim();
  }
  for (const source of [env, process.env]) {
    for (const [k, v] of Object.entries(source)) {
      if (suffixPattern.test(k) && typeof v === 'string' && v.trim()) {
        return v.trim();
      }
    }
  }
  return '';
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const resolvedSupabaseUrl = resolveEnvValue(
    env,
    ['VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL'],
    /_SUPABASE_URL$/
  );

  const resolvedSupabaseAnonKey = resolveEnvValue(
    env,
    [
      'VITE_SUPABASE_ANON_KEY',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'SUPABASE_ANON_KEY',
      'VITE_SUPABASE_PUBLISHABLE_KEY',
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY',
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      'SUPABASE_PUBLISHABLE_KEY',
    ],
    /_SUPABASE_(ANON|PUBLISHABLE(_DEFAULT)?)_KEY$/
  );

  return {
    plugins: [react()],
    define: {
      __RESOLVED_SUPABASE_URL__: JSON.stringify(resolvedSupabaseUrl),
      __RESOLVED_SUPABASE_ANON_KEY__: JSON.stringify(resolvedSupabaseAnonKey),
    },
    server: {
      port: 5173,
      host: true,
    },
  };
});
