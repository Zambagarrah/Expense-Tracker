const API = '/api';

// Browsers refuse keepalive request bodies over 64 KB, so larger saves go as normal requests.
const KEEPALIVE_LIMIT_BYTES = 60_000;

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || `The server returned an error (${status}).`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

async function request(path, { method = 'GET', body, keepalive = false } = {}) {
  const init = { method, credentials: 'same-origin', headers: {} };

  if (body !== undefined) {
    const json = JSON.stringify(body);
    init.headers['Content-Type'] = 'application/json';
    init.body = json;
    if (keepalive && new TextEncoder().encode(json).length < KEEPALIVE_LIMIT_BYTES) {
      init.keepalive = true;
    }
  }

  let response;
  try {
    response = await fetch(API + path, init);
  } catch {
    throw new ApiError(0, { error: 'Could not reach the server. Check your connection and try again.' });
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) throw new ApiError(response.status, data);
  return data;
}

export const api = {
  me: () => request('/auth/me'),
  signUp: (credentials) => request('/auth/signup', { method: 'POST', body: credentials }),
  signIn: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  signOut: () => request('/auth/logout', { method: 'POST' }),
  getState: () => request('/state'),
  saveState: (state, options) => request('/state', { method: 'PUT', body: state, ...options }),
};

export default api;
