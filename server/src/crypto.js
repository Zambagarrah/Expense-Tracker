import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

const BCRYPT_ROUNDS = 12;

export const SESSION_DAYS = 30;

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);
export const checkPassword = (password, hash) => bcrypt.compare(password, hash);

/**
 * Used when an email is unknown, so a failed login takes as long as a real one
 * and attackers cannot tell which emails have accounts from response timing.
 */
export const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

export const newSessionToken = () => crypto.randomBytes(32).toString('base64url');

/** Sessions are stored hashed, so a leaked database cannot be used to sign in. */
export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
