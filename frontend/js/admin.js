// ============================================================
// ADMIN PAGE — login, review, moderate, take notes
// ============================================================

const ADMIN_TOKEN_KEY = 'devclub_admin_token';

const CATEGORY_META = {
  'idea':          { emoji: '💡', label: 'Idea',          color: 'bg-indigo-100 text-indigo-700' },
  'hackathon':     { emoji: '🏆', label: 'Hackathon',     color: 'bg-amber-100 text-amber-700' },
  'show-and-tell': { emoji: '🎤', label: 'Show & Tell',   color: 'bg-pink-100 text-pink-700' },
  'learning':      { emoji: '🧠', label: 'Learning',      color: 'bg-emerald-100 text-emerald-700' },
  'shoutout':      { emoji: '🙌', label: 'Shoutout',      color: 'bg-purple-100 text-purple-700' },
  'pain-point':    { emoji: '🔧', label: 'Pain Point',    color: 'bg-red-100 text-red-700' },
};

const STATUS_OPTIONS = [
  { value: 'new',        label: 'New',        color: 'bg-slate-100 text-slate-700' },
  { value: 'discussed',  label: 'Discussed',  color: 'bg-blue-100 text-blue-700' },
  { value: 'picked-up',  label: 'Picked Up',  color: 'bg-green-100 text-green-700' },
  { value: 'parked',     label: 'Parked',     color: 'bg-yellow-100 text-yellow-700' },
  { value: 'rejected',   label: 'Rejected',   color: 'bg-red-100 text-red-700' },
];

let allIdeas = [];
let filters = { search: '', status: 'all', category: 'all', sort: 'votes' };

// -------- Auth --------
function getToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
}

async function checkAuth() {
  const token = getToken();
  if (!token) return showLogin();
  try {
    allIdeas = await api.adminGetIdeas(token);
    showAdmin();
  } catch (err) {
    console.error(err);
    clearToken();
    showLogin();
  }
}

function showLogin() {
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('adminScreen').classList.add('hidden');
  document.getElementById('logoutBtn').classList.add('hidden');
}

function showAdmin() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('adminScreen').classList.remove('hidden');
  document.getElementById('logoutBtn').classList.remove('hidden');
  renderStats();
  renderIdeas();
}

// -------- Login Form --------
document.getElementById('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = document.getElementById('loginError');
  err.classList.add('hidden');

  const password = document.getElementById('password').value;
  try {
    const result = await api.adminLogin(password);
    setToken(result.token);
    await checkAuth();
  } catch (e) {
    err.textContent = 'Invalid password';
    err.classList.remove('hidden');
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  clearToken();
  showLogin();
});

// -------- Stats --------
function renderStats() {
  document.getElementById('statTotal').textContent = allIdeas.length;
  document.getElementById('statNew').textContent = allIdeas.filter(i => !i.status || i.status === 'new').length;
  document.getElementById('statDiscussed').textContent = allIdeas.filter(i => i.status === 'discussed').length;
  document.getElementById('statPicked').textContent = allIdeas.filter(i => i.status === 'picked-up').length;
  document.getElementById('statVotes').textContent = allIdeas.reduce((sum, i) => sum + (i.votes || 0), 0);
}

// -------- Ideas List --------
function renderIdeas() {
  const list = document.getElementById('adminIdeasList');
  let filtered = allIdeas.slice();

  if (filters.search) {
    const q = filters.search.toLowerCase();
    filtered = filtered.filter(i =>
      (i.title || '').toLowerCase().includes(q) ||
      (i.description || '').toLowerCase().includes(q) ||
      (i.submitterName || '').toLowerCase().includes(q)
    );
  }
  if (filters.status !== 'all') {
    filtered = filtered.filter(i => (i.status || 'new') === filters.status);
  }
  if (filters.category !== 'all') {
    filtered = filtered.filter(i => i.category === filters.category);
  }

  if (filters.sort === 'votes') {
    filtered.sort((a, b) => b.votes - a.votes);
  } else if (filters.sort === 'newest') {
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else {
    filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }

  if (filtered.length === 0) {
    list.innerHTML = `<div class="text-center py-12 text-slate-400 bg-white rounded-xl">No ideas match.</div>`;
    return;
  }

  list.innerHTML = filtered.map(idea => renderAdminCard(idea)).join('');
  wireCardEvents();
}

function renderAdminCard(idea) {
  const cat = CATEGORY_META[idea.category] || CATEGORY_META['idea'];
  const currentStatus = idea.status || 'new';
  const statusBadge = STATUS_OPTIONS.find(s => s.value === currentStatus);

  const submitterInfo = idea.isAnonymous
    ? `<span class="text-amber-600">🕶️ Anonymous</span> <span class="text-xs text-slate-400">(real: ${escapeHtml(idea.submitterName || 'unknown')})</span>`
    : `<span class="text-slate-700">${escapeHtml(idea.submitterName || 'Unknown')}</span>`;

  const createdDate = new Date(idea.createdAt).toLocaleString();

  return `
    <article data-id="${idea.id}" class="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
      <div class="flex justify-between items-start gap-4">
        <div class="flex-1">
          <div class="flex flex-wrap gap-2 items-center mb-2">
            <span class="category-badge px-2 py-1 rounded ${cat.color}">${cat.emoji} ${cat.label}</span>
            <span class="status-badge px-2 py-1 rounded ${statusBadge.color}">${statusBadge.label}</span>
            <span class="text-xs text-slate-400">${createdDate}</span>
          </div>
          <h3 class="font-bold text-lg text-slate-800">${escapeHtml(idea.title)}</h3>
          <p class="text-slate-600 mt-1 whitespace-pre-wrap">${escapeHtml(idea.description)}</p>
          <div class="mt-2 text-sm">Submitted by ${submitterInfo}</div>
        </div>
        <div class="flex flex-col items-center px-4 py-2 bg-indigo-50 rounded-lg min-w-[70px]">
          <span class="text-2xl">👍</span>
          <span class="font-bold text-xl text-indigo-700">${idea.votes}</span>
        </div>
      </div>

      <!-- Admin Controls -->
      <div class="mt-4 pt-4 border-t border-slate-200 space-y-3">
        <div class="flex flex-wrap gap-2 items-center">
          <label class="text-sm font-medium text-slate-700">Status:</label>
          ${STATUS_OPTIONS.map(s => `
            <button data-action="status" data-id="${idea.id}" data-value="${s.value}"
              class="text-xs px-3 py-1 rounded-full border ${currentStatus === s.value ? s.color + ' border-transparent font-semibold' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'}">
              ${s.label}
            </button>
          `).join('')}
        </div>

        <div>
          <label class="text-sm font-medium text-slate-700 block mb-1">📝 Meeting Notes</label>
          <textarea data-field="notes" data-id="${idea.id}" rows="2"
            class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            placeholder="Notes from the discussion...">${escapeHtml(idea.notes || '')}</textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
          <div>
            <label class="text-xs font-medium text-slate-700 block mb-1">🎯 Action</label>
            <input type="text" data-field="actionItem" data-id="${idea.id}"
              value="${escapeHtml(idea.actionItem || '')}"
              class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              placeholder="What needs to happen?" />
          </div>
          <div>
            <label class="text-xs font-medium text-slate-700 block mb-1">👤 Assignee</label>
            <input type="text" data-field="assignee" data-id="${idea.id}"
              value="${escapeHtml(idea.assignee || '')}"
              class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              placeholder="Who's doing it?" />
          </div>
          <div>
            <label class="text-xs font-medium text-slate-700 block mb-1">📅 Due</label>
            <input type="date" data-field="dueDate" data-id="${idea.id}"
              value="${idea.dueDate || ''}"
              class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button data-action="save" data-id="${idea.id}"
            class="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-lg">
            💾 Save Changes
          </button>
        </div>
      </div>
    </article>
  `;
}

function wireCardEvents() {
  document.querySelectorAll('[data-action="status"]').forEach(btn => {
    btn.addEventListener('click', () => updateIdea(btn.dataset.id, { status: btn.dataset.value }));
  });
  document.querySelectorAll('[data-action="save"]').forEach(btn => {
    btn.addEventListener('click', () => saveCardEdits(btn.dataset.id));
  });
}

function saveCardEdits(id) {
  const card = document.querySelector(`article[data-id="${id}"]`);
  const updates = {};
  card.querySelectorAll('[data-field]').forEach(el => {
    updates[el.dataset.field] = el.value;
  });
  updateIdea(id, updates);
}

async function updateIdea(id, updates) {
  try {
    const updated = await api.adminUpdateIdea(getToken(), id, updates);
    const index = allIdeas.findIndex(i => i.id === id);
    if (index !== -1) allIdeas[index] = updated;
    renderStats();
    renderIdeas();
    showToast('✅ Saved', 'success');
  } catch (err) {
    console.error(err);
    showToast('❌ Failed to save', 'error');
  }
}

// -------- Filters --------
document.getElementById('searchBox').addEventListener('input', e => {
  filters.search = e.target.value; renderIdeas();
});
document.getElementById('statusFilter').addEventListener('change', e => {
  filters.status = e.target.value; renderIdeas();
});
document.getElementById('categoryFilter').addEventListener('change', e => {
  filters.category = e.target.value; renderIdeas();
});
document.getElementById('sortBy').addEventListener('change', e => {
  filters.sort = e.target.value; renderIdeas();
});

// -------- Export CSV --------
document.getElementById('exportBtn').addEventListener('click', () => {
  const headers = ['Title', 'Description', 'Category', 'Status', 'Votes', 'Submitter', 'Anonymous', 'Notes', 'Action', 'Assignee', 'Due Date', 'Created'];
  const rows = allIdeas.map(i => [
    i.title, i.description, i.category, i.status || 'new', i.votes,
    i.submitterName || '', i.isAnonymous ? 'Yes' : 'No',
    i.notes || '', i.actionItem || '', i.assignee || '', i.dueDate || '',
    i.createdAt,
  ]);
  const csv = [headers, ...rows]
    .map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dev-club-ideas-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// -------- Helpers --------
function showToast(message, type = 'info') {
  const colors = { info: 'bg-blue-500', error: 'bg-red-500', success: 'bg-green-500' };
  const toast = document.createElement('div');
  toast.className = `fixed bottom-4 right-4 ${colors[type]} text-white px-4 py-2 rounded-lg shadow-lg z-50`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// Kick off
checkAuth();