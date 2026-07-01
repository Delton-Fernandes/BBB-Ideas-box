const { app } = require('@azure/functions');
const { ensureTables, getIdeasClient } = require('../shared/tableClient');
const { fromEntity, toEntity } = require('../shared/model');
const { requireAdmin } = require('../shared/auth');
const { ok, unauthorized, badRequest, notFound, preflight, serverError } = require('../shared/response');

const VALID_STATUSES = ['new', 'discussed', 'picked-up', 'parked', 'rejected'];
const ALLOWED_FIELDS = ['status', 'notes', 'actionItem', 'assignee', 'dueDate'];

app.http('adminIdeaUpdate', {
  methods: ['PATCH', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'admin/ideas/{id}',
  handler: async (request, context) => {
    if (request.method === 'OPTIONS') return preflight(request);

    try {
      if (!requireAdmin(request)) return unauthorized(request);

      const id = request.params.id;
      if (!id) return badRequest(request, 'Idea id required');

      const body = await request.json();
      const updates = {};
      for (const key of ALLOWED_FIELDS) {
        if (body[key] !== undefined) updates[key] = body[key];
      }
      if (updates.status && !VALID_STATUSES.includes(updates.status)) {
        return badRequest(request, `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
      }

      await ensureTables();
      const client = getIdeasClient();

      let entity;
      try {
        entity = await client.getEntity('idea', id);
      } catch (e) {
        if (e.statusCode === 404) return notFound(request, 'Idea not found');
        throw e;
      }

      const idea = fromEntity(entity);
      Object.assign(idea, updates);
      idea.updatedAt = new Date().toISOString();

      await client.updateEntity(toEntity(idea), 'Replace');
      return ok(request, idea);
    } catch (err) {
      context.error('adminIdeaUpdate error', err);
      return serverError(request, err);
    }
  },
});