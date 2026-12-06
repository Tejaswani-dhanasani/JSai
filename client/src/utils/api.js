const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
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

export function fetchSchemes({ search = '', category = '' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (category.trim() && category !== 'All') params.set('category', category.trim());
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
