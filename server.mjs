import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { getAddress, verifyMessage } from 'ethers';
import { ADMIN_WALLET, plannedWeeklyShare, weeklyPlanNote } from './src/weekly.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'players.json');
const PORT = Number(process.env.PORT || 8787);
const LOCAL_TEST = process.env.BASEDFORCE_LOCAL_TEST === '1';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const NONCE_MS = 5 * 60 * 1000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function emptyStore() {
  return { players: {}, sessions: {}, nonces: {}, progressResetV1: false };
}

async function loadStore() {
  try {
    const raw = JSON.parse(await readFile(DATA_FILE, 'utf8'));
    return {
      players: raw.players && typeof raw.players === 'object' ? raw.players : {},
      sessions: raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {},
      nonces: raw.nonces && typeof raw.nonces === 'object' ? raw.nonces : {},
      progressResetV1: raw.progressResetV1 === true,
    };
  } catch {
    return emptyStore();
  }
}

async function saveStore(store) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(store, null, 2));
}

function send(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(json);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function normalizeWallet(value) {
  try {
    return getAddress(String(value || '')).toLowerCase();
  } catch {
    return '';
  }
}

function loginMessage(wallet, nonce) {
  return [
    'BasedForce login',
    '',
    'Sign this message to log in.',
    `Wallet: ${getAddress(wallet)}`,
    'Network: Base (chain 8453)',
    `Nonce: ${nonce}`,
    '',
    'This is not a transaction.',
    'This does not approve tokens.',
    'This does not send funds.',
    'This does not ask for a recovery phrase.',
  ].join('\n');
}

function publicPlayer(player) {
  return {
    username: player.username || '',
    points: Number(player.points) || 0,
  };
}

function adminPlayer(player) {
  return {
    username: player.username || '',
    wallet: player.wallet,
    points: Number(player.points) || 0,
    blustBalance: Number(player.blustBalance) || 0,
    highestCleared: Number(player.highestCleared) || 0,
    lastLogin: player.lastLogin || null,
  };
}

function rankedPlayers(store) {
  return Object.values(store.players)
    .filter((player) => player.username)
    .sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0) || String(a.username).localeCompare(String(b.username)));
}

function sessionWallet(store, req) {
  const header = String(req.headers.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = token ? store.sessions[token] : null;
  if (!session || session.expires < Date.now()) return '';
  return session.wallet;
}

function isAdmin(wallet) {
  return wallet === ADMIN_WALLET;
}

function loopback(req) {
  const ip = req.socket.remoteAddress || '';
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function cleanUsername(value) {
  const username = String(value || '').trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return '';
  return username;
}

function ensurePlayer(store, wallet) {
  if (!store.players[wallet]) {
    store.players[wallet] = {
      wallet,
      username: '',
      points: 0,
      blustBalance: 50,
      highestCleared: 0,
      lastLogin: null,
    };
  }
  return store.players[wallet];
}

async function handleApi(req, res, url) {
  const store = await loadStore();
  if (!store.progressResetV1) {
    Object.values(store.players).forEach((player) => {
      player.highestCleared = 0;
    });
    store.progressResetV1 = true;
    await saveStore(store);
  }
  const now = Date.now();

  if (req.method === 'GET' && url.pathname === '/api/health') {
    send(res, 200, { ok: true, storage: 'data/players.json' });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/login/nonce') {
    const body = await readBody(req);
    const wallet = normalizeWallet(body.address);
    const chainId = Number(body.chainId);
    if (!wallet) {
      send(res, 400, { error: 'A Base wallet address is required.' });
      return;
    }
    if (chainId !== 8453) {
      send(res, 400, { error: 'Login requires Base (chain 8453).' });
      return;
    }
    const nonce = randomBytes(16).toString('hex');
    const message = loginMessage(wallet, nonce);
    store.nonces[wallet] = { nonce, message, expires: now + NONCE_MS };
    await saveStore(store);
    send(res, 200, { message, nonce });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/login/verify') {
    const body = await readBody(req);
    const wallet = normalizeWallet(body.address);
    const pending = wallet ? store.nonces[wallet] : null;
    if (!wallet || !pending || pending.expires < now) {
      send(res, 400, { error: 'Login message expired. Connect again.' });
      return;
    }
    let recovered = '';
    try {
      recovered = normalizeWallet(verifyMessage(pending.message, String(body.signature || '')));
    } catch {
      recovered = '';
    }
    if (recovered !== wallet) {
      send(res, 401, { error: 'Signature does not match this wallet.' });
      return;
    }
    delete store.nonces[wallet];
    const player = ensurePlayer(store, wallet);
    player.lastLogin = new Date(now).toISOString();
    const token = randomBytes(24).toString('hex');
    store.sessions[token] = { wallet, expires: now + SESSION_MS };
    await saveStore(store);
    send(res, 200, {
      token,
      player: adminPlayer(player),
      admin: isAdmin(wallet),
      needsUsername: !player.username,
    });
    return;
  }

  if (LOCAL_TEST && loopback(req) && req.method === 'POST' && url.pathname === '/api/test/admin-session') {
    const player = ensurePlayer(store, ADMIN_WALLET);
    player.lastLogin = new Date(now).toISOString();
    if (!player.username) player.username = 'AdminLocal';
    const token = randomBytes(24).toString('hex');
    store.sessions[token] = { wallet: ADMIN_WALLET, expires: now + SESSION_MS, localTest: true };
    await saveStore(store);
    send(res, 200, { token, player: adminPlayer(player), admin: true, localTest: true });
    return;
  }

  const wallet = sessionWallet(store, req);

  if (req.method === 'GET' && url.pathname === '/api/me') {
    if (!wallet) {
      send(res, 401, { error: 'Sign in required.' });
      return;
    }
    const player = ensurePlayer(store, wallet);
    send(res, 200, { player: adminPlayer(player), admin: isAdmin(wallet), needsUsername: !player.username });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/username') {
    if (!wallet) {
      send(res, 401, { error: 'Sign in required.' });
      return;
    }
    const body = await readBody(req);
    const username = cleanUsername(body.username);
    if (!username) {
      send(res, 400, { error: 'Username must be 3 to 16 letters, numbers, or underscores.' });
      return;
    }
    const taken = Object.values(store.players).some((player) => player.wallet !== wallet && player.username && player.username.toLowerCase() === username.toLowerCase());
    if (taken) {
      send(res, 409, { error: 'That username is already taken.' });
      return;
    }
    const player = ensurePlayer(store, wallet);
    player.username = username;
    await saveStore(store);
    send(res, 200, { player: adminPlayer(player), admin: isAdmin(wallet) });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/progress') {
    if (!wallet) {
      send(res, 401, { error: 'Sign in required.' });
      return;
    }
    const player = ensurePlayer(store, wallet);
    if (!player.username) {
      send(res, 403, { error: 'Set a username before saving progress.' });
      return;
    }
    const body = await readBody(req);
    const addPoints = Math.max(0, Math.floor(Number(body.addPoints) || 0));
    player.points = (Number(player.points) || 0) + addPoints;
    if (Number.isFinite(Number(body.blustBalance))) player.blustBalance = Number(Number(body.blustBalance).toFixed(2));
    if (Number.isFinite(Number(body.highestCleared))) {
      player.highestCleared = Math.max(Number(player.highestCleared) || 0, Math.max(0, Math.floor(Number(body.highestCleared))));
    }
    await saveStore(store);
    send(res, 200, { player: adminPlayer(player) });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
    const rows = rankedPlayers(store).slice(0, 500).map((player, index) => ({
      rank: index + 1,
      ...publicPlayer(player),
    }));
    send(res, 200, { rows, plan: weeklyPlanNote() });
    return;
  }

  if (url.pathname.startsWith('/api/admin/')) {
    if (!wallet) {
      send(res, 401, { error: 'Sign in required.' });
      return;
    }
    if (!isAdmin(wallet)) {
      send(res, 403, { error: 'Admin access denied.' });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/admin/players') {
      const rows = rankedPlayers(store).map((player, index) => ({
        rank: index + 1,
        ...adminPlayer(player),
        plannedWeekly: plannedWeeklyShare(index + 1),
      }));
      const unnamed = Object.values(store.players).filter((player) => !player.username).map(adminPlayer);
      send(res, 200, { rows, unnamed, plan: weeklyPlanNote() });
      return;
    }
    if (req.method === 'PATCH' && url.pathname.startsWith('/api/admin/players/')) {
      const target = normalizeWallet(decodeURIComponent(url.pathname.slice('/api/admin/players/'.length)));
      if (!target || !store.players[target]) {
        send(res, 404, { error: 'Player not found.' });
        return;
      }
      const body = await readBody(req);
      const player = store.players[target];
      let recordWallet = target;
      if (body.wallet != null) {
        const nextWallet = normalizeWallet(body.wallet);
        if (!nextWallet) {
          send(res, 400, { error: 'A valid wallet address is required.' });
          return;
        }
        if (nextWallet !== target && store.players[nextWallet]) {
          send(res, 409, { error: 'That wallet already has a player record.' });
          return;
        }
        if (nextWallet !== target) {
          player.wallet = nextWallet;
          store.players[nextWallet] = player;
          delete store.players[target];
          Object.values(store.sessions).forEach((session) => {
            if (session.wallet === target) session.wallet = nextWallet;
          });
          recordWallet = nextWallet;
        }
      }
      if (body.username != null) {
        const username = cleanUsername(body.username);
        if (!username) {
          send(res, 400, { error: 'Username must be 3 to 16 letters, numbers, or underscores.' });
          return;
        }
        const taken = Object.values(store.players).some((other) => other.wallet !== recordWallet && other.username && other.username.toLowerCase() === username.toLowerCase());
        if (taken) {
          send(res, 409, { error: 'That username is already taken.' });
          return;
        }
        player.username = username;
      }
      if (body.points != null) player.points = Math.max(0, Math.floor(Number(body.points) || 0));
      if (body.blustBalance != null) player.blustBalance = Number(Number(body.blustBalance).toFixed(2));
      if (body.highestCleared != null) player.highestCleared = Math.max(0, Math.min(100, Math.floor(Number(body.highestCleared) || 0)));
      if (body.lastLogin != null) player.lastLogin = String(body.lastLogin);
      await saveStore(store);
      send(res, 200, { player: adminPlayer(player) });
      return;
    }
    send(res, 404, { error: 'Not found.' });
    return;
  }

  send(res, 404, { error: 'Not found.' });
}

async function serveStatic(req, res, url) {
  const dist = path.join(ROOT, 'dist');
  let filePath = path.join(dist, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!filePath.startsWith(dist)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!existsSync(filePath)) filePath = path.join(dist, 'index.html');
  try {
    const data = await readFile(filePath);
    res.writeHead(200, { 'content-type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    if (process.env.BASEDFORCE_SERVE_DIST === '1') {
      await serveStatic(req, res, url);
      return;
    }
    send(res, 404, { error: 'API only. Use the Vite dev server for the game.' });
  } catch (err) {
    send(res, 500, { error: err && err.message ? err.message : 'Server error.' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`BasedForce API on http://127.0.0.1:${PORT}`);
});
