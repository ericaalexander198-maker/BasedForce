import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, sendApiError, setPayoutApiForTests, setClaimOpenForTests } from '../lib/player-api.js';
import {
  createMemoryBackend,
  emptyStore,
  setTestBackend,
} from '../lib/player-store.js';
import { BOARD_RESET, SEASON } from '../lib/season.js';

setClaimOpenForTests(true);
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

function installHeldPayout(payouts) {
  let release;
  let started;
  const held = new Promise((resolve) => { release = resolve; });
  const payoutStarted = new Promise((resolve) => { started = resolve; });
  setPayoutApiForTests({
    payoutReady: () => true,
    payoutClaim: async (to, amount) => {
      payouts.push({ to, amount });
      started();
      await held;
      return { txHash: `0xclaim${payouts.length}`, amount };
    },
    readTokenBalance: async () => 0,
    verifySpendTransfer: async () => ({}),
  });
  return { payoutStarted, release };
}

test.afterEach(() => {
  setTestBackend(null);
  setPayoutApiForTests(null);
});

test('a second claim is refused while the first payout is still in flight', async () => {
  const payouts = [];
  const { payoutStarted, release } = installHeldPayout(payouts);
  const backend = createMemoryBackend(seedStore(seedPlayer({ claimableBlust: 40 })));
  setTestBackend(backend);

  const firstPromise = apiCall('POST', '/api/blust/claim');
  await payoutStarted;

  assert.equal(backend.snapshot().players[PLAYER_KEY].claimPending, true);

  const second = await apiCall('POST', '/api/blust/claim');
  assert.equal(second.status, 409);
  assert.equal(second.payload.error, 'A claim is already in progress.');
  assert.equal(payouts.length, 1);
  assert.equal(payouts[0].amount, 40);
  assert.equal(payouts[0].to, WALLET);

  release();
  const first = await firstPromise;
  assert.equal(first.status, 200, first.payload.error);
  assert.equal(first.payload.amount, 40);
  assert.equal(payouts.length, 1);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, 0);
  assert.equal(live.claimPending, false);
});

test('overlapping claims still produce one payout', async () => {
  const payouts = [];
  setPayoutApiForTests({
    payoutReady: () => true,
    payoutClaim: async (to, amount) => {
      payouts.push({ to, amount });
      await new Promise((resolve) => setTimeout(resolve, 30));
      return { txHash: `0xclaim${payouts.length}`, amount };
    },
    readTokenBalance: async () => 0,
    verifySpendTransfer: async () => ({}),
  });
  const backend = createMemoryBackend(seedStore(seedPlayer({ claimableBlust: 40 })));
  setTestBackend(backend);
  backend.holdNextLoads(2);

  const [first, second] = await Promise.all([
    apiCall('POST', '/api/blust/claim'),
    apiCall('POST', '/api/blust/claim'),
  ]);

  const statuses = [first.status, second.status].sort();
  assert.equal(payouts.length, 1);
  assert.equal(payouts[0].amount, 40);
  assert.equal(statuses[0], 200);
  assert.ok(statuses[1] === 409 || statuses[1] === 400);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, 0);
  assert.equal(live.claimPending, false);
});

test('a claim already marked pending does not pay again', async () => {
  const payouts = [];
  setPayoutApiForTests({
    payoutReady: () => true,
    payoutClaim: async (to, amount) => {
      payouts.push({ to, amount });
      return { txHash: '0xshould-not-pay', amount };
    },
    readTokenBalance: async () => 0,
    verifySpendTransfer: async () => ({}),
  });
  const backend = createMemoryBackend(seedStore(seedPlayer({
    claimableBlust: 40,
    claimPending: true,
  })));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/blust/claim');
  assert.equal(result.status, 409);
  assert.equal(result.payload.error, 'A claim is already in progress.');
  assert.equal(payouts.length, 0);
  assert.equal(backend.snapshot().players[PLAYER_KEY].claimableBlust, 40);
  assert.equal(backend.snapshot().players[PLAYER_KEY].claimPending, true);
});
