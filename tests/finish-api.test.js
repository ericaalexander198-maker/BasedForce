import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, sendApiError, FINISH_RATE_MAX } from '../lib/player-api.js';
import {
  createMemoryBackend,
  emptyStore,
  loadStore,
  saveStore,
  setTestBackend,
} from '../lib/player-store.js';
import { BOARD_RESET, SEASON } from '../lib/season.js';
import { MAX_RUN_MS } from '../lib/economy.js';
import { expectedKills, runReward } from '../src/rewards.js';

const TOKEN = 'session-token';
const PLAYER_KEY = 'user:pilot';

function seedPlayer(extra = {}) {
  return {
    username: 'pilot',
    country: 'US',
    points: 0,
    claimableBlust: 0,
    blustBalance: 0,
    airdropEarned: 0,
    highestCleared: 0,
    tokenLedgerV1: true,
    testGrant: true,
    lastCheckIn: '',
    ...extra,
  };
}

function seedStore(player) {
  return {
    ...emptyStore(),
    progressResetV1: true,
    season: SEASON,
    boardReset: BOARD_RESET,
    players: { [PLAYER_KEY]: player },
    sessions: {
      [TOKEN]: { playerKey: PLAYER_KEY, expires: Date.now() + 60 * 60 * 1000 },
    },
  };
}

async function api(method, pathname, { body, token, ip } = {}) {
  const req = {
    method,
    url: pathname,
    headers: {
      host: 'localhost',
      'x-real-ip': ip || '203.0.113.10',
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

async function ageCurrentRun(msAgo) {
  const store = await loadStore();
  store.players[PLAYER_KEY].run.at = Date.now() - msAgo;
  await saveStore(store);
}

test.afterEach(() => {
  setTestBackend(null);
});

test('/api/run/finish requires a session', async () => {
  setTestBackend(createMemoryBackend(seedStore(seedPlayer())));
  const result = await api('POST', '/api/run/finish', {
    body: { runId: 'none', won: false, kills: 0, score: 0 },
  });
  assert.equal(result.status, 401);
});

test('/api/run/finish pays a first clear once through HTTP', async () => {
  const backend = createMemoryBackend(seedStore(seedPlayer()));
  setTestBackend(backend);

  const started = await api('POST', '/api/run/start', { token: TOKEN, body: { level: 1 } });
  assert.equal(started.status, 200, started.payload.error);
  assert.ok(started.payload.runId);
  await ageCurrentRun(40_000);

  const kills = expectedKills(1) - 1;
  const finish = await api('POST', '/api/run/finish', {
    token: TOKEN,
    body: { runId: started.payload.runId, won: true, kills, score: 1200 },
  });
  assert.equal(finish.status, 200, finish.payload.error);
  assert.equal(finish.payload.reward, runReward(1, kills, true));
  assert.equal(finish.payload.player.highestCleared, 1);

  const replay = await api('POST', '/api/run/finish', {
    token: TOKEN,
    body: { runId: started.payload.runId, won: true, kills, score: 1200 },
  });
  assert.equal(replay.status, 409);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, runReward(1, kills, true));
  assert.equal(live.highestCleared, 1);
  assert.equal(live.run.id, '');
});

test('/api/run/finish rejects a stale run and pays nothing', async () => {
  const runId = 'stale-run';
  const backend = createMemoryBackend(seedStore(seedPlayer({
    claimableBlust: 0,
    run: { id: runId, level: 1, at: Date.now() - MAX_RUN_MS - 1 },
  })));
  setTestBackend(backend);

  const stale = await api('POST', '/api/run/finish', {
    token: TOKEN,
    body: { runId, won: true, kills: expectedKills(1) - 1, score: 1200 },
  });
  assert.equal(stale.status, 409);
  assert.match(stale.payload.error, /expired/);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, 0);
  assert.equal(live.highestCleared, 0);
  assert.equal(live.points, 0);
  assert.equal(live.run.id, '');
});

test('/api/run/finish rate limit trips after too many attempts', async () => {
  const backend = createMemoryBackend(seedStore(seedPlayer({
    run: { id: 'rate-run', level: 1, at: Date.now() - 40_000 },
  })));
  setTestBackend(backend);

  let last = null;
  for (let i = 0; i < FINISH_RATE_MAX; i += 1) {
    last = await api('POST', '/api/run/finish', {
      token: TOKEN,
      ip: '198.51.100.10',
      body: { runId: 'rate-run', won: false, kills: 0, score: 0 },
    });
    assert.notEqual(last.status, 429, `finish ${i + 1} should still be allowed`);
  }

  const blocked = await api('POST', '/api/run/finish', {
    token: TOKEN,
    ip: '198.51.100.10',
    body: { runId: 'rate-run', won: false, kills: 0, score: 0 },
  });
  assert.equal(blocked.status, 429);
  assert.match(blocked.payload.error, /Too many run finishes/);
  assert.equal(backend.snapshot().players[PLAYER_KEY].highestCleared, 0);
});
