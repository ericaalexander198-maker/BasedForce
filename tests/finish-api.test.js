import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, FINISH_RATE_MAX } from '../lib/player-api.js';

function mockRes() {
  return {
    statusCode: 0,
    body: '',
    writeHead(status) { this.statusCode = status; },
    end(chunk) { this.body = chunk ? String(chunk) : ''; },
  };
}

async function api(method, pathname, { body, token, ip } = {}) {
  const req = {
    method,
    headers: {
      host: '127.0.0.1',
      'x-real-ip': ip || '203.0.113.10',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body || {},
    on() {},
  };
  const res = mockRes();
  await handleApi(req, res, new URL(pathname, 'http://127.0.0.1'));
  let data = {};
  try {
    data = res.body ? JSON.parse(res.body) : {};
  } catch {
    data = { raw: res.body };
  }
  return { status: res.statusCode, data };
}

test('/api/run/finish rate limit trips after too many attempts', async () => {
  const stamp = Date.now();
  const username = `fin_${stamp.toString(36)}`.slice(0, 16);
  const ip = `198.51.${(stamp >> 8) & 255}.${stamp & 255}`;
  const signup = await api('POST', '/api/auth/signup', {
    ip,
    body: {
      username,
      password: 'password1',
      email: `${username}@gmail.com`,
      country: 'US',
    },
  });
  assert.equal(signup.status, 200, signup.data.error);
  const token = signup.data.token;
  assert.ok(token);

  const started = await api('POST', '/api/run/start', {
    token,
    ip,
    body: { level: 1 },
  });
  assert.equal(started.status, 200, started.data.error);
  const runId = started.data.runId;
  assert.ok(runId);

  let last = null;
  for (let i = 0; i < FINISH_RATE_MAX; i += 1) {
    last = await api('POST', '/api/run/finish', {
      token,
      ip,
      body: { runId, won: false, kills: 0, score: 0 },
    });
    assert.notEqual(last.status, 429, `finish ${i + 1} should still be allowed`);
  }

  const blocked = await api('POST', '/api/run/finish', {
    token,
    ip,
    body: { runId, won: false, kills: 0, score: 0 },
  });
  assert.equal(blocked.status, 429);
  assert.match(blocked.data.error, /Too many run finishes/);
});
