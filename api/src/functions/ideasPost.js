const { app } = require('@azure/functions');
const { ensureTables, getIdeasClient } = require('../shared/tableClient');
const { newId, toEntity, fromEntity, toPublicView } = require('../shared/model');
const { created, badRequest, preflight, serverError } = require('../shared/response');

const VALID_CATEGORIES = ['idea', 'hackathon', 'show-and-tell', 'learning', 'shoutout', 'pain-point'];

app.http('ideasPost', {
  methods: ['POST', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'ideas',
  handler: async (request, context) => {
    if (request.method === 'OPTIONS') return preflight(request);

    try {
      const body = await request.json();

      // Basic validation
      const title = (body.title || '').trim();
      const description = (body.description || '').trim();
      const category = VALID_CATEGORIES.includes(body.category) ? body.category : 'idea';
      const submitterName = (body.submitterName || '').trim();
      const isAnonymous = body.isAnonymous === true || submitterName === '';

      if (!title || title.length > 120) return badRequest(request, 'Title required (max 120 chars)');
      if (!description || description.length > 2000) return badRequest(request, 'Description required (max 2000 chars)');
      if (submitterName.length > 80) return badRequest(request, 'Submitter name max 80 chars');

      await ensureTables();
      const client = getIdeasClient();

      const now = new Date().toISOString();
      const idea = {
        id: newId(),
        title,
        description,
        category,
        submitterName: submitterName || 'Anonymous',
        isAnonymous,
        votes: 0,
        status: 'new',
        createdAt: now,
        updatedAt: now,
      };

      await client.createEntity(toEntity(idea));

      // Return public view (won't leak real name if anonymous)
      return created(request, toPublicView(idea));
    } catch (err) {
      context.error('ideasPost error', err);
      return serverError(request, err);
    }
  },
});