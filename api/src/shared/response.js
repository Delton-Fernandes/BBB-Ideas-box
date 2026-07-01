// ============================================================
// Response helpers with CORS
// ============================================================

const ALLOWED = process.env.CORS_ALLOWED_ORIGINS || '*';

function corsHeaders(request) {
  const origin = request?.headers?.get?.('origin') || '';
  let allowOrigin = '*';
  if (ALLOWED !== '*') {
    const list = ALLOWED.split(',').map(s => s.trim());
    allowOrigin = list.includes(origin) ? origin : list[0] || '*';
  }
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Content-Type': 'application/json',
  };
}

function ok(request, body) {
  return {
    status: 200,
    headers: corsHeaders(request),
    body: JSON.stringify(body),
  };
}

function created(request, body) {
  return {
    status: 201,
    headers: corsHeaders(request),
    body: JSON.stringify(body),
  };
}

function badRequest(request, message) {
  return {
    status: 400,
    headers: corsHeaders(request),
    body: JSON.stringify({ error: message }),
  };
}

function unauthorized(request, message = 'Unauthorized') {
  return {
    status: 401,
    headers: corsHeaders(request),
    body: JSON.stringify({ error: message }),
  };
}

function notFound(request, message = 'Not found') {
  return {
    status: 404,
    headers: corsHeaders(request),
    body: JSON.stringify({ error: message }),
  };
}

function serverError(request, err) {
  return {
    status: 500,
    headers: corsHeaders(request),
    body: JSON.stringify({ error: 'Internal server error', details: err?.message }),
  };
}

function preflight(request) {
  return { status: 204, headers: corsHeaders(request) };
}

module.exports = { ok, created, badRequest, unauthorized, notFound, serverError, preflight, corsHeaders };