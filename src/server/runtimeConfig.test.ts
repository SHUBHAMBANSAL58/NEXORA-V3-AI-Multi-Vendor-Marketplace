import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildViteServerOptions,
  resolveServerHost,
  resolveServerPort,
  resolveViteAllowedHosts,
} from './runtimeConfig';

test('resolveServerPort prefers explicit CLI --port flag', () => {
  assert.equal(
    resolveServerPort({
      argv: ['--port', '3000', '--host', '0.0.0.0'],
      env: { PORT: '8080', NGINX_PORT: '8080', NODE_ENV: 'development' },
    }),
    3000
  );

  assert.equal(
    resolveServerPort({
      argv: ['--port=4123'],
      env: { PORT: '3000', NODE_ENV: 'development' },
    }),
    4123
  );
});

test('resolveServerPort avoids colliding with NGINX_PORT in dev shell while honoring production PORT', () => {
  assert.equal(
    resolveServerPort({
      argv: [],
      env: {
        PORT: '8080',
        NGINX_PORT: '8080',
        DEFAULT_APP_PORT: '3000',
        NODE_ENV: 'development',
      },
    }),
    3000
  );

  assert.equal(
    resolveServerPort({
      argv: [],
      env: {
        PORT: '8080',
        NGINX_PORT: '8080',
        DEFAULT_APP_PORT: '3000',
        NODE_ENV: 'production',
      },
    }),
    8080
  );
});

test('resolveServerHost parses CLI --host and defaults to 0.0.0.0', () => {
  assert.equal(resolveServerHost({ argv: ['--host', '127.0.0.1'], env: {} }), '127.0.0.1');
  assert.equal(resolveServerHost({ argv: ['--host=0.0.0.0'], env: {} }), '0.0.0.0');
  assert.equal(resolveServerHost({ argv: [], env: {} }), '0.0.0.0');
});

test('resolveViteAllowedHosts includes local defaults, APP_URL host, and NG_ALLOWED_HOSTS', () => {
  const hosts = resolveViteAllowedHosts({
    APP_URL: 'https://ais-dev-example-123.asia-east1.run.app',
    NG_ALLOWED_HOSTS: 'preview.example.com, custom.local',
  });
  assert.ok(hosts.includes('localhost'));
  assert.ok(hosts.includes('127.0.0.1'));
  assert.ok(hosts.includes('ais-dev-example-123.asia-east1.run.app'));
  assert.ok(hosts.includes('preview.example.com'));
  assert.ok(hosts.includes('custom.local'));
});

test('buildViteServerOptions attaches ws to httpServer and disables file watch/HMR when DISABLE_HMR=true', () => {
  const httpServer = http.createServer();
  try {
    const disabledHmrConfig = buildViteServerOptions({
      httpServer,
      port: 3000,
      disableHmr: true,
      env: { APP_URL: 'https://ais-dev-example.run.app' },
    });

    assert.equal(disabledHmrConfig.appType, 'spa');
    assert.equal(disabledHmrConfig.server?.middlewareMode, true);
    assert.equal(disabledHmrConfig.server?.port, 3000);
    assert.equal(disabledHmrConfig.server?.hmr, false);
    assert.equal(disabledHmrConfig.server?.watch, null);
    assert.deepEqual(disabledHmrConfig.server?.ws, { server: httpServer });

    const enabledHmrConfig = buildViteServerOptions({
      httpServer,
      port: 3000,
      disableHmr: false,
      env: {},
    });

    assert.equal(enabledHmrConfig.server?.hmr, true);
    assert.equal(enabledHmrConfig.server?.watch, undefined);
    assert.deepEqual(enabledHmrConfig.server?.ws, { server: httpServer });
  } finally {
    httpServer.close();
  }
});
