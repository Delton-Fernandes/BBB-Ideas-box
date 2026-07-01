// ============================================================
// Idea model — maps between Table Storage entities and API JSON
// ============================================================
// PartitionKey: 'idea' (single partition; fine at our scale)
// RowKey:       unique id (timestamp-based, sortable)
// ============================================================

const crypto = require('crypto');

function newId() {
  // Reverse timestamp so newest sorts first + random suffix
  const ts = (9999999999999 - Date.now()).toString().padStart(13, '0');
  const rand = crypto.randomBytes(4).toString('hex');
  return `${ts}-${rand}`;
}

function toEntity(idea) {
  return {
    partitionKey: 'idea',
    rowKey: idea.id,
    title: idea.title,
    description: idea.description,
    category: idea.category,
    submitterName: idea.submitterName || '',
    isAnonymous: !!idea.isAnonymous,
    votes: idea.votes || 0,
    status: idea.status || 'new',
    notes: idea.notes || '',
    actionItem: idea.actionItem || '',
    assignee: idea.assignee || '',
    dueDate: idea.dueDate || '',
    createdAt: idea.createdAt,
    updatedAt: idea.updatedAt || idea.createdAt,
  };
}

function fromEntity(entity) {
  return {
    id: entity.rowKey,
    title: entity.title,
    description: entity.description,
    category: entity.category,
    submitterName: entity.submitterName || '',
    isAnonymous: !!entity.isAnonymous,
    votes: entity.votes || 0,
    status: entity.status || 'new',
    notes: entity.notes || '',
    actionItem: entity.actionItem || '',
    assignee: entity.assignee || '',
    dueDate: entity.dueDate || '',
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt || entity.createdAt,
  };
}

// Public projection — never expose real submitter name for anonymous ideas
function toPublicView(idea) {
  return {
    id: idea.id,
    title: idea.title,
    description: idea.description,
    category: idea.category,
    submitterName: idea.isAnonymous ? '' : idea.submitterName,
    isAnonymous: idea.isAnonymous,
    votes: idea.votes,
    status: idea.status,
    createdAt: idea.createdAt,
  };
}

module.exports = { newId, toEntity, fromEntity, toPublicView };