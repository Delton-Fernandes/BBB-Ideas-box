// ============================================================
// API HELPER — talks to Azure Functions backend
// ============================================================
//
// IMPORTANT: Set API_BASE_URL to your deployed Azure Function App URL.
// For local dev, the default (http://localhost:7071/api) works out of the box.
// ============================================================

const API_BASE_URL = window.API_BASE_URL_OVERRIDE || 'http://localhost:7071/api';

const api = {
  // Public endpoints
  async getIdeas() {
    const res = await fetch(`${API_BASE_URL}/ideas`);
    if (!res.ok) throw new Error('Failed to load ideas');
    return res.json();
  },

  async submitIdea(idea) {
    const res = await fetch(`${API_BASE_URL}/ideas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(idea),
    });
    if (!res.ok) throw new Error('Failed to submit idea');
    return res.json();
  },

  async voteIdea(id, voterKey) {
    const res = await fetch(`${API_BASE_URL}/ideas/${id}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voterKey }),
    });
    if (!res.ok) throw new Error('Failed to vote');
    return res.json();
  },

  // Admin endpoints (require token)
  async adminLogin(password) {
    const res = await fetch(`${API_BASE_URL}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) throw new Error('Login failed');
    return res.json();
  },

  async adminGetIdeas(token) {
    const res = await fetch(`${API_BASE_URL}/admin/ideas`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to load admin ideas');
    return res.json();
  },

  async adminUpdateIdea(token, id, updates) {
    const res = await fetch(`${API_BASE_URL}/admin/ideas/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update idea');
    return res.json();
  },
};

// ---- Local voter key (so one browser = one vote per idea) ----
function getVoterKey() {
  let key = localStorage.getItem('devclub_voter_key');
  if (!key) {
    key = 'v_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('devclub_voter_key', key);
  }
  return key;
}

function getVotedIdeas() {
  const raw = localStorage.getItem('devclub_voted_ideas');
  return raw ? JSON.parse(raw) : [];
}

function markAsVoted(ideaId) {
  const voted = getVotedIdeas();
  if (!voted.includes(ideaId)) {
    voted.push(ideaId);
    localStorage.setItem('devclub_voted_ideas', JSON.stringify(voted));
  }
}

function hasVoted(ideaId) {
  return getVotedIdeas().includes(ideaId);
}