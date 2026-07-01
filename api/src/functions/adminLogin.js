const { app } = require('@azure/functions');
const { createToken } = require('../shared/auth');
const { ok, unauthorized, badRequest, preflight, serverError } = require('../shared/response');
const crypto = require('crypto');

app.http('adminLogin', {
  methods: ['POST', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'admin/login',
  handler: async (request, context) => {
    if (request.method === 'OPTIONS') return preflight(request);

    try {
      const body = await request.json();
      const password = body.password || '';
      const expected = process.env.ADMIN_PASSWORD || '';

      if (!expected) {
        context.error('ADMIN_PASSWORD is not set');
        return serverError(request, new Error('Admin password not configured'));
      }
      if (!password) return badRequest(request, 'Password required');

      // Timing-safe compare
      const a = Buffer.from(password);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return unauthorized(request, 'Invalid password');
      }

      const token = createToken();
      return ok(request, { token, expiresInHours: 12 });
    } catch (err) {
      context.error('adminLogin error', err);
      return serverError(request, err);
    }
  },
});