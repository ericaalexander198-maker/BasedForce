import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApi, sendApiError, setPayoutApiForTests } from '../lib/player-api.js';
import {
  createMemoryBackend,
  emptyStore,
  setTestBackend,
} from '../lib/player-store.js';
import { BOARD_RESET, SEASON } from '../lib/season.js';
import { SKINS, FIRE_MODES, ABILITIES } from '../src/save.js';

const TOKEN = 'session-token';
const WALLET = `0x${'11'.repeat(20)}`;
const PLAYER_KEY = 'user:pilot';

function starterLoadout() {
  return {
    unlockedSkins: ['scout'],
    abilities: { rapid: 0, aegis: 0, magnet: 0, hull: 0, afterburn: 0, repair: 0, sam: 0 },
    fireModes: { triple: 0, burst: 0, cluster: 0, laser: 0, missile: 0, sonic: 0 },
    selectedSkin: 'scout',
    equippedFire: 'forward',
    wingmen: false,
    quantum: false,
    allies: false,
  };
}

function maxUnpaidLoadout() {
  return {
    unlockedSkins: SKINS.map((skin) => skin.id),
    abilities: Object.fromEntries(ABILITIES.map((ability) => [ability.id, ability.max])),
    fireModes: Object.fromEntries(FIRE_MODES.filter((mode) => mode.id !== 'forward').map((mode) => [mode.id, mode.max])),
    selectedSkin: 'comet',
    equippedFire: 'sonic',
    wingmen: true,
    quantum: true,
    allies: true,
  };
}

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
    loadout: starterLoadout(),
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

test.afterEach(() => {
  setTestBackend(null);
  setPayoutApiForTests(null);
});

test('unpaid unlocks posted to /api/progress are ignored', async () => {
  const backend = createMemoryBackend(seedStore(seedPlayer()));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/progress', { loadout: maxUnpaidLoadout() });
  assert.equal(result.status, 200, result.payload.error);

  const live = backend.snapshot().players[PLAYER_KEY].loadout;
  assert.deepEqual(live.unlockedSkins, ['scout']);
  assert.equal(live.abilities.rapid || 0, 0);
  assert.equal(live.fireModes.sonic || 0, 0);
  assert.equal(live.wingmen, false);
  assert.equal(live.quantum, false);
  assert.equal(live.allies, false);
  assert.equal(live.selectedSkin, 'scout');
  assert.equal(live.equippedFire, 'forward');
  assert.equal(result.payload.player.loadout.selectedSkin, 'scout');
  assert.equal(result.payload.player.loadout.wingmen, false);
});

test('a selection the player already owns still saves', async () => {
  const owned = {
    ...starterLoadout(),
    unlockedSkins: ['scout', 'vanguard'],
    fireModes: { triple: 1, burst: 0, cluster: 0, laser: 0, missile: 0, sonic: 0 },
    selectedSkin: 'scout',
    equippedFire: 'forward',
  };
  const backend = createMemoryBackend(seedStore(seedPlayer({ loadout: owned })));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/progress', {
    loadout: {
      ...owned,
      selectedSkin: 'vanguard',
      equippedFire: 'triple',
    },
  });
  assert.equal(result.status, 200, result.payload.error);

  const live = backend.snapshot().players[PLAYER_KEY].loadout;
  assert.equal(live.selectedSkin, 'vanguard');
  assert.equal(live.equippedFire, 'triple');
  assert.deepEqual(live.unlockedSkins, ['scout', 'vanguard']);
  assert.equal(live.fireModes.triple, 1);
  assert.equal(result.payload.player.loadout.selectedSkin, 'vanguard');
  assert.equal(result.payload.player.loadout.equippedFire, 'triple');
});

function installSpendVerify() {
  setPayoutApiForTests({
    payoutReady: () => true,
    payoutClaim: async () => {
      throw new Error('claim should not run');
    },
    readTokenBalance: async () => 0,
    verifySpendTransfer: async () => ({}),
  });
}

test('/api/blust/spend still grants paid gear after a verified transfer', async () => {
  installSpendVerify();
  const backend = createMemoryBackend(seedStore(seedPlayer()));
  setTestBackend(backend);

  const bought = {
    ...starterLoadout(),
    unlockedSkins: ['scout', 'vanguard'],
    selectedSkin: 'vanguard',
  };
  const result = await apiCall('POST', '/api/blust/spend', {
    amount: 225,
    txHash: '0xspend1',
    loadout: bought,
  });
  assert.equal(result.status, 200, result.payload.error);

  const live = backend.snapshot().players[PLAYER_KEY].loadout;
  assert.ok(live.unlockedSkins.includes('vanguard'));
  assert.equal(live.selectedSkin, 'vanguard');
});

test('verified spend of 1 does not grant max unpaid gear', async () => {
  installSpendVerify();
  const backend = createMemoryBackend(seedStore(seedPlayer()));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/blust/spend', {
    amount: 1,
    txHash: '0xspendcheap',
    loadout: maxUnpaidLoadout(),
  });
  assert.equal(result.status, 200, result.payload.error);

  const live = backend.snapshot().players[PLAYER_KEY].loadout;
  assert.deepEqual(live.unlockedSkins, ['scout']);
  assert.equal(live.abilities.rapid || 0, 0);
  assert.equal(live.fireModes.sonic || 0, 0);
  assert.equal(live.wingmen, false);
  assert.equal(live.quantum, false);
  assert.equal(live.allies, false);
  assert.equal(live.selectedSkin, 'scout');
  assert.equal(live.equippedFire, 'forward');
  assert.equal(result.payload.player.loadout.wingmen, false);
});

test('a verified spend keeps gear the player already owned', async () => {
  installSpendVerify();
  const owned = {
    ...starterLoadout(),
    unlockedSkins: ['scout', 'vanguard'],
    fireModes: { triple: 1, burst: 0, cluster: 0, laser: 0, missile: 0, sonic: 0 },
    selectedSkin: 'vanguard',
    equippedFire: 'triple',
    wingmen: true,
  };
  const backend = createMemoryBackend(seedStore(seedPlayer({ loadout: owned })));
  setTestBackend(backend);

  const result = await apiCall('POST', '/api/blust/spend', {
    amount: 1,
    txHash: '0xspendkeep',
    loadout: maxUnpaidLoadout(),
  });
  assert.equal(result.status, 200, result.payload.error);

  const live = backend.snapshot().players[PLAYER_KEY].loadout;
  assert.deepEqual(live.unlockedSkins, ['scout', 'vanguard']);
  assert.equal(live.fireModes.triple, 1);
  assert.equal(live.fireModes.sonic || 0, 0);
  assert.equal(live.wingmen, true);
  assert.equal(live.quantum, false);
  assert.equal(live.allies, false);
  assert.equal(live.selectedSkin, 'vanguard');
  assert.equal(live.equippedFire, 'triple');
});

test('a real fire-mode purchase still grants that tier', async () => {
  installSpendVerify();
  const backend = createMemoryBackend(seedStore(seedPlayer()));
  setTestBackend(backend);

  const bought = {
    ...starterLoadout(),
    fireModes: { triple: 1, burst: 0, cluster: 0, laser: 0, missile: 0, sonic: 0 },
    equippedFire: 'triple',
  };
  const result = await apiCall('POST', '/api/blust/spend', {
    amount: 175,
    txHash: '0xspendfire',
    loadout: bought,
  });
  assert.equal(result.status, 200, result.payload.error);

  const live = backend.snapshot().players[PLAYER_KEY].loadout;
  assert.equal(live.fireModes.triple, 1);
  assert.equal(live.equippedFire, 'triple');
  assert.deepEqual(live.unlockedSkins, ['scout']);
  assert.equal(live.wingmen, false);
});
