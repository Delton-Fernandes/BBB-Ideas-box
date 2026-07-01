const { app } = require('@azure/functions');
const { ensureTables, getIdeasClient } = require('../shared/tableClient');
const { fromEntity } = require('../shared/model');
const { requireAdmin } = require('../shared/auth');
const { ok, unauthorized, preflight, serverError } = require('../shared/response');

app.http('adminIdeasGet', {
  methods: ['GET', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'admin/ideas',
  handler: async (request, context) => {
    if (request.method === 'OPTIONS') return preflight(request);

    try {
      if (!requireAdmin(request)) return unauthorized(request);

      await ensureTables();
      const client = getIdeasClient();
      const ideas = [];
      const iter = client.listEntities({ queryOptions: { filter: `PartitionKey eq 'idea'` } });
      for await (const entity of iter) {
        ideas.push(fromEntity(entity)); // full view — includes real names
      }
      ideas.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return ok(request, ideas);
    } catch (err) {
      context.error('adminIdeasGet error', err);
      return serverError(request, err);
    }
  },
});