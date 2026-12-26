import { hashToken, newSessionToken, SESSION_DAYS } from './crypto.js';

export const COOKIE_NAME = 'et_session';
const isProd = process.env.NODE_ENV === 'production';

const cookieOptions = () => ({
  httpOnly: true, // JavaScript on the page cannot read it
  secure: isProd, // HTTPS only in production
  sameSite: 'lax',
  path: '/',
});

export function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

export async function createSession(pool, userId) {
  const token = newSessionToken();
  await pool.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [hashToken(token), userId, SESSION_DAYS],
  );
  return token;
}

export async function deleteSession(pool, token) {
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
}

/** Rejects the request unless it carries a valid, unexpired session cookie. */
export function requireAuth(pool) {
  return async (req, res, next) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: 'Not signed in.' });
    }

    const { rows } = await pool.query(
      `SELECT u.id, u.email
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [hashToken(token)],
    );

    if (!rows[0]) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }

    req.user = rows[0];
    next();
  };
}
