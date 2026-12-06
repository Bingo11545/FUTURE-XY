import { adminEnv } from '../config/env.js';

const BASE_URL = adminEnv.apiBaseUrl;

export class ApiClientError extends Error {
  constructor(message, { status = 0, errors = [] } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiClientError('Cannot reach the API. Check that the backend is running.');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    // An expired or revoked session must drop the dashboard back to sign-in.
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      window.dispatchEvent(new Event('fxy:unauthorized'));
    }
    if (
      response.status === 404 &&
      !payload &&
      !adminEnv.apiOrigin &&
      typeof window !== 'undefined' &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname)
    ) {
      throw new ApiClientError(
        'API endpoint not found (404). Configure VITEAPIURL (or VITE_API_URL / VITE_API_BASE_URL) to your backend origin and redeploy.',
        { status: 404 },
      );
    }
    throw new ApiClientError(payload?.message ?? `Request failed (${response.status})`, {
      status: response.status,
      errors: payload?.errors ?? [],
    });
  }

  return payload;
}

/**
 * Downloads a file through the same cookie-authenticated pipeline (CSV export).
 * The browser never receives the session token, so the request uses the cookie.
 */
async function download(path, filename) {
  let response;

  try {
    response = await fetch(`${BASE_URL}${path}`, { credentials: 'include' });
  } catch {
    throw new ApiClientError('Cannot reach the API. Check that the backend is running.');
  }

  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event('fxy:unauthorized'));

    let message = `Download failed (${response.status})`;
    try {
      const payload = await response.json();
      message = payload?.message ?? message;
    } catch {
      /* the response was not JSON */
    }
    throw new ApiClientError(message, { status: response.status });
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const api = {
  get: (path, options) => request(path, options),
  download,
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
