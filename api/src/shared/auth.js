// ============================================================
// Admin auth — HMAC-signed tokens
// ============================================================
// This is a lightweight token system suitable for internal use.
// Token format: base64(payload).base64(hmacSignature)
// Payload: { iat: issuedAt, exp: expiresAt }
// ============================================================

const crypto = require('crypto');

const SECRET = process.env.ADMIN_TOKEN_SECRET || 'insecure-dev-secret-change-me';
const TOKEN_LIFETIME_MS = 12 * 60 * 60 * 1000; // 12 hours

function sign(data) {
  return crypto
    .createHmac('sha256', SECRET)
    .update(data)
    .digest('base64url');
}

function createToken() {
  const payload = {
    iat: Date.now(),
    exp: Date.now() + TOKEN_LIFETIME_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = sign(payloadB64);
  return `${payloadB64}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return false;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return false;

  const expectedSig = sign(payloadB64);
  // Timing-safe compare
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

function getAuthToken(request) {
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

function requireAdmin(request) {
  const token = getAuthToken(request);
  return verifyToken(token);
}

module.exports = { createToken, verifyToken, requireAdmin };