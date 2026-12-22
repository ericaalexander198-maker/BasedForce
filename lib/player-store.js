import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'players.json');
const STORE_KEY = 'basedforce:players';
const BLOB_PATH = 'basedforce-players.json';

export function emptyStore() {
  return { players: {}, sessions: {}, nonces: {}, progressResetV1: false };
}

export function normalizeStore(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    players: source.players && typeof source.players === 'object' ? source.players : {},
    sessions: source.sessions && typeof source.sessions === 'object' ? source.sessions : {},
    nonces: source.nonces && typeof source.nonces === 'object' ? source.nonces : {},
    progressResetV1: source.progressResetV1 === true,
  };
}

function redisConfig() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

function blobToken() {
  return (process.env.BLOB_READ_WRITE_TOKEN || '').trim();
}

export function storageStatus() {
  if (redisConfig()) {
    return { ok: true, storage: process.env.KV_REST_API_URL ? 'vercel-kv' : 'upstash-redis' };
  }
  if (blobToken()) return { ok: true, storage: 'vercel-blob' };
  if (process.env.VERCEL === '1') {
    return {
      ok: false,
      storage: 'unconfigured',
      missing: [
        'KV_REST_API_URL and KV_REST_API_TOKEN',
        'or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN',
        'or BLOB_READ_WRITE_TOKEN',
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

async function loadBlob(token) {
  const { get } = await import('@vercel/blob');
  try {
    const result = await get(BLOB_PATH, { access: 'private', token, useCache: false });
    if (!result || result.statusCode === 404 || !result.stream) return emptyStore();
    const text = await new Response(result.stream).text();
    return normalizeStore(JSON.parse(text));
  } catch (err) {
    if (err && (err.name === 'BlobNotFoundError' || /not found/i.test(err.message || ''))) return emptyStore();
    throw err;
  }
}

async function saveBlob(token, store) {
  const { put } = await import('@vercel/blob');
  await put(BLOB_PATH, JSON.stringify(store), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    token,
    contentType: 'application/json',
  });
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
    const error = new Error('Shared player storage is unavailable until Vercel KV, Upstash Redis, or Vercel Blob is connected.');
    error.status = 503;
    error.missing = status.missing;
    throw error;
  }
  const redis = redisConfig();
  if (redis) return loadRedis(redis);
  const token = blobToken();
  if (token) return loadBlob(token);
  return loadFile();
}

export async function saveStore(store) {
  const status = storageStatus();
  if (!status.ok) {
    const error = new Error('Shared player storage is unavailable until Vercel KV, Upstash Redis, or Vercel Blob is connected.');
    error.status = 503;
    error.missing = status.missing;
    throw error;
  }
  const redis = redisConfig();
  if (redis) {
    await saveRedis(redis, store);
    return;
  }
  const token = blobToken();
  if (token) {
    await saveBlob(token, store);
    return;
  }
  await saveFile(store);
}
