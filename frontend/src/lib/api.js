const BASE = import.meta.env.VITE_API_URL || '';
const CLIENT_KEY = 'ami_client_id';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function makeId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
}

/** Anonymous identity: a random id kept in this browser. There is no login. */
export function getClientId() {
  let id = localStorage.getItem(CLIENT_KEY);
  if (!id) {
    id = makeId();
    localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

export function resetClientId() {
  localStorage.removeItem(CLIENT_KEY);
  return getClientId();
}

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': getClientId() },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the API. Check that the deployment has its API and database configured.', 0);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status);
  }
  return data;
}

/** Uploads a PDF file (FormData) to the backend for text extraction. */
async function uploadResume(file) {
  const form = new FormData();
  form.append('file', file);
  let res;
  try {
    res = await fetch(`${BASE}/api/resume/parse`, {
      method: 'POST',
      headers: { 'X-Client-Id': getClientId() },
      body: form,
    });
  } catch {
    throw new ApiError('Cannot reach the API. Check that the deployment has its API and database configured.', 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.message || `Resume upload failed (${res.status})`, res.status);
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  dashboard: () => request('/dashboard/stats'),
  analytics: () => request('/analytics/performance'),
  aiInsights: () => request('/analytics/ai-insights'),
  listInterviews: () => request('/interviews'),
  startInterview: (payload) => request('/interviews', { method: 'POST', body: payload }),
  getInterview: (id) => request(`/interviews/${id}`),
  submitAnswer: (id, payload) => request(`/interviews/${id}/answers`, { method: 'POST', body: payload }),
  nextQuestion: (id) => request(`/interviews/${id}/next`, { method: 'POST' }),
  askCoach: (id, message) => request(`/interviews/${id}/coach`, { method: 'POST', body: { message } }),
  completeInterview: (id) => request(`/interviews/${id}/complete`, { method: 'POST' }),
  getReport: (id) => request(`/interviews/${id}/report`),
  deleteInterview: (id) => request(`/interviews/${id}`, { method: 'DELETE' }),
  deleteAllInterviews: () => request('/interviews', { method: 'DELETE' }),
  parseResume: (file) => uploadResume(file),
};
