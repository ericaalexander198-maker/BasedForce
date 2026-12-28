import { readableError } from './errors.js';

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { accept: 'application/json' };
  if (body) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  if (!response.ok) {
    let message = readableError(data.error || data.message || data, '');
    if (!message) {
      const plain = text.replace(/\s+/g, ' ').trim();
      message = plain
        ? `Request failed (${response.status}): ${plain.slice(0, 180)}`
        : `Request failed (${response.status}).`;
    } else if (response.status === 404 && !/404/.test(message)) {
      message = `Request failed (404): ${message}`;
    }
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function fetchMe(token) {
  return request('/api/me', { token });
}

export function authCall(step, body) {
  return request(`/api/auth/${step}`, { method: 'POST', body });
}

export function authConfig() {
  return request('/api/auth/config');
}

export function saveProgress(token, payload) {
  return request('/api/progress', { method: 'POST', token, body: payload });
}

export function saveProfile(token, payload) {
  return request('/api/profile', { method: 'POST', token, body: payload });
}

export function saveWallet(token, address) {
  return request('/api/wallet', { method: 'POST', token, body: { address } });
}

export function startRunOnServer(token, level) {
  return request('/api/run/start', { method: 'POST', token, body: { level } });
}

export function finishRunOnServer(token, payload) {
  return request('/api/run/finish', { method: 'POST', token, body: payload });
}

export function claimReward(token, id) {
  return request('/api/claim', { method: 'POST', token, body: { id } });
}

export function claimBlust(token) {
  return request('/api/blust/claim', { method: 'POST', token, body: {} });
}

export function spendBlust(token, payload) {
  return request('/api/blust/spend', { method: 'POST', token, body: payload });
}

export function fetchLeaderboard() {
  return request('/api/leaderboard');
}

export function fetchAdminPlayers(token) {
  return request('/api/admin/players', { token });
}

export function patchAdminPlayer(token, username, payload) {
  return request(`/api/admin/players/${encodeURIComponent(username)}`, { method: 'PATCH', token, body: payload });
}
