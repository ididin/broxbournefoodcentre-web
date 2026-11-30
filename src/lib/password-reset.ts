import { createHmac, timingSafeEqual } from 'crypto';

const DEFAULT_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

function getSigningSecret(currentPasswordHash: string): string {
  const baseSecret =
    process.env.NEXTAUTH_SECRET ||
    process.env.DATABASE_URL ||
    'broxbourne-password-reset-secret';
  return `${baseSecret}:${currentPasswordHash}`;
}

export function createPasswordResetToken(
  userId: string,
  currentPasswordHash: string,
  expiresInMs = DEFAULT_EXPIRY_MS
): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      exp: Date.now() + expiresInMs,
    }),
    'utf8'
  ).toString('base64url');

  const signature = createHmac('sha256', getSigningSecret(currentPasswordHash))
    .update(payload)
    .digest('base64url');

  return `${payload}.${signature}`;
}

export function parsePasswordResetToken(
  token: string
): { uid: string; exp: number; payload: string; signature: string } | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  if (!payload || !signature) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { uid?: unknown; exp?: unknown };

    if (typeof decoded.uid !== 'string' || typeof decoded.exp !== 'number') {
      return null;
    }

    if (decoded.exp < Date.now()) {
      return null;
    }

    return { uid: decoded.uid, exp: decoded.exp, payload, signature };
  } catch {
    return null;
  }
}

export function verifyPasswordResetToken(
  token: string,
  currentPasswordHash: string
): string | null {
  const parsed = parsePasswordResetToken(token);
  if (!parsed) return null;

  const expectedSig = createHmac('sha256', getSigningSecret(currentPasswordHash))
    .update(parsed.payload)
    .digest('base64url');

  const providedBuf = Buffer.from(parsed.signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  if (!timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  return parsed.uid;
}
