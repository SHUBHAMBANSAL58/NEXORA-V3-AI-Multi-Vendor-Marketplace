import type http from 'node:http';
import type { InlineConfig } from 'vite';

export interface ServerResolutionInput {
  argv?: string[];
  env?: Record<string, string | undefined>;
}

function readCliFlag(argv: string[], flag: string): string | undefined {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === flag && i + 1 < argv.length) {
      const next = argv[i + 1];
      if (next && !next.startsWith('-')) {
        return next;
      }
    }
    if (arg.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1);
    }
  }
  return undefined;
}

export function resolveServerPort(input: ServerResolutionInput = {}): number {
  const argv = input.argv ?? process.argv.slice(2);
  const env = input.env ?? process.env;

  const cliPortRaw = readCliFlag(argv, '--port');
  if (cliPortRaw) {
    const cliPort = Number(cliPortRaw);
    if (Number.isInteger(cliPort) && cliPort > 0 && cliPort <= 65535) {
      return cliPort;
    }
  }

  const defaultAppPortRaw = Number(env.DEFAULT_APP_PORT);
  const fallbackPort =
    Number.isInteger(defaultAppPortRaw) && defaultAppPortRaw > 0 && defaultAppPortRaw <= 65535
      ? defaultAppPortRaw
      : 3000;

  const envPortRaw = Number(env.PORT);
  const hasValidEnvPort = Number.isInteger(envPortRaw) && envPortRaw > 0 && envPortRaw <= 65535;
  const nginxPortRaw = Number(env.NGINX_PORT);
  const isProduction = env.NODE_ENV === 'production';

  // In containerized dev environments, the outer shell may export PORT=8080 for nginx
  // while the internal Express/Vite app must listen on DEFAULT_APP_PORT (3000).
  if (
    !isProduction &&
    hasValidEnvPort &&
    Number.isInteger(nginxPortRaw) &&
    envPortRaw === nginxPortRaw &&
    fallbackPort !== nginxPortRaw
  ) {
    return fallbackPort;
  }

  return hasValidEnvPort ? envPortRaw : fallbackPort;
}

export function resolveServerHost(input: ServerResolutionInput = {}): string {
  const argv = input.argv ?? process.argv.slice(2);
  const env = input.env ?? process.env;

  const cliHost = readCliFlag(argv, '--host');
  if (cliHost && cliHost.trim()) {
    return cliHost.trim();
  }

  if (env.HOST && env.HOST.trim()) {
    return env.HOST.trim();
  }

  return '0.0.0.0';
}

export function resolveViteAllowedHosts(
  env: Record<string, string | undefined> = process.env
): string[] {
  const hosts = new Set<string>(['localhost', '127.0.0.1', '.localhost']);

  if (env.APP_URL) {
    try {
      const parsed = new URL(env.APP_URL);
      if (parsed.hostname) {
        hosts.add(parsed.hostname);
      }
    } catch {
      // Ignore malformed APP_URL values safely.
    }
  }

  if (env.NG_ALLOWED_HOSTS) {
    for (const rawHost of env.NG_ALLOWED_HOSTS.split(',')) {
      const clean = rawHost.trim();
      if (clean) {
        hosts.add(clean);
      }
    }
  }

  return Array.from(hosts);
}

export function buildViteServerOptions(params: {
  httpServer: http.Server;
  port: number;
  disableHmr: boolean;
  env?: Record<string, string | undefined>;
}): InlineConfig {
  const { httpServer, port, disableHmr, env = process.env } = params;
  const allowedHosts = resolveViteAllowedHosts(env);

  return {
    server: {
      middlewareMode: true,
      port,
      allowedHosts,
      hmr: !disableHmr,
      ws: { server: httpServer },
      ...(disableHmr ? { watch: null } : {}),
    },
    appType: 'spa',
  };
}
