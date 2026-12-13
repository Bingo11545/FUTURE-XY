import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {
  API_ORIGIN_ENV_NAMES,
  PRODUCTION_API_ORIGIN,
  assertProductionApiOrigin,
  productionOriginProblem,
  resolveApiOrigin,
} from '../../shared/src/config/apiOrigin.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const distAssets = path.resolve(here, '../dist/assets');
const REAL_BACKEND = 'https://future-xy.app.aletcloud.com';

test('development accepts a configured local backend', () => {
  assert.equal(
    resolveApiOrigin({ configured: 'http://127.0.0.1:5000', isProduction: false }),
    'http://127.0.0.1:5000',
  );
  assert.equal(
    resolveApiOrigin({ configured: 'http://localhost:5000/', isProduction: false }),
    'http://localhost:5000',
  );
});

test('development without configuration keeps the relative proxy path', () => {
  assert.equal(resolveApiOrigin({ configured: '', isProduction: false }), '');
  assert.equal(resolveApiOrigin({ configured: undefined, isProduction: false }), '');
});

test('production rejects every local or dev-server value', () => {
  const bad = [
    'http://127.0.0.1:5000',
    'http://127.0.0.1:5173',
    'http://localhost:5173',
    'http://localhost:5000',
    'http://0.0.0.0:5000',
    'https://app.local',
    'https://app.localhost',
    'https://example.com:5173',
    'http://future-xy.app.aletcloud.com',
    'not a url',
    'ftp://example.com',
  ];

  for (const value of bad) {
    assert.throws(
      () => resolveApiOrigin({ configured: value, isProduction: true }),
      /\[env\]/,
      `expected "${value}" to be rejected in production`,
    );
    assert.notEqual(productionOriginProblem(value), '');
  }
});

test('production uses the configured backend and drops extra path parts', () => {
  assert.equal(
    resolveApiOrigin({ configured: 'https://api.example.com/', isProduction: true }),
    'https://api.example.com',
  );
  assert.throws(
    () => resolveApiOrigin({ configured: 'https://api.example.com/api/v1', isProduction: true }),
    /bare origin/,
  );
});

test('production with no value and no fallback fails instead of guessing', () => {
  assert.throws(
    () => resolveApiOrigin({ configured: '', isProduction: true, fallback: '' }),
    /missing/i,
  );
  assert.throws(() => resolveApiOrigin({ isProduction: true, fallback: '' }), /\[env\]/);
});

test('production with no value uses the real deployed backend', () => {
  assert.equal(resolveApiOrigin({ configured: '', isProduction: true }), REAL_BACKEND);
  assert.equal(PRODUCTION_API_ORIGIN, REAL_BACKEND);
});

test('the build guard reads every accepted variable name', () => {
  assert.equal(assertProductionApiOrigin({}), REAL_BACKEND);
  assert.deepEqual(API_ORIGIN_ENV_NAMES, ['VITE_API_URL', 'VITE_API_BASE_URL', 'VITEAPIURL']);

  for (const name of API_ORIGIN_ENV_NAMES) {
    assert.equal(assertProductionApiOrigin({ [name]: 'https://api.example.com' }), 'https://api.example.com');
  }

  // HTTP is rejected first, so both local values stop the build.
  assert.throws(() => assertProductionApiOrigin({ VITE_API_URL: 'http://127.0.0.1:5173' }), /\[env\]/);
  assert.throws(() => assertProductionApiOrigin({ VITEAPIURL: 'http://localhost:5173' }), /\[env\]/);
  assert.throws(() => assertProductionApiOrigin({ VITE_API_BASE_URL: 'http://api.example.com' }), /https/);
  assert.throws(() => assertProductionApiOrigin({ VITE_API_URL: 'https://localhost:5173' }), /local address/);
});

test('the built bundle contains no localhost or dev-server API URL', { skip: !existsSync(distAssets) }, () => {
  const files = readdirSync(distAssets).filter((name) => name.endsWith('.js'));
  assert.ok(files.length > 0, 'expected at least one built JS file');

  // "http://localhost" with no port is a react-router internal default and no
  // API call. The check targets API base URLs, which always carry a port or host.
  const forbidden = ['http://localhost:', 'http://127.0.0.1', 'http://0.0.0.0', ':5173', ':5174'];
  let foundBackend = false;

  for (const name of files) {
    const source = readFileSync(path.join(distAssets, name), 'utf8');
    for (const needle of forbidden) {
      assert.equal(source.includes(needle), false, `${name} must not contain ${needle}`);
    }
    if (source.includes('future-xy.app.aletcloud.com')) foundBackend = true;
  }

  assert.equal(foundBackend, true, 'expected the production API origin in the bundle');
});
