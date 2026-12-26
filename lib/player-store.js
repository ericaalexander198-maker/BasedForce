import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'players.json');
const STORE_KEY = 'basedforce:players';

export function emptyStore() {
  return { players: {}, sessions: {}, nonces: {}, limits: {}, codes: {}, progressResetV1: false, season: 0 };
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
  };
}

function redisConfig() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

export function storageStatus() {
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
  await redisCommand(config, ['SET', STORE_KEY, JSON.stringify(store)]);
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

export async function loadStore() {
  const status = storageStatus();
  if (!status.ok) {
    const error = new Error('Shared player storage is unavailable until Upstash Redis or Vercel KV is connected.');
    error.status = 503;
    error.missing = status.missing;
    throw error;
  }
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
  const redis = redisConfig();
  if (redis) {
    await saveRedis(redis, store);
    return;
  }
  await saveFile(store);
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
