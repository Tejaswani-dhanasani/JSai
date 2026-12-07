const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: options.credentials || 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function fetchStats() {
  return request('/api/stats');
}

export function fetchSchemes({
  search = '',
  category = '',
  lang = 'en',
  level = '',
  page,
  limit,
  sort = '',
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (category.trim() && category !== 'All') params.set('category', category.trim());
  if (level === 'Central' || level === 'State') params.set('level', level);
  if (page !== undefined) params.set('page', String(page));
  if (limit !== undefined) params.set('limit', String(limit));
  if (sort) params.set('sort', sort);
  if (lang === 'te' || lang === 'hi') params.set('lang', lang);
  const qs = params.toString();
  return request(`/api/schemes${qs ? `?${qs}` : ''}`);
}

export function fetchSchemeById(id) {
  return request(`/api/schemes/${encodeURIComponent(id)}`);
}

export function createScheme(scheme, adminSecret) {
  return request('/api/schemes', {
    method: 'POST',
    headers: { 'x-admin-key': adminSecret },
    body: JSON.stringify(scheme),
  });
}

export function fetchTranslationDrafts(adminSecret) {
  return request('/api/schemes/admin/translations', {
    headers: { 'x-admin-key': adminSecret },
  });
}

export function reviewSchemeTranslations(id, translations, adminSecret) {
  return request(`/api/schemes/admin/translations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'x-admin-key': adminSecret },
    body: JSON.stringify({ translations }),
  });
}

export function fetchSchemeAdminStatus() {
  return request('/api/schemes/admin/status');
}

export function checkEligibility(payload) {
  return request('/api/eligibility', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function sendChatMessage({ message, lang }) {
  return request('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ message, lang }),
  });
}

export function registerAccount(profile) {
  return request('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    body: JSON.stringify(profile),
  });
}

export function loginAccount({ identifier, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    body: JSON.stringify({ identifier, password }),
  });
}

export function fetchCurrentUser() {
  return request('/api/auth/me', { credentials: 'include' });
}

export function logoutAccount() {
  return request('/api/auth/logout', { method: 'POST', credentials: 'include' });
}

export function fetchAccountDashboard() {
  return request('/api/account/dashboard', { credentials: 'include' });
}

export function saveScheme(schemeId) {
  return request(`/api/account/saved-schemes/${encodeURIComponent(schemeId)}`, {
    method: 'PUT',
    credentials: 'include',
  });
}

export function unsaveScheme(schemeId) {
  return request(`/api/account/saved-schemes/${encodeURIComponent(schemeId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
}

export function updateApplication(schemeId, details) {
  return request(`/api/account/applications/${encodeURIComponent(schemeId)}`, {
    method: 'PUT',
    credentials: 'include',
    body: JSON.stringify(details),
  });
}

export function removeApplication(schemeId) {
  return request(`/api/account/applications/${encodeURIComponent(schemeId)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
}
