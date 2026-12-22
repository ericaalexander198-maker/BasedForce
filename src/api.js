import { readableError, STORAGE_LOGIN_ERROR } from './errors.js';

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
    if (response.status === 503) {
      message = STORAGE_LOGIN_ERROR;
    } else if (!message) {
      const plain = text.replace(/\s+/g, ' ').trim();
      message = plain
        ? `Login request failed (${response.status}): ${plain.slice(0, 180)}`
        : `Login request failed (${response.status}).`;
    } else if (response.status === 404 && !/404/.test(message)) {
      message = `Login request failed (404): ${message}`;
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

export function requestNonce(address, chainId) {
  return request('/api/login/nonce', { method: 'POST', body: { address, chainId } });
}

export function verifyLogin(address, signature) {
  return request('/api/login/verify', { method: 'POST', body: { address, signature } });
}

export function fetchMe(token) {
  return request('/api/me', { token });
}

export function saveUsername(token, username) {
  return request('/api/username', { method: 'POST', token, body: { username } });
}

export function saveProgress(token, payload) {
  return request('/api/progress', { method: 'POST', token, body: payload });
}

export function fetchLeaderboard() {
  return request('/api/leaderboard');
}

export function fetchAdminPlayers(token) {
  return request('/api/admin/players', { token });
}

export function patchAdminPlayer(token, wallet, payload) {
  return request(`/api/admin/players/${encodeURIComponent(wallet)}`, { method: 'PATCH', token, body: payload });
}
