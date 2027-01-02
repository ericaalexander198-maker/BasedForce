import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, sendApiError } from '../lib/player-api.js';
import {
  createMemoryBackend,
  emptyStore,
  setTestBackend,
} from '../lib/player-store.js';
import { BOARD_RESET, SEASON } from '../lib/season.js';
import { ADMIN_USERNAME } from '../src/weekly.js';

function emptyReadyStore() {
  return {
    ...emptyStore(),
    progressResetV1: true,
    season: SEASON,
    boardReset: BOARD_RESET,
  };
}

async function api(method, pathname, { body, token, ip } = {}) {
  const req = {
    method,
    url: pathname,
    headers: {
      host: 'localhost',
      'x-real-ip': ip || '203.0.113.40',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body || {},
  };
  let status = 0;
  let payload = {};
  const res = {
    writeHead(code) { status = code; },
    end(text) { payload = text ? JSON.parse(text) : {}; },
  };
  try {
    await handleApi(req, res, new URL(pathname, 'https://localhost'));
  } catch (err) {
    sendApiError(res, err);
  }
  return { status, payload };
}

function signupBody(extra = {}) {
  return {
    username: 'pilot_one',
    password: 'password1',
    email: 'pilot.one@gmail.com',
    country: 'US',
    ...extra,
  };
}

const savedMail = {
  user: process.env.GMAIL_USER,
  pass: process.env.GMAIL_APP_PASSWORD,
};

test.beforeEach(() => {
  delete process.env.GMAIL_USER;
  delete process.env.GMAIL_APP_PASSWORD;
});

test.afterEach(() => {
  setTestBackend(null);
  if (savedMail.user == null) delete process.env.GMAIL_USER;
  else process.env.GMAIL_USER = savedMail.user;
  if (savedMail.pass == null) delete process.env.GMAIL_APP_PASSWORD;
  else process.env.GMAIL_APP_PASSWORD = savedMail.pass;
});

test('GET /api/auth/config reports whether email codes are on', async () => {
  setTestBackend(createMemoryBackend(emptyReadyStore()));
  const result = await api('GET', '/api/auth/config');
  assert.equal(result.status, 200);
  assert.equal(result.payload.emailCodes, false);
});

test('signup creates a session and /api/me returns that player', async () => {
  const backend = createMemoryBackend(emptyReadyStore());
  setTestBackend(backend);

  const signup = await api('POST', '/api/auth/signup', { body: signupBody() });
  assert.equal(signup.status, 200, signup.payload.error);
  assert.ok(signup.payload.token);
  assert.equal(signup.payload.player.username, 'pilot_one');
  assert.equal(signup.payload.admin, false);

  const me = await api('GET', '/api/me', { token: signup.payload.token });
  assert.equal(me.status, 200, me.payload.error);
  assert.equal(me.payload.player.username, 'pilot_one');
  assert.equal(me.payload.admin, false);

  const live = backend.snapshot().players['user:pilot_one'];
  assert.equal(live.email, 'pilotone@gmail.com');
  assert.ok(live.passwordHash);
  assert.equal(live.passwordHash.includes('password1'), false);
});

test('signup rejects a short password, bad username, non-Gmail, and missing country', async () => {
  setTestBackend(createMemoryBackend(emptyReadyStore()));

  const short = await api('POST', '/api/auth/signup', { body: signupBody({ password: 'short' }) });
  assert.equal(short.status, 400);
  assert.match(short.payload.error, /Password must be 8 to 128/);

  const badName = await api('POST', '/api/auth/signup', { body: signupBody({ username: 'ab' }) });
  assert.equal(badName.status, 400);
  assert.match(badName.payload.error, /Username must be 3 to 16/);

  const notGmail = await api('POST', '/api/auth/signup', { body: signupBody({ email: 'pilot@example.com' }) });
  assert.equal(notGmail.status, 400);
  assert.match(notGmail.payload.error, /Gmail/);

  const noCountry = await api('POST', '/api/auth/signup', { body: signupBody({ country: '' }) });
  assert.equal(noCountry.status, 400);
  assert.match(noCountry.payload.error, /country/);
});

test('signup refuses a taken username, a taken Gmail, and the admin name', async () => {
  setTestBackend(createMemoryBackend(emptyReadyStore()));

  const first = await api('POST', '/api/auth/signup', { body: signupBody() });
  assert.equal(first.status, 200, first.payload.error);

  const sameName = await api('POST', '/api/auth/signup', {
    body: signupBody({ email: 'other.pilot@gmail.com' }),
  });
  assert.equal(sameName.status, 409);
  assert.match(sameName.payload.error, /username is already taken/);

  const sameMail = await api('POST', '/api/auth/signup', {
    body: signupBody({ username: 'pilot_two', email: 'pilotone+tag@gmail.com' }),
  });
  assert.equal(sameMail.status, 409);
  assert.match(sameMail.payload.error, /Gmail already has an account/);

  const adminName = await api('POST', '/api/auth/signup', {
    body: signupBody({ username: ADMIN_USERNAME, email: 'admin.try@gmail.com' }),
  });
  assert.equal(adminName.status, 409);
  assert.match(adminName.payload.error, /username is already taken/);
});

test('login accepts username or Gmail and rejects a wrong password', async () => {
  setTestBackend(createMemoryBackend(emptyReadyStore()));
  const signup = await api('POST', '/api/auth/signup', { body: signupBody() });
  assert.equal(signup.status, 200, signup.payload.error);

  const byName = await api('POST', '/api/auth/login', {
    body: { login: 'pilot_one', password: 'password1' },
  });
  assert.equal(byName.status, 200, byName.payload.error);
  assert.ok(byName.payload.token);
  assert.equal(byName.payload.player.username, 'pilot_one');

  const byMail = await api('POST', '/api/auth/login', {
    body: { login: 'Pilot.One@gmail.com', password: 'password1' },
  });
  assert.equal(byMail.status, 200, byMail.payload.error);
  assert.equal(byMail.payload.player.username, 'pilot_one');

  const wrong = await api('POST', '/api/auth/login', {
    body: { login: 'pilot_one', password: 'wrong-password' },
  });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.payload.error, 'Wrong username or password.');

  const missing = await api('POST', '/api/auth/login', { body: { login: 'pilot_one' } });
  assert.equal(missing.status, 400);
});

test('login rate-limits repeated failures for the same name', async () => {
  setTestBackend(createMemoryBackend(emptyReadyStore()));
  const signup = await api('POST', '/api/auth/signup', { body: signupBody() });
  assert.equal(signup.status, 200, signup.payload.error);

  let last = null;
  for (let i = 0; i < 8; i += 1) {
    last = await api('POST', '/api/auth/login', {
      ip: '198.51.100.20',
      body: { login: 'pilot_one', password: 'wrong-password' },
    });
    assert.equal(last.status, 401, `failure ${i + 1} should still be a wrong password`);
  }

  const blocked = await api('POST', '/api/auth/login', {
    ip: '198.51.100.20',
    body: { login: 'pilot_one', password: 'wrong-password' },
  });
  assert.equal(blocked.status, 429);
  assert.match(blocked.payload.error, /Too many attempts/);
});

test('/api/me and play routes reject a missing or expired session', async () => {
  const backend = createMemoryBackend({
    ...emptyReadyStore(),
    players: {
      'user:pilot_one': {
        username: 'pilot_one',
        country: 'US',
        points: 0,
        claimableBlust: 0,
        tokenLedgerV1: true,
        testGrant: true,
      },
    },
    sessions: {
      expired: { playerKey: 'user:pilot_one', expires: Date.now() - 1000 },
    },
  });
  setTestBackend(backend);

  const noToken = await api('GET', '/api/me');
  assert.equal(noToken.status, 401);

  const expired = await api('GET', '/api/me', { token: 'expired' });
  assert.equal(expired.status, 401);

  const start = await api('POST', '/api/run/start', { body: { level: 1 } });
  assert.equal(start.status, 401);

  const finish = await api('POST', '/api/run/finish', { body: { runId: 'none', won: false } });
  assert.equal(finish.status, 401);
});

test('email code and reset stay closed when mail is not configured', async () => {
  setTestBackend(createMemoryBackend(emptyReadyStore()));

  const code = await api('POST', '/api/auth/code', {
    body: { email: 'pilot.one@gmail.com', purpose: 'signup' },
  });
  assert.equal(code.status, 503);
  assert.match(code.payload.error, /Email codes are not set up/);

  const reset = await api('POST', '/api/auth/reset', {
    body: { email: 'pilot.one@gmail.com', password: 'password2', code: '000000' },
  });
  assert.equal(reset.status, 400);
  assert.equal(reset.payload.error, 'Wrong or expired code.');
});

test('admin login stays off until ADMIN_PASSWORD is set', async () => {
  const previous = process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_PASSWORD;
  setTestBackend(createMemoryBackend(emptyReadyStore()));
  try {
    const result = await api('POST', '/api/auth/login', {
      body: { login: ADMIN_USERNAME, password: 'anything1' },
    });
    assert.equal(result.status, 503);
    assert.match(result.payload.error, /Admin login is off/);
  } finally {
    if (previous == null) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous;
  }
});
