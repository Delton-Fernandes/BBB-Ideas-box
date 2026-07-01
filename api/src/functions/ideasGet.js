const { app } = require('@azure/functions');
const { ensureTables, getIdeasClient } = require('../shared/tableClient');
const { fromEntity, toPublicView } = require('../shared/model');
const { ok, preflight, serverError } = require('../shared/response');

app.http('ideasGet', {
  methods: ['GET', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'ideas',
  handler: async (request, context) => {
    if (request.method === 'OPTIONS') return preflight(request);

    try {
      await ensureTables();
      const client = getIdeasClient();
      const ideas = [];
      const iter = client.listEntities({ queryOptions: { filter: `PartitionKey eq 'idea'` } });
      for await (const entity of iter) {
        ideas.push(toPublicView(fromEntity(entity)));
      }
      // Sort newest first (RowKey is reverse-timestamp so this works)
      ideas.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return ok(request, ideas);
    } catch (err) {
      context.error('ideasGet error', err);
      return serverError(request, err);
    }
  },
});