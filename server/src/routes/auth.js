import { Router } from 'express';
import { checkPassword, DUMMY_HASH, hashPassword } from '../crypto.js';
import { normalizeEmail, validateCredentials } from '../validation.js';
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  COOKIE_NAME,
  requireAuth,
  setSessionCookie,
} from '../session.js';

export function createAuthRouter({ pool, authLimiter }) {
  const router = Router();

  router.post('/signup', authLimiter, async (req, res) => {
    const { email, errors } = validateCredentials(req.body ?? {});
    if (Object.keys(errors).length) {
      return res.status(400).json({ errors });
    }

    const passwordHash = await hashPassword(req.body.password);

    let user;
    try {
      const { rows } = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [email, passwordHash],
      );
      user = rows[0];
    } catch (err) {
      // 23505 = unique_violation: the email is already registered.
      if (err.code === '23505') {
        return res.status(409).json({ errors: { email: 'That email already has an account.' } });
      }
      throw err;
    }

    setSessionCookie(res, await createSession(pool, user.id));
    res.status(201).json({ user });
  });

  router.post('/login', authLimiter, async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const { rows } = await pool.query(
      'SELECT id, email, password_hash FROM users WHERE email = $1',
      [email],
    );
    const account = rows[0];

    const matches = await checkPassword(password, account ? account.password_hash : DUMMY_HASH);
    if (!account || !matches) {
      return res.status(401).json({ errors: { password: 'Incorrect email or password.' } });
    }

    setSessionCookie(res, await createSession(pool, account.id));
    res.json({ user: { id: account.id, email: account.email } });
  });

  router.post('/logout', async (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (token) await deleteSession(pool, token);
    clearSessionCookie(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth(pool), (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}
