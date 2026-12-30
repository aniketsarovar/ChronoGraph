import { APP_CONFIG } from './config';

export const AUTH_TOKEN_KEY = 'chronograph-auth-token';

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

/**
 * Shared REST API client talking to the FastAPI backend.
 * Automatically attaches JWT Bearer token when signed in.
 */
export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };

  const hasJsonBody =
    options.body !== undefined &&
    options.body !== null &&
    !(options.body instanceof FormData);

  if (hasJsonBody && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
      ...options,
      headers,
      body: hasJsonBody ? JSON.stringify(options.body) : options.body,
    });
  } catch {
    throw new ApiError(
      `Cannot reach backend API at ${APP_CONFIG.apiBaseUrl}. Ensure FastAPI is running on port 8000.`,
      0
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const detail =
      (payload && typeof payload === 'object' && (payload.detail || payload.message)) ||
      `Request failed with status ${response.status}`;
    if (response.status === 401 && typeof window !== 'undefined' && token) {
      window.dispatchEvent(new CustomEvent('chronograph:auth-expired'));
    }
    throw new ApiError(String(detail), response.status, payload);
  }

  return payload;
}

export const api = {
  health: () => apiRequest('/health'),
  register: (data) => apiRequest('/auth/register', { method: 'POST', body: data }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
  auditLogs: (limit = 50) => apiRequest(`/auth/audit-logs?limit=${limit}`),
  listEvents: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/events${suffix}`);
  },
  eventsGraph: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/events/graph${suffix}`);
  },
  seedEvents: () => apiRequest('/events/seed', { method: 'POST' }),
  listReconstructions: () => apiRequest('/reconstruction'),
  getReconstruction: (incidentId) =>
    apiRequest(`/reconstruction/${encodeURIComponent(incidentId)}`),
  copilotStatus: () => apiRequest('/copilot/status'),
  copilotInvestigations: () => apiRequest('/copilot/investigations'),
  copilotIndex: () => apiRequest('/copilot/index', { method: 'POST' }),
  copilotSessions: (investigationId = '') =>
    apiRequest(
      investigationId
        ? `/copilot/sessions?investigation_id=${encodeURIComponent(investigationId)}`
        : '/copilot/sessions'
    ),
  copilotCreateSession: (data) =>
    apiRequest('/copilot/sessions', { method: 'POST', body: data }),
  copilotGetSession: (sessionId) =>
    apiRequest(`/copilot/sessions/${encodeURIComponent(sessionId)}`),
  copilotDeleteSession: (sessionId) =>
    apiRequest(`/copilot/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    }),
  copilotAsk: (data) => apiRequest('/copilot/ask', { method: 'POST', body: data }),
  listAnomalies: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/anomalies${suffix}`);
  },
  scanAnomalies: () => apiRequest('/anomalies/scan', { method: 'POST' }),
  updateAnomalyStatus: (alertId, data) =>
    apiRequest(`/anomalies/${encodeURIComponent(alertId)}/status`, {
      method: 'PATCH',
      body: data,
    }),
};
