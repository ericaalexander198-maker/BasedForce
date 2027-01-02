import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, sendApiError, setPayoutApiForTests, setClaimOpenForTests } from '../lib/player-api.js';
import {
  createMemoryBackend,
  emptyStore,
  loadStore,
  saveStore,
  setTestBackend,
} from '../lib/player-store.js';
import { BOARD_RESET, SEASON } from '../lib/season.js';
import { CHECK_IN_REWARD } from '../src/levels.js';
import { expectedKills, runReward } from '../src/rewards.js';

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

function installPayout(payouts) {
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

test('saveStore rejects a stale revision so overlapping writes cannot drop each other', async () => {
  const backend = createMemoryBackend(seedStore(seedPlayer({ claimableBlust: 10 })));
  setTestBackend(backend);

  const first = await loadStore();
  const second = await loadStore();
  first.players[PLAYER_KEY].claimableBlust = 11;
  await saveStore(first);
  second.players[PLAYER_KEY].lastCheckIn = '2027-01-01';
  await assert.rejects(() => saveStore(second), (err) => err.code === 'STORE_CONFLICT');

  const live = backend.snapshot();
  assert.equal(live.players[PLAYER_KEY].claimableBlust, 11);
  assert.equal(live.players[PLAYER_KEY].lastCheckIn, '');
  assert.equal(live.revision, 1);
});

test('an honest claim still pays the current claimable amount once', async () => {
  const payouts = [];
  installPayout(payouts);
  const backend = createMemoryBackend(seedStore(seedPlayer({ claimableBlust: 12.5 })));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/blust/claim');
  assert.equal(result.status, 200);
  assert.equal(result.payload.amount, 12.5);
  assert.equal(payouts.length, 1);
  assert.equal(payouts[0].amount, 12.5);
  assert.equal(payouts[0].to, WALLET);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, 0);
  assert.equal(live.claimPending, false);
});

test('two overlapping claims produce one payout', async () => {
  const payouts = [];
  installPayout(payouts);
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

test('overlapping finish and check-in keep both updates', async () => {
  const kills = expectedKills(1) - 1;
  const finishPay = runReward(1, kills, true);
  const backend = createMemoryBackend(seedStore(seedPlayer({
    claimableBlust: 0,
    run: { id: 'run-overlap', level: 1, at: Date.now() - 40_000 },
  })));
  setTestBackend(backend);
  backend.holdNextLoads(2);

  const [finish, checkin] = await Promise.all([
    apiCall('POST', '/api/run/finish', { runId: 'run-overlap', won: true, kills, score: 1200 }),
    apiCall('POST', '/api/claim', { id: 'checkin' }),
  ]);

  assert.equal(finish.status, 200);
  assert.equal(checkin.status, 200);
  assert.equal(finish.payload.reward, finishPay);
  assert.equal(checkin.payload.reward, CHECK_IN_REWARD);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, Number((finishPay + CHECK_IN_REWARD).toFixed(2)));
  assert.equal(live.lastCheckIn, new Date().toISOString().slice(0, 10));
  assert.equal(live.checkInStreak, 1);
  assert.equal(checkin.payload.player.checkInStreak, 1);
  assert.equal(live.highestCleared, 1);
  assert.equal(live.run.id, '');
});

test('a sequential claim of 40 leaves claimable at 0', async () => {
  const payouts = [];
  installPayout(payouts);
  const backend = createMemoryBackend(seedStore(seedPlayer({ claimableBlust: 40 })));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/blust/claim');
  assert.equal(result.status, 200);
  assert.equal(result.payload.amount, 40);
  assert.equal(payouts.length, 1);
  assert.equal(payouts[0].amount, 40);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, 0);
  assert.equal(live.blustBalance, 0);
  assert.equal(live.claimPending, false);
});

test('check-in during a held payout keeps the 25 credit after claim completion', async () => {
  const payouts = [];
  const { payoutStarted, release } = installHeldPayout(payouts);
  const backend = createMemoryBackend(seedStore(seedPlayer({ claimableBlust: 40 })));
  setTestBackend(backend);

  const claimPromise = apiCall('POST', '/api/blust/claim');
  await payoutStarted;

  const checkin = await apiCall('POST', '/api/claim', { id: 'checkin' });
  assert.equal(checkin.status, 200);
  assert.equal(checkin.payload.reward, CHECK_IN_REWARD);
  assert.equal(backend.snapshot().players[PLAYER_KEY].claimableBlust, 40 + CHECK_IN_REWARD);

  release();
  const claim = await claimPromise;
  assert.equal(claim.status, 200);
  assert.equal(claim.payload.amount, 40);
  assert.equal(payouts.length, 1);
  assert.equal(payouts[0].amount, 40);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, CHECK_IN_REWARD);
  assert.equal(live.blustBalance, CHECK_IN_REWARD);
  assert.equal(live.lastCheckIn, new Date().toISOString().slice(0, 10));
  assert.equal(live.claimPending, false);
});

test('finish credit during a held payout is not wiped', async () => {
  const payouts = [];
  const { payoutStarted, release } = installHeldPayout(payouts);
  const kills = expectedKills(1) - 1;
  const finishPay = runReward(1, kills, true);
  const backend = createMemoryBackend(seedStore(seedPlayer({
    claimableBlust: 40,
    run: { id: 'run-during-claim', level: 1, at: Date.now() - 40_000 },
  })));
  setTestBackend(backend);

  const claimPromise = apiCall('POST', '/api/blust/claim');
  await payoutStarted;

  const finish = await apiCall('POST', '/api/run/finish', {
    runId: 'run-during-claim',
    won: true,
    kills,
    score: 1200,
  });
  assert.equal(finish.status, 200);
  assert.equal(finish.payload.reward, finishPay);
  assert.equal(backend.snapshot().players[PLAYER_KEY].claimableBlust, Number((40 + finishPay).toFixed(2)));

  release();
  const claim = await claimPromise;
  assert.equal(claim.status, 200);
  assert.equal(claim.payload.amount, 40);
  assert.equal(payouts.length, 1);

  const live = backend.snapshot().players[PLAYER_KEY];
  assert.equal(live.claimableBlust, finishPay);
  assert.equal(live.blustBalance, finishPay);
  assert.equal(live.highestCleared, 1);
  assert.equal(live.run.id, '');
  assert.equal(live.claimPending, false);
});

test('claim without a deployer key returns a friendly error', async () => {
  setPayoutApiForTests({
    payoutReady: () => false,
    payoutClaim: async () => {
      throw new Error('payout should not run');
    },
    readTokenBalance: async () => 0,
    verifySpendTransfer: async () => ({}),
  });
  const backend = createMemoryBackend(seedStore(seedPlayer({ claimableBlust: 25 })));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/blust/claim');
  assert.equal(result.status, 503);
  assert.equal(result.payload.error, 'Claim is unavailable right now. Try again later.');
  assert.doesNotMatch(result.payload.error, /BASE_SEPOLIA_DEPLOYER_KEY/);
  assert.equal(backend.snapshot().players[PLAYER_KEY].claimableBlust, 25);
});
