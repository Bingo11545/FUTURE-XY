/**
 * Post-handshake TLS check for the MongoDB client.
 *
 * The check reads the options the driver actually resolved, not the URI text.
 * It is intentionally defensive in one direction only: it refuses to start when
 * the driver explicitly reports `tls: false` (a real downgrade), and it never
 * blocks startup when the driver does not expose its resolved options. A new
 * driver version that renames or hides that field must not stop the API from
 * booting, because the connection itself was already created with `tls: true`
 * and a TLS-only URI was validated before connecting.
 *
 * Kept free of imports so it can be unit-tested without loading the app config.
 */

/** Option containers that driver versions have exposed on a connected client. */
function optionContainers(client) {
  const containers = [];
  const push = (name, options) => {
    try {
      if (options && typeof options === 'object') containers.push([name, options]);
    } catch {
      /* a getter threw; try the next container */
    }
  };

  push('client.options', client?.options);
  push('client.s.options', client?.s?.options);
  push('client.topology.s.options', client?.topology?.s?.options);
  push('client.topology.options', client?.topology?.options);

  return containers;
}

/**
 * Returns `{ tls, source }`.
 * - `tls: true`  the driver resolved TLS on.
 * - `tls: false` the driver explicitly resolved TLS off.
 * - `tls: undefined` no container exposed the field.
 */
export function readClientTls(client) {
  for (const [container, options] of optionContainers(client)) {
    for (const key of ['tls', 'ssl']) {
      const value = options[key];
      if (value === true) return { tls: true, source: `${container}.${key}` };
      if (value === false) return { tls: false, source: `${container}.${key}` };
    }
  }
  return { tls: undefined, source: null };
}

/**
 * Throws only when the driver reports encryption off. `disconnect` runs before
 * the throw so a failed check cannot leave a live plaintext connection.
 */
export function assertClientUsesTls(client, { disconnect, logger = console } = {}) {
  const result = readClientTls(client);

  if (result.tls === true) return result;

  if (result.tls === false) {
    try {
      disconnect?.();
    } catch {
      /* the failure below is the one that matters */
    }
    throw new Error(
      `[db] Refusing to run in production without TLS: the connected MongoDB client reported ${result.source}=false.`,
    );
  }

  logger.warn?.(
    '[db] The MongoDB driver did not expose its resolved TLS options. The client was created with tls=true, so startup continues; verify the deployment with a real connection.',
  );
  return result;
}
