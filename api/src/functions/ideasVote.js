const { app } = require('@azure/functions');
const { ensureTables, getIdeasClient, getVotesClient } = require('../shared/tableClient');
const { fromEntity, toEntity } = require('../shared/model');
const { ok, badRequest, notFound, preflight, serverError } = require('../shared/response');

app.http('ideasVote', {
  methods: ['POST', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'ideas/{id}/vote',
  handler: async (request, context) => {
    if (request.method === 'OPTIONS') return preflight(request);

    try {
      const id = request.params.id;
      if (!id) return badRequest(request, 'Idea id required');

      const body = await request.json();
      const voterKey = (body.voterKey || '').trim();
      if (!voterKey || voterKey.length > 100) return badRequest(request, 'Valid voterKey required');

      await ensureTables();
      const ideasClient = getIdeasClient();
      const votesClient = getVotesClient();

      // Check if this voter already voted on this idea
      const voteRowKey = `${id}__${voterKey}`;
      try {
        await votesClient.getEntity('vote', voteRowKey);
        // Already voted — return current count without incrementing
        const existing = await ideasClient.getEntity('idea', id);
        return ok(request, { votes: existing.votes || 0, alreadyVoted: true });
      } catch (e) {
        if (e.statusCode !== 404) throw e;
        // Not voted yet — proceed
      }

      // Fetch idea
      let ideaEntity;
      try {
        ideaEntity = await ideasClient.getEntity('idea', id);
      } catch (e) {
        if (e.statusCode === 404) return notFound(request, 'Idea not found');
        throw e;
      }

      // Record vote
      await votesClient.createEntity({
        partitionKey: 'vote',
        rowKey: voteRowKey,
        ideaId: id,
        voterKey,
        createdAt: new Date().toISOString(),
      });

      // Increment vote count
      const idea = fromEntity(ideaEntity);
      idea.votes = (idea.votes || 0) + 1;
      idea.updatedAt = new Date().toISOString();
      await ideasClient.updateEntity(toEntity(idea), 'Replace');

      return ok(request, { votes: idea.votes, alreadyVoted: false });
    } catch (err) {
      context.error('ideasVote error', err);
      return serverError(request, err);
    }
  },
});