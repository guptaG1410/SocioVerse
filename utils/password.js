import crypto from 'crypto';

const KEY_LENGTH = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;

  const next = crypto.scryptSync(password, salt, KEY_LENGTH);
  const current = Buffer.from(hash, 'hex');
  if (current.length !== next.length) return false;
  return crypto.timingSafeEqual(current, next);
}
