async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { accept: 'application/json' };
  if (body) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed.');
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
