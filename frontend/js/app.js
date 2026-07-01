// ============================================================
// PUBLIC PAGE — submit + browse + vote
// ============================================================

const CATEGORY_META = {
  'idea':          { emoji: '💡', label: 'Idea',          color: 'bg-indigo-100 text-indigo-700' },
  'hackathon':     { emoji: '🏆', label: 'Hackathon',     color: 'bg-amber-100 text-amber-700' },
  'show-and-tell': { emoji: '🎤', label: 'Show & Tell',   color: 'bg-pink-100 text-pink-700' },
  'learning':      { emoji: '🧠', label: 'Learning',      color: 'bg-emerald-100 text-emerald-700' },
  'shoutout':      { emoji: '🙌', label: 'Shoutout',      color: 'bg-purple-100 text-purple-700' },
  'pain-point':    { emoji: '🔧', label: 'Pain Point',    color: 'bg-red-100 text-red-700' },
};

const STATUS_META = {
  'new':        { label: 'New',        color: 'bg-slate-100 text-slate-700' },
  'discussed':  { label: 'Discussed',  color: 'bg-blue-100 text-blue-700' },
  'picked-up':  { label: 'Picked Up',  color: 'bg-green-100 text-green-700' },
  'parked':     { label: 'Parked',     color: 'bg-yellow-100 text-yellow-700' },
  'rejected':   { label: 'Rejected',   color: 'bg-red-100 text-red-700' },
};

let allIdeas = [];
let currentFilter = 'all';

async function loadIdeas() {
  const list = document.getElementById('ideasList');
  try {
    allIdeas = await api.getIdeas();
    renderIdeas();
  } catch (err) {
    console.error(err);
    list.innerHTML = `<div class="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
      Couldn't load ideas. Is the API running? Check console for details.
    </div>`;
  }
}

function renderIdeas() {
  const list = document.getElementById('ideasList');
  const filtered = currentFilter === 'all'
    ? allIdeas
    : allIdeas.filter(i => i.category === currentFilter);

  // Sort: most voted first, then newest
  filtered.sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="text-center py-12 text-slate-400 bg-white rounded-xl">
      No ideas yet in this category. Be the first!
    </div>`;
    return;
  }

  list.innerHTML = filtered.map(idea => renderIdeaCard(idea)).join('');

  // Wire up vote buttons
  list.querySelectorAll('.upvote-btn').forEach(btn => {
    btn.addEventListener('click', () => handleVote(btn.dataset.id));
  });
}

function renderIdeaCard(idea) {
  const cat = CATEGORY_META[idea.category] || CATEGORY_META['idea'];
  const status = STATUS_META[idea.status] || STATUS_META['new'];
  const voted = hasVoted(idea.id);
  const submitter = idea.isAnonymous
    ? '<span class="italic text-slate-400">Anonymous</span>'
    : `<span class="text-slate-600">${escapeHtml(idea.submitterName || 'Unknown')}</span>`;

  const createdDate = new Date(idea.createdAt).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric',
  });

  return `
    <article class="idea-card bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex gap-4">
      <button data-id="${idea.id}" class="upvote-btn ${voted ? 'voted' : ''} flex flex-col items-center justify-center min-w-[70px] px-3 py-2 border-2 border-slate-200 rounded-lg hover:border-indigo-400 transition ${voted ? '' : 'text-slate-500'}">
        <span class="text-lg">👍</span>
        <span class="font-bold text-lg">${idea.votes}</span>
      </button>

      <div class="flex-1">
        <div class="flex flex-wrap gap-2 items-center mb-2">
          <span class="category-badge px-2 py-1 rounded ${cat.color}">${cat.emoji} ${cat.label}</span>
          ${idea.status && idea.status !== 'new' ? `<span class="status-badge px-2 py-1 rounded ${status.color}">${status.label}</span>` : ''}
          <span class="text-xs text-slate-400">${createdDate}</span>
        </div>
        <h3 class="font-bold text-lg text-slate-800">${escapeHtml(idea.title)}</h3>
        <p class="text-slate-600 mt-1 whitespace-pre-wrap">${escapeHtml(idea.description)}</p>
        <div class="mt-3 text-sm">Submitted by ${submitter}</div>
      </div>
    </article>
  `;
}

async function handleVote(ideaId) {
  if (hasVoted(ideaId)) {
    showToast('You already upvoted this idea', 'info');
    return;
  }
  try {
    const result = await api.voteIdea(ideaId, getVoterKey());
    markAsVoted(ideaId);
    // Update local
    const idea = allIdeas.find(i => i.id === ideaId);
    if (idea) idea.votes = result.votes;
    renderIdeas();
  } catch (err) {
    console.error(err);
    showToast('Failed to vote', 'error');
  }
}

// Form handling
document.getElementById('ideaForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('submitBtn');
  const msg = document.getElementById('formMessage');

  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  const submitterName = document.getElementById('submitterName').value.trim();
  const category = document.getElementById('category').value;

  if (!title || !description) return;

  btn.disabled = true;
  btn.textContent = 'Submitting...';
  msg.classList.add('hidden');

  try {
    const newIdea = await api.submitIdea({
      title, description, submitterName, category,
      isAnonymous: submitterName === '',
    });
    allIdeas.unshift(newIdea);
    renderIdeas();
    e.target.reset();
    msg.textContent = '✅ Idea submitted! Thanks!';
    msg.className = 'text-sm text-green-600';
    msg.classList.remove('hidden');
    setTimeout(() => msg.classList.add('hidden'), 4000);
  } catch (err) {
    console.error(err);
    msg.textContent = '❌ Failed to submit — please try again.';
    msg.className = 'text-sm text-red-600';
    msg.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Submit Idea 🚀';
  }
});

// Filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderIdeas();
  });
});

// Toast helper
function showToast(message, type = 'info') {
  const colors = {
    info: 'bg-blue-500',
    error: 'bg-red-500',
    success: 'bg-green-500',
  };
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 ${colors[type]} text-white px-4 py-2 rounded-lg shadow-lg z-50`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Kick off
loadIdeas();

// Auto-refresh every 30 seconds so people see new ideas without reloading
setInterval(loadIdeas, 30000);