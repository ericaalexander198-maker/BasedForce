import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'players.json');
const STORE_KEY = 'basedforce:players';

// Compare the stored revision, then write the next blob. Redis runs this as one command.
const REDIS_CAS = `
local raw = redis.call('GET', KEYS[1])
local expected = tonumber(ARGV[1])
local current = 0
if raw then
  local ok, decoded = pcall(cjson.decode, raw)
  if ok and type(decoded) == 'table' then
    current = tonumber(decoded['revision']) or 0
  end
end
if current ~= expected then
  return 0
end
redis.call('SET', KEYS[1], ARGV[2])
return 1
`;

let testBackend = null;
let fileLock = Promise.resolve();

export function emptyStore() {
  return { players: {}, sessions: {}, nonces: {}, limits: {}, codes: {}, progressResetV1: false, season: 0, boardReset: 0, revision: 0 };
}

export function normalizeStore(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    players: source.players && typeof source.players === 'object' ? source.players : {},
    sessions: source.sessions && typeof source.sessions === 'object' ? source.sessions : {},
    nonces: source.nonces && typeof source.nonces === 'object' ? source.nonces : {},
    limits: source.limits && typeof source.limits === 'object' ? source.limits : {},
    codes: source.codes && typeof source.codes === 'object' ? source.codes : {},
    progressResetV1: source.progressResetV1 === true,
    season: Number(source.season) || 0,
    boardReset: Number(source.boardReset) || 0,
    revision: Math.max(0, Math.floor(Number(source.revision) || 0)),
  };
}

export function storeConflictError() {
  const error = new Error('The player record changed. Try again.');
  error.status = 409;
  error.code = 'STORE_CONFLICT';
  return error;
}

export function isStoreConflict(err) {
  return Boolean(err && err.code === 'STORE_CONFLICT');
}

function redisConfig() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

export function storageStatus() {
  if (testBackend) {
    return { ok: true, storage: 'memory' };
  }
  if (redisConfig()) {
    return { ok: true, storage: process.env.KV_REST_API_URL ? 'vercel-kv' : 'upstash-redis' };
  }
  if (process.env.VERCEL === '1') {
    return {
      ok: false,
      storage: 'unconfigured',
      missing: [
        'KV_REST_API_URL and KV_REST_API_TOKEN',
        'or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN',
      ],
    };
  }
  return { ok: true, storage: 'data/players.json' };
}

async function redisCommand(config, command) {
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Redis storage request failed.');
  }
  return data.result;
}

async function loadRedis(config) {
  const result = await redisCommand(config, ['GET', STORE_KEY]);
  if (!result) return emptyStore();
  return normalizeStore(typeof result === 'string' ? JSON.parse(result) : result);
}

async function saveRedis(config, store) {
  const expected = Math.max(0, Math.floor(Number(store.revision) || 0));
  const next = { ...store, revision: expected + 1 };
  const wrote = await redisCommand(config, ['EVAL', REDIS_CAS, '1', STORE_KEY, String(expected), JSON.stringify(next)]);
  if (Number(wrote) !== 1) throw storeConflictError();
  store.revision = next.revision;
}

async function loadFile() {
  try {
    return normalizeStore(JSON.parse(await readFile(DATA_FILE, 'utf8')));
  } catch {
    return emptyStore();
  }
}

async function saveFile(store) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(store, null, 2));
}

function withFileLock(fn) {
  const run = fileLock.then(fn, fn);
  fileLock = run.then(() => {}, () => {});
  return run;
}

async function saveFileCas(store) {
  return withFileLock(async () => {
    const current = await loadFile();
    const expected = Math.max(0, Math.floor(Number(store.revision) || 0));
    if ((Number(current.revision) || 0) !== expected) throw storeConflictError();
    const next = { ...store, revision: expected + 1 };
    await saveFile(next);
    store.revision = next.revision;
  });
}

export function setTestBackend(backend) {
  testBackend = backend || null;
}

export function createMemoryBackend(seed) {
  let blob = JSON.stringify(normalizeStore(seed || emptyStore()));
  let holdLoads = 0;
  let releaseLoads = null;
  let loadsHeld = Promise.resolve();

  return {
    holdNextLoads(count) {
      holdLoads = Math.max(0, Math.floor(Number(count) || 0));
      if (!holdLoads) {
        loadsHeld = Promise.resolve();
        releaseLoads = null;
        return;
      }
      loadsHeld = new Promise((resolve) => {
        releaseLoads = resolve;
      });
    },
    snapshot() {
      return normalizeStore(JSON.parse(blob));
    },
    async load() {
      const copy = normalizeStore(JSON.parse(blob));
      if (holdLoads > 0) {
        holdLoads -= 1;
        if (holdLoads === 0 && releaseLoads) releaseLoads();
        await loadsHeld;
      }
      return copy;
    },
    async save(store) {
      const current = normalizeStore(JSON.parse(blob));
      const expected = Math.max(0, Math.floor(Number(store.revision) || 0));
      if ((Number(current.revision) || 0) !== expected) throw storeConflictError();
      const next = normalizeStore({ ...store, revision: expected + 1 });
      blob = JSON.stringify(next);
      store.revision = next.revision;
    },
  };
}

export async function loadStore() {
  const status = storageStatus();
  if (!status.ok) {
    const error = new Error('Shared player storage is unavailable until Upstash Redis or Vercel KV is connected.');
    error.status = 503;
    error.missing = status.missing;
    throw error;
  }
  if (testBackend) return testBackend.load();
  const redis = redisConfig();
  if (redis) return loadRedis(redis);
  return loadFile();
}

export async function saveStore(store) {
  const status = storageStatus();
  if (!status.ok) {
    const error = new Error('Shared player storage is unavailable until Upstash Redis or Vercel KV is connected.');
    error.status = 503;
    error.missing = status.missing;
    throw error;
  }
  if (testBackend) {
    await testBackend.save(store);
    return;
  }
  const redis = redisConfig();
  if (redis) {
    await saveRedis(redis, store);
    return;
  }
  await saveFileCas(store);
}

// A copy of the data as it was, kept beside the live record.
export async function backupStore(store, name) {
  const redis = redisConfig();
  if (redis) {
    await redisCommand(redis, ['SET', `${STORE_KEY}:${name}`, JSON.stringify(store), 'NX']);
    return;
  }
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(path.join(DATA_DIR, `${name}.json`), JSON.stringify(store, null, 2), { flag: 'wx' }).catch((err) => {
    if (err.code !== 'EEXIST') throw err;
  });
}
