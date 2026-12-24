import { randomBytes } from 'node:crypto';
import { isAdminUsername, plannedWeeklyShare, weeklyPlanNote } from '../src/weekly.js';
import { cleanCountry } from '../src/countries.js';
import { cleanWalletAddress, cleanXHandle } from '../src/profile.js';
import { backupStore, loadStore, saveStore, storageStatus } from './player-store.js';
import { SEASON, applySeason } from './season.js';
import { claim, finishRun, startRun } from './economy.js';
import { adminPasswordSet, allow, clientIp, passwordMatches } from './security.js';

const SESSION_MS = 90 * 24 * 60 * 60 * 1000;
const UNLOCK_MS = 30 * 60 * 1000;
const STORAGE_MESSAGE = 'Shared player storage is unavailable until Upstash Redis or Vercel KV is connected.';
const LEADERBOARD_MESSAGE = 'Leaderboard is unavailable until Upstash Redis or Vercel KV is connected.';
const ADMIN_DENIED = 'Admin access denied.';

function send(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(json);
}

function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string' && req.body) {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch (err) {
      return Promise.reject(err);
    }
  }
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

function publicPlayer(player) {
  return {
    username: player.username || '',
    country: cleanCountry(player.country),
    points: Number(player.points) || 0,
  };
}

function sessionPlayer(player) {
  return {
    username: player.username || '',
    country: cleanCountry(player.country),
    xHandle: cleanXHandle(player.xHandle),
    wallet: cleanWalletAddress(player.wallet),
    walletChainId: player.walletChainId == null
      ? null
      : Number.isInteger(Number(player.walletChainId)) ? Number(player.walletChainId) : null,
    points: Number(player.points) || 0,
    blustBalance: Number(player.blustBalance) || 0,
    highestCleared: Number(player.highestCleared) || 0,
    airdropEarned: Number(player.airdropEarned) || 0,
    season: SEASON,
    week: player.week || null,
    lastCheckIn: player.lastCheckIn || '',
    lastLogin: player.lastLogin || null,
  };
}

function adminPlayer(player) {
  return {
    username: player.username || '',
    points: Number(player.points) || 0,
    blustBalance: Number(player.blustBalance) || 0,
    highestCleared: Number(player.highestCleared) || 0,
    lastLogin: player.lastLogin || null,
    flags: Number(player.flags) || 0,
    lastFlag: player.lastFlag || '',
  };
}

function rankedPlayers(store) {
  return Object.values(store.players)
    .filter((player) => player.username)
    .sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0) || String(a.username).localeCompare(String(b.username)));
}

function bearerToken(req) {
  const header = String(req.headers.authorization || '');
  return header.startsWith('Bearer ') ? header.slice(7) : '';
}

function sessionRecord(store, req) {
  const token = bearerToken(req);
  const session = token ? store.sessions[token] : null;
  if (!session || session.expires < Date.now()) return null;
  return session;
}

function playerForSession(store, session) {
  if (!session) return null;
  const key = session.playerKey || session.wallet || '';
  return key && store.players[key] ? store.players[key] : null;
}

function cleanUsername(value) {
  const username = String(value || '').trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return '';
  return username;
}

function playerKey(username) {
  return `user:${username.toLowerCase()}`;
}

function findByUsername(store, username) {
  const key = playerKey(username);
  if (store.players[key]) return { key, player: store.players[key] };
  const match = Object.entries(store.players).find(([, player]) => (
    player.username && player.username.toLowerCase() === username.toLowerCase()
  ));
  return match ? { key: match[0], player: match[1] } : null;
}

function newPlayer(username, country) {
  return {
    username,
    country,
    xHandle: '',
    wallet: '',
    walletChainId: null,
    points: 0,
    blustBalance: 250,
    highestCleared: 0,
    lastLogin: new Date().toISOString(),
  };
}

function issueSession(store, key) {
  const token = randomBytes(24).toString('hex');
  store.sessions[token] = { playerKey: key, expires: Date.now() + SESSION_MS };
  return token;
}

export async function handleApi(req, res, url) {
  const status = storageStatus();

  if (req.method === 'GET' && url.pathname === '/api/health') {
    if (!status.ok) {
      send(res, 503, {
        ok: false,
        storage: status.storage,
        error: STORAGE_MESSAGE,
        missing: status.missing,
      });
      return;
    }
    send(res, 200, { ok: true, storage: status.storage });
    return;
  }

  if (url.pathname === '/api/test/admin-session') {
    send(res, 403, { error: ADMIN_DENIED });
    return;
  }

  if (url.pathname === '/api/login/nonce' || url.pathname === '/api/login/verify') {
    send(res, 410, { error: 'Wallet login is no longer used. Choose a username to play.' });
    return;
  }

  if (!status.ok) {
    const error = url.pathname === '/api/leaderboard' ? LEADERBOARD_MESSAGE : STORAGE_MESSAGE;
    send(res, 503, { error, missing: status.missing });
    return;
  }

  const store = await loadStore();
  if (!store.progressResetV1) {
    Object.values(store.players).forEach((player) => {
      player.highestCleared = 0;
    });
    store.progressResetV1 = true;
    await saveStore(store);
  }

  // Preview builds can share the live database, so only production (or a local server) resets.
  if (store.season < SEASON && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production')) {
    await backupStore(store, `before-season-${SEASON}`);
    applySeason(store);
    await saveStore(store);
  }

  const session = sessionRecord(store, req);
  const current = playerForSession(store, session);
  // The admin name alone grants nothing: the session must have been opened with the password.
  const isAdmin = Boolean(session?.admin && current && isAdminUsername(current.username));

  if (req.method === 'GET' && url.pathname === '/api/me') {
    if (!current || (isAdminUsername(current.username) && !isAdmin)) {
      send(res, 401, { error: 'Choose a username before playing.' });
      return;
    }
    // Players who keep coming back stay signed in. Written at most once a week; admin sessions stay short.
    if (!session.admin && session.expires - Date.now() < SESSION_MS - 7 * 24 * 60 * 60 * 1000) {
      session.expires = Date.now() + SESSION_MS;
      await saveStore(store);
    }
    send(res, 200, { player: sessionPlayer(current), admin: isAdmin, needsUsername: !current.username });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/username') {
    const body = await readBody(req);
    const username = cleanUsername(body.username);
    const country = cleanCountry(body.country);
    if (!username) {
      send(res, 400, { error: 'Username must be 3 to 16 letters, numbers, or underscores.' });
      return;
    }
    if (!country) {
      send(res, 400, { error: 'Select a country to continue.' });
      return;
    }
    if (isAdminUsername(username)) {
      if (!adminPasswordSet()) {
        send(res, 503, { error: 'Admin login is off. Set ADMIN_PASSWORD in the server settings.', adminLocked: true });
        return;
      }
      if (!body.password) {
        send(res, 401, { error: 'Enter the admin password.', needPassword: true });
        return;
      }
      const ok = allow(store, `admin:${clientIp(req)}`, 5, 15 * 60 * 1000);
      if (!ok || !passwordMatches(body.password)) {
        await saveStore(store);
        send(res, ok ? 401 : 429, { error: ok ? 'Wrong password.' : 'Too many attempts. Try again in 15 minutes.', needPassword: true });
        return;
      }
      delete store.limits[`admin:${clientIp(req)}`];
      let found = findByUsername(store, username);
      if (!found) {
        found = { key: playerKey(username), player: newPlayer(username, country) };
        store.players[found.key] = found.player;
      }
      found.player.country = country;
      found.player.lastLogin = new Date().toISOString();
      const token = issueSession(store, found.key);
      store.sessions[token].admin = true;
      store.sessions[token].expires = Date.now() + 12 * 60 * 60 * 1000;
      await saveStore(store);
      send(res, 200, { token, player: sessionPlayer(found.player), admin: true });
      return;
    }

    const existing = findByUsername(store, username);
    if (existing && (!current || existing.player !== current)) {
      // A player who lost their login can get the name back after the admin unlocks it.
      if (existing.player.reclaimUntil > Date.now()) {
        delete existing.player.reclaimUntil;
        Object.entries(store.sessions).forEach(([id, entry]) => {
          if (entry.playerKey === existing.key) delete store.sessions[id];
        });
        existing.player.lastLogin = new Date().toISOString();
        const token = issueSession(store, existing.key);
        await saveStore(store);
        send(res, 200, { token, player: sessionPlayer(existing.player), admin: false });
        return;
      }
      send(res, 409, { error: 'That username is taken. If it is yours, ask the admin to unlock it.' });
      return;
    }

    let key;
    let player;
    if (current && session) {
      key = session.playerKey || session.wallet;
      player = current;
      if (player.username && player.username.toLowerCase() !== username.toLowerCase()) {
        const nextKey = playerKey(username);
        if (nextKey !== key && store.players[nextKey]) {
          send(res, 409, { error: 'That username is already taken.' });
          return;
        }
        delete store.players[key];
        key = nextKey;
        store.players[key] = player;
        session.playerKey = key;
        delete session.wallet;
      }
      player.username = username;
      player.country = country;
      player.lastLogin = new Date().toISOString();
      await saveStore(store);
      send(res, 200, { token: bearerToken(req), player: sessionPlayer(player), admin: false });
      return;
    }

    if (!allow(store, `signup:${clientIp(req)}`, 5, 24 * 60 * 60 * 1000)) {
      await saveStore(store);
      send(res, 429, { error: 'Too many new accounts from this network today.' });
      return;
    }
    key = playerKey(username);
    player = newPlayer(username, country);
    store.players[key] = player;
    const token = issueSession(store, key);
    await saveStore(store);
    send(res, 200, { token, player: sessionPlayer(player), admin: false });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/progress') {
    if (!current) {
      send(res, 401, { error: 'Choose a username before saving progress.' });
      return;
    }
    if (!current.username) {
      send(res, 403, { error: 'Set a username before saving progress.' });
      return;
    }
    // The browser may only report spending. Balance, points and levels go up through runs and claims.
    const body = await readBody(req);
    const spend = Number(body.spend);
    if (Number.isFinite(spend) && spend > 0) {
      current.blustBalance = Number(Math.max(0, (Number(current.blustBalance) || 0) - spend).toFixed(2));
      await saveStore(store);
    }
    send(res, 200, { player: sessionPlayer(current) });
    return;
  }

  if (req.method === 'POST' && ['/api/run/start', '/api/run/finish', '/api/claim'].includes(url.pathname)) {
    if (!current || !current.username) {
      send(res, 401, { error: 'Choose a username before playing.' });
      return;
    }
    const body = await readBody(req);
    const result = url.pathname === '/api/run/start' ? startRun(current, body.level, isAdmin)
      : url.pathname === '/api/run/finish' ? finishRun(current, body)
        : claim(current, String(body.id || ''));
    if (result.error) {
      send(res, result.status, { error: result.error });
      return;
    }
    await saveStore(store);
    send(res, 200, { ...result, player: sessionPlayer(current) });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/profile') {
    if (!current || !current.username) {
      send(res, 401, { error: 'Choose a username before updating your profile.' });
      return;
    }
    const body = await readBody(req);
    const xHandle = cleanXHandle(body.xHandle);
    const wallet = cleanWalletAddress(body.wallet);
    const walletChainId = body.walletChainId == null ? null : Number(body.walletChainId);
    if (body.xHandle && !xHandle) {
      send(res, 400, { error: 'X handle must be 1 to 15 letters, numbers, or underscores.' });
      return;
    }
    if (body.wallet && !wallet) {
      send(res, 400, { error: 'Enter a valid wallet address.' });
      return;
    }
    if (wallet && (!Number.isInteger(walletChainId) || walletChainId < 1)) {
      send(res, 400, { error: 'Connect a wallet to a supported network.' });
      return;
    }
    if (wallet && Object.values(store.players).some((other) => other !== current && cleanWalletAddress(other.wallet) === wallet)) {
      send(res, 409, { error: 'That wallet is already linked to another player.' });
      return;
    }
    current.xHandle = xHandle;
    current.wallet = wallet;
    current.walletChainId = wallet ? walletChainId : null;
    await saveStore(store);
    send(res, 200, { player: sessionPlayer(current) });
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
    if (!isAdmin) {
      send(res, 403, { error: ADMIN_DENIED });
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
      const targetName = cleanUsername(decodeURIComponent(url.pathname.slice('/api/admin/players/'.length)));
      const found = targetName ? findByUsername(store, targetName) : null;
      if (!found) {
        send(res, 404, { error: 'Player not found.' });
        return;
      }
      const body = await readBody(req);
      const player = found.player;
      let recordKey = found.key;
      if (body.username != null) {
        const username = cleanUsername(body.username);
        if (!username) {
          send(res, 400, { error: 'Username must be 3 to 16 letters, numbers, or underscores.' });
          return;
        }
        if (isAdminUsername(username) && !isAdminUsername(player.username)) {
          send(res, 403, { error: ADMIN_DENIED });
          return;
        }
        const taken = findByUsername(store, username);
        if (taken && taken.player !== player) {
          send(res, 409, { error: 'That username is already taken.' });
          return;
        }
        const nextKey = playerKey(username);
        if (nextKey !== recordKey) {
          delete store.players[recordKey];
          store.players[nextKey] = player;
          Object.values(store.sessions).forEach((entry) => {
            if (entry.playerKey === recordKey) entry.playerKey = nextKey;
          });
          recordKey = nextKey;
        }
        player.username = username;
      }
      if (body.country != null) {
        const country = cleanCountry(body.country);
        if (!country) {
          send(res, 400, { error: 'Select a valid country.' });
          return;
        }
        player.country = country;
      }
      if (body.points != null) player.points = Math.max(0, Math.floor(Number(body.points) || 0));
      if (body.blustBalance != null) player.blustBalance = Number(Number(body.blustBalance).toFixed(2));
      if (body.giveBlust != null) {
        const gift = Number(body.giveBlust) || 0;
        player.blustBalance = Number(Math.max(0, (Number(player.blustBalance) || 0) + gift).toFixed(2));
      }
      if (body.highestCleared != null) player.highestCleared = Math.max(0, Math.min(100, Math.floor(Number(body.highestCleared) || 0)));
      if (body.unlockLogin === true && !isAdminUsername(player.username)) player.reclaimUntil = Date.now() + UNLOCK_MS;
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

export function sendApiError(res, err) {
  send(res, err && err.status ? err.status : 500, {
    error: err && err.message ? err.message : 'Server error.',
    missing: err && err.missing ? err.missing : undefined,
  });
}
