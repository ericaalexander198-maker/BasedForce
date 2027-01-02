import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, sendApiError } from '../lib/player-api.js';
import {
  createMemoryBackend,
  emptyStore,
  setTestBackend,
} from '../lib/player-store.js';
import { BOARD_RESET, SEASON, applyBoardReset } from '../lib/season.js';
import { finishRun, startRun } from '../lib/economy.js';

const TOKEN = 'session-token';
const WALLET = `0x${'11'.repeat(20)}`;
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
    walletAddress: WALLET,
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

async function apiCall(method, pathname, body = {}) {
  const req = {
    method,
    url: pathname,
    headers: {
      host: 'localhost',
      authorization: `Bearer ${TOKEN}`,
    },
    body,
  };
  let status = 0;
  let payload = {};
  const res = {
    writeHead(code) { status = code; },
    end(text) { payload = JSON.parse(text); },
  };
  try {
    await handleApi(req, res, new URL(pathname, 'https://localhost'));
  } catch (err) {
    sendApiError(res, err);
  }
  return { status, payload };
}

test.afterEach(() => setTestBackend(null));

const skin = { unlockedSkins: ['scout', 'vanguard'], selectedSkin: 'vanguard' };
const buy = (amount, loadout = skin) => apiCall('POST', '/api/blust/spend', { source: 'claimable', amount, loadout });
function start(extra) {
  const backend = createMemoryBackend(seedStore(seedPlayer(extra)));
  setTestBackend(backend);
  return () => backend.snapshot().players[PLAYER_KEY];
}

test('earned $BLUST buys an item without a wallet', async () => {
  const player = start({ claimableBlust: 300, walletAddress: '' });
  const result = await buy(225);
  assert.equal(result.status, 200, result.payload.error);
  assert.equal(player().claimableBlust, 75);
  assert.ok(player().loadout.unlockedSkins.includes('vanguard'));
});

test('too little balance, a wrong price, or a payout in progress buys nothing', async () => {
  for (const [extra, amount] of [[{ claimableBlust: 100 }, 225], [{ claimableBlust: 300 }, 1], [{ claimableBlust: 300, claimPending: true }, 225]]) {
    const player = start(extra);
    const result = await buy(amount);
    assert.ok(result.status >= 400);
    assert.equal(player().claimableBlust, extra.claimableBlust);
    assert.ok(!player().loadout?.unlockedSkins.includes('vanguard'));
  }
});

test('the reset locks levels and clears the board but never pays a level twice', () => {
  const player = { claimableBlust: 50, points: 900, highestCleared: 2, cleared: [1, 2], tokenLedgerV1: true };
  applyBoardReset({ players: { a: player } });
  assert.deepEqual([player.points, player.highestCleared, player.cleared, player.claimableBlust], [0, 0, [], 50]);
  assert.equal(startRun(player, 2, false).status, 403);
  player.run = { id: 'r', level: 1, at: Date.now() - 600_000 };
  assert.equal(finishRun(player, { runId: 'r', kills: 5, won: true, score: 10 }).reward, 0);
  assert.equal(player.highestCleared, 1);
  assert.equal(player.claimableBlust, 50);
});

test('claiming is switched off', async () => {
  start({ claimableBlust: 50 });
  const result = await apiCall('POST', '/api/blust/claim');
  assert.equal(result.status, 403);
  assert.match(result.payload.error, /switched off/);
});
