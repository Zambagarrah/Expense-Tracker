import { Router } from 'express';
import { requireAuth } from '../session.js';
import { isValidState } from '../validation.js';

export function createStateRouter({ pool }) {
  const router = Router();
  router.use(requireAuth(pool));

  // Returns the signed-in user's whole expense-tracker state, or null for a new account.
  router.get('/', async (req, res) => {
    const { rows } = await pool.query('SELECT data FROM user_state WHERE user_id = $1', [req.user.id]);
    res.json({ state: rows[0]?.data ?? null });
  });

  // Replaces the signed-in user's state. Only ever writes to that user's row.
  router.put('/', async (req, res) => {
    if (!isValidState(req.body)) {
      return res.status(400).json({ error: 'The data does not look like an expense-tracker state.' });
    }

    await pool.query(
      `INSERT INTO user_state (user_id, data, updated_at)
       VALUES ($1, $2, now())
       ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [req.user.id, req.body],
    );

    res.json({ ok: true });
  });

  return router;
}
