/**
 * Proof that the post-handshake MongoDB TLS check accepts a correct encrypted
 * connection, including `mongodb+srv://`, and only rejects an explicit
 * `tls: false`.
 *
 * Run: node tests/database-tls.test.mjs  (or `npm run test:db-tls -w backend`)
 *
 * The option-resolution checks use the installed MongoDB driver, so they fail
 * if a driver change stops marking SRV connections as TLS.
 *
 * The last check opens a real TLS connection: a real mongod (in memory) behind
 * a TLS-terminating proxy, with a generated CA. It needs `openssl` and the
 * cached mongod binary; it is skipped, not failed, when either is unavailable.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import tls from 'node:tls';

import mongoose from 'mongoose';

import { assertClientUsesTls, readClientTls } from '../src/config/mongoTls.js';

const { MongoClient } = mongoose.mongo;
const silentLogger = { warn() {} };

class SkipError extends Error {}

const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ ok: true, name });
    console.log(`ok   ${name}`);
  } catch (error) {
    if (error instanceof SkipError) {
      results.push({ ok: true, skipped: true, name });
      console.log(`skip ${name} (${error.message})`);
      return;
    }
    results.push({ ok: false, name, error });
    console.log(`FAIL ${name}\n     ${error.message}`);
  }
}

const productionOptions = {
  tls: true,
  tlsAllowInvalidCertificates: false,
  tlsAllowInvalidHostnames: false,
};

/* ------------------------------------------------ driver option resolution */

await test('mongodb+srv:// resolves tls: true without any tls parameter', () => {
  const client = new MongoClient(
    'mongodb+srv://app:secret@cluster.example.net/future-xy?retryWrites=true&w=majority',
  );
  const resolved = readClientTls(client);
  assert.equal(resolved.tls, true, `driver resolved ${resolved.source}=${resolved.tls}`);
  assert.doesNotThrow(() => assertClientUsesTls(client, { logger: silentLogger }));
});

await test('mongodb+srv:// resolves tls: true with the production connect options', () => {
  const client = new MongoClient(
    'mongodb+srv://app:secret@cluster.example.net/future-xy?retryWrites=true&w=majority',
    productionOptions,
  );
  assert.equal(readClientTls(client).tls, true);
  assert.doesNotThrow(() => assertClientUsesTls(client, { logger: silentLogger }));
});

await test('mongodb:// with tls=true resolves tls: true', () => {
  const client = new MongoClient('mongodb://app:secret@db.example.net:27017/future-xy?tls=true');
  assert.equal(readClientTls(client).tls, true);
  assert.doesNotThrow(() => assertClientUsesTls(client, { logger: silentLogger }));
});

await test('mongodb:// with ssl=true resolves tls: true', () => {
  const client = new MongoClient('mongodb://app:secret@db.example.net:27017/?ssl=true');
  assert.equal(readClientTls(client).tls, true);
});

await test('an explicit tls=false is rejected', () => {
  const client = new MongoClient('mongodb://app:secret@db.example.net:27017/?tls=false');
  assert.equal(readClientTls(client).tls, false);
  assert.throws(() => assertClientUsesTls(client, { logger: silentLogger }), /TLS/i);
});

await test('a client without readable options does not block startup', () => {
  // Simulates a future driver that hides its resolved options. The connection
  // was still created with tls=true, so this must warn, not throw.
  assert.doesNotThrow(() => assertClientUsesTls({}, { logger: silentLogger }));
  assert.doesNotThrow(() => assertClientUsesTls(undefined, { logger: silentLogger }));
  assert.equal(readClientTls({ options: {} }).tls, undefined);
});

await test('the disconnect hook runs only on an explicit downgrade', () => {
  let disconnected = 0;
  assert.throws(
    () =>
      assertClientUsesTls(new MongoClient('mongodb://h:27017/?tls=false'), {
        logger: silentLogger,
        disconnect: () => {
          disconnected += 1;
        },
      }),
    /TLS/i,
  );
  assert.equal(disconnected, 1);

  const good = new MongoClient(
    'mongodb+srv://app:secret@cluster.example.net/future-xy',
    productionOptions,
  );
  assert.doesNotThrow(() =>
    assertClientUsesTls(good, {
      logger: silentLogger,
      disconnect: () => {
        disconnected += 1;
      },
    }),
  );
  assert.equal(disconnected, 1, 'a passing check must not disconnect');
});

/* ------------------------------------------------------ real TLS connection */

function opensslAvailable() {
  try {
    execFileSync('openssl', ['version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function generateCertificates(dir) {
  const caKey = join(dir, 'ca-key.pem');
  const caCert = join(dir, 'ca.pem');
  const serverKey = join(dir, 'server-key.pem');
  const serverCsr = join(dir, 'server.csr');
  const serverCert = join(dir, 'server.pem');
  const extFile = join(dir, 'server.ext');

  await writeFile(
    extFile,
    'subjectAltName=IP:127.0.0.1,DNS:localhost\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\n',
    'utf8',
  );

  execFileSync(
    'openssl',
    ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', caKey, '-out', caCert, '-days', '1', '-subj', '/CN=FUTURE XY Test CA'],
    { stdio: 'ignore' },
  );
  execFileSync(
    'openssl',
    ['req', '-newkey', 'rsa:2048', '-nodes', '-keyout', serverKey, '-out', serverCsr, '-subj', '/CN=localhost'],
    { stdio: 'ignore' },
  );
  execFileSync(
    'openssl',
    ['x509', '-req', '-in', serverCsr, '-CA', caCert, '-CAkey', caKey, '-CAcreateserial', '-out', serverCert, '-days', '1', '-extfile', extFile],
    { stdio: 'ignore' },
  );

  return { caCert, serverKey, serverCert };
}

async function realTlsConnection() {
  if (!opensslAvailable()) throw new SkipError('openssl is not available');

  const dir = await mkdtemp(join(tmpdir(), 'fxy-db-tls-'));
  let mongod;
  let server;

  try {
    const { caCert, serverKey, serverCert } = await generateCertificates(dir);

    const { MongoMemoryServer } = await import('mongodb-memory-server').catch(() => ({}));
    if (!MongoMemoryServer) throw new SkipError('mongodb-memory-server is not installed');

    try {
      mongod = await MongoMemoryServer.create({ instance: { dbName: 'tls-check' } });
    } catch (error) {
      throw new SkipError(`mongod could not start: ${error.message}`);
    }
    const mongodPort = Number(new URL(mongod.getUri()).port);

    const handshakes = [];
    server = tls.createServer(
      { key: await readFile(serverKey), cert: await readFile(serverCert) },
      (socket) => {
        handshakes.push({
          encrypted: socket.encrypted === true,
          protocol: socket.getProtocol?.() ?? null,
        });
        const upstream = net.connect(mongodPort, '127.0.0.1');
        upstream.on('error', () => socket.destroy());
        socket.on('error', () => upstream.destroy());
        socket.pipe(upstream).pipe(socket);
      },
    );
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const proxyPort = server.address().port;

    const client = new MongoClient(`mongodb://127.0.0.1:${proxyPort}/tls-check`, {
      ...productionOptions,
      tlsCAFile: caCert,
      directConnection: true,
      serverSelectionTimeoutMS: 15000,
    });

    try {
      await client.connect();
      const ping = await client.db('tls-check').command({ ping: 1 });
      assert.equal(ping.ok, 1, 'ping over TLS failed');

      const resolved = readClientTls(client);
      assert.equal(resolved.tls, true, `connected client resolved ${resolved.source}=${resolved.tls}`);
      assert.doesNotThrow(() => assertClientUsesTls(client, { logger: silentLogger }));

      assert.ok(handshakes.length > 0, 'no TLS handshake reached the proxy');
      assert.ok(
        handshakes.every((entry) => entry.encrypted === true),
        'a connection reached the proxy without TLS',
      );
    } finally {
      await client.close().catch(() => {});
    }
  } finally {
    await new Promise((resolve) => (server ? server.close(resolve) : resolve()));
    await mongod?.stop().catch(() => {});
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

await test('a real TLS connection passes the post-handshake check', realTlsConnection);

/* ------------------------------------------------------------------ summary */

const failures = results.filter((entry) => !entry.ok);
const realTls = results.at(-1);
console.log(
  `\n${results.filter((entry) => entry.ok).length}/${results.length} checks passed` +
    ` (real TLS connection: ${realTls?.skipped ? 'skipped' : 'passed'})`,
);
if (failures.length) {
  process.exit(1);
}
