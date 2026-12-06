import { clientEnv } from '../config/env.js';

const BASE_URL = clientEnv.apiBaseUrl;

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
      // The public site never needs cookies, so it never sends the admin one.
      credentials: 'omit',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiClientError('Cannot reach the server. Check that the API is running.');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    if (
      response.status === 404 &&
      !payload &&
      !clientEnv.apiOrigin &&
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

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
};
