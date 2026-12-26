import { vi } from 'vitest';

/**
 * In-memory stand-in for the Express API. UI tests run the real client code
 * against it, so sign-up, sign-in and per-account data are exercised end to end
 * without a running server. Mirrors the server's responses and error messages.
 */
export function installFakeApi() {
  const accounts = new Map(); // normalised email -> { id, email, password }
  const states = new Map(); // user id -> saved state
  const requests = [];
  let sessionUserId = null;

  const json = (status, body) =>
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  const publicUser = (id) => {
    const account = [...accounts.values()].find((a) => a.id === id);
    return account ? { id: account.id, email: account.email } : null;
  };

  const handle = async (url, init = {}) => {
    const method = (init.method ?? 'GET').toUpperCase();
    const path = new URL(url, 'http://localhost').pathname;
    const body = init.body ? JSON.parse(init.body) : undefined;
    requests.push({ method, path, body });

    if (path === '/api/auth/me' && method === 'GET') {
      const user = sessionUserId ? publicUser(sessionUserId) : null;
      return user ? json(200, { user }) : json(401, { error: 'Not signed in.' });
    }

    if (path === '/api/auth/signup' && method === 'POST') {
      const email = String(body.email ?? '').trim().toLowerCase();
      if (accounts.has(email)) {
        return json(409, { errors: { email: 'That email already has an account.' } });
      }
      const account = { id: `user_${accounts.size + 1}`, email, password: body.password };
      accounts.set(email, account);
      sessionUserId = account.id;
      return json(201, { user: publicUser(account.id) });
    }

    if (path === '/api/auth/login' && method === 'POST') {
      const account = accounts.get(String(body.email ?? '').trim().toLowerCase());
      if (!account || account.password !== body.password) {
        return json(401, { errors: { password: 'Incorrect email or password.' } });
      }
      sessionUserId = account.id;
      return json(200, { user: publicUser(account.id) });
    }

    if (path === '/api/auth/logout' && method === 'POST') {
      sessionUserId = null;
      return json(204);
    }

    if (path === '/api/state') {
      if (!sessionUserId) return json(401, { error: 'Not signed in.' });
      if (method === 'GET') return json(200, { state: states.get(sessionUserId) ?? null });
      if (method === 'PUT') {
        states.set(sessionUserId, body);
        return json(200, { ok: true });
      }
    }

    return json(404, { error: `No fake route for ${method} ${path}` });
  };

  const fetchMock = vi.fn(handle);
  vi.stubGlobal('fetch', fetchMock);

  return { fetchMock, requests, accounts, states };
}
