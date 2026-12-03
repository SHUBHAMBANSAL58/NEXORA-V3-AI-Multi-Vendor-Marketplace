import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const rootDir = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

function getAllowedHosts(): string[] {
  const hosts = new Set<string>(['localhost', '127.0.0.1', '.localhost']);
  if (process.env.APP_URL) {
    try {
      const parsed = new URL(process.env.APP_URL);
      if (parsed.hostname) {
        hosts.add(parsed.hostname);
      }
    } catch {
      // Ignore malformed APP_URL values safely.
    }
  }
  if (process.env.NG_ALLOWED_HOSTS) {
    for (const rawHost of process.env.NG_ALLOWED_HOSTS.split(',')) {
      const clean = rawHost.trim();
      if (clean) {
        hosts.add(clean);
      }
    }
  }
  return Array.from(hosts);
}

export default defineConfig(() => {
  const disableHmr = process.env.DISABLE_HMR === 'true';

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      allowedHosts: getAllowedHosts(),
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: !disableHmr,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: disableHmr ? null : {},
    },
  };
});
