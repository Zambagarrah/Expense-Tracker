import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { createPool, migrate } from '../src/db.js';

const pool = createPool(process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL);
let server;
let base;

before(async () => {
  await migrate(pool);
  // Generous auth limit so the rate limiter does not interfere with normal tests.
  server = createApp({ pool, authLimit: 1000 }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

const uniqueEmail = () => `user-${randomUUID()}@example.com`;
const PASSWORD = 'correct-horse-battery';

async function api(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  // Keep only the name=value part of the session cookie for later requests.
  const setCookie = res.headers.get('set-cookie');
  const sessionCookie = setCookie ? setCookie.split(';')[0] : null;
  return { status: res.status, body: json, setCookie, cookie: sessionCookie };
}

async function signUp(email = uniqueEmail(), password = PASSWORD) {
  const res = await api('/api/auth/signup', { method: 'POST', body: { email, password } });
  assert.equal(res.status, 201, `signup failed: ${JSON.stringify(res.body)}`);
  return { email, password, cookie: res.cookie };
}

const sampleState = () => ({
  schemaVersion: 3,
  theme: 'light',
  transactions: [{ id: 'tx-1', amount: 1200, type: 'expense', description: 'Groceries' }],
  categories: [{ id: 'food', name: 'Food', type: 'expense' }],
  bills: [],
  billRuns: {},
  budgets: {},
  settings: { currency: 'KES' },
});

test('signup creates an account, sets an httpOnly session cookie, and /me works', async () => {
  const email = uniqueEmail();
  const res = await api('/api/auth/signup', { method: 'POST', body: { email, password: PASSWORD } });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, email);
  assert.match(res.setCookie, /et_session=/);
  assert.match(res.setCookie, /HttpOnly/i);
  assert.match(res.setCookie, /SameSite=Lax/i);

  const me = await api('/api/auth/me', { cookie: res.cookie });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, email);
});

test('email is normalised to lowercase so Case differences do not create duplicates', async () => {
  const email = uniqueEmail();
  await signUp(email);
  const dup = await api('/api/auth/signup', {
    method: 'POST',
    body: { email: email.toUpperCase(), password: PASSWORD },
  });
  assert.equal(dup.status, 409);
  assert.ok(dup.body.errors.email);
});

test('signup rejects an invalid email and a short password', async () => {
  const res = await api('/api/auth/signup', {
    method: 'POST',
    body: { email: 'not-an-email', password: 'short' },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.email);
  assert.ok(res.body.errors.password);
});

test('signup rejects passwords longer than 72 bytes', async () => {
  const res = await api('/api/auth/signup', {
    method: 'POST',
    body: { email: uniqueEmail(), password: 'a'.repeat(73) },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.password);
});

test('login succeeds with the right password and fails with the wrong one', async () => {
  const account = await signUp();

  const wrong = await api('/api/auth/login', {
    method: 'POST',
    body: { email: account.email, password: 'not-the-password' },
  });
  assert.equal(wrong.status, 401);

  const unknown = await api('/api/auth/login', {
    method: 'POST',
    body: { email: uniqueEmail(), password: PASSWORD },
  });
  assert.equal(unknown.status, 401);
  // Same message for unknown email and wrong password, so emails cannot be enumerated.
  assert.deepEqual(unknown.body, wrong.body);

  const right = await api('/api/auth/login', {
    method: 'POST',
    body: { email: account.email, password: account.password },
  });
  assert.equal(right.status, 200);
  assert.match(right.setCookie, /et_session=/);
});

test('state endpoints require a session', async () => {
  const res = await api('/api/state');
  assert.equal(res.status, 401);
  const put = await api('/api/state', { method: 'PUT', body: sampleState() });
  assert.equal(put.status, 401);
});

test('a new account starts with no state, then saves and returns its own state', async () => {
  const account = await signUp();

  const empty = await api('/api/state', { cookie: account.cookie });
  assert.equal(empty.status, 200);
  assert.equal(empty.body.state, null);

  const state = sampleState();
  const save = await api('/api/state', { method: 'PUT', body: state, cookie: account.cookie });
  assert.equal(save.status, 200);

  const loaded = await api('/api/state', { cookie: account.cookie });
  assert.deepEqual(loaded.body.state, state);
});

test("users cannot see or overwrite each other's data", async () => {
  const alice = await signUp();
  const bob = await signUp();

  const aliceState = { ...sampleState(), transactions: [{ id: 'alice-only', amount: 999 }] };
  await api('/api/state', { method: 'PUT', body: aliceState, cookie: alice.cookie });

  const bobView = await api('/api/state', { cookie: bob.cookie });
  assert.equal(bobView.body.state, null, 'bob must not see alice data');

  const bobState = { ...sampleState(), transactions: [{ id: 'bob-only', amount: 5 }] };
  await api('/api/state', { method: 'PUT', body: bobState, cookie: bob.cookie });

  const aliceAgain = await api('/api/state', { cookie: alice.cookie });
  assert.deepEqual(aliceAgain.body.state, aliceState, 'bob must not overwrite alice');
});

test('saving rejects data that is not an expense-tracker state', async () => {
  const account = await signUp();
  const res = await api('/api/state', {
    method: 'PUT',
    body: { hello: 'world' },
    cookie: account.cookie,
  });
  assert.equal(res.status, 400);
});

test('logout ends the session on the server, not just in the browser', async () => {
  const account = await signUp();
  const before = await api('/api/auth/me', { cookie: account.cookie });
  assert.equal(before.status, 200);

  const out = await api('/api/auth/logout', { method: 'POST', cookie: account.cookie });
  assert.equal(out.status, 204);

  // Replaying the old cookie must now fail.
  const after = await api('/api/auth/me', { cookie: account.cookie });
  assert.equal(after.status, 401);
});

test('a malformed JSON body returns 400, not a server error', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not json',
  });
  assert.equal(res.status, 400);
});

test('health check responds', async () => {
  const res = await api('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});
