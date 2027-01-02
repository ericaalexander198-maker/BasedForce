import { randomBytes } from 'node:crypto';
import { isAdminUsername, plannedWeeklyShare, weeklyPlanNote } from '../src/weekly.js';
import { cleanCountry } from '../src/countries.js';
import { cleanXHandle } from '../src/profile.js';
import { isAddress } from '../src/chain.js';
import { clearedLevels } from '../src/campaign.js';
import { ABILITIES, ALLY_COST, FIRE_MODES, QUANTUM_COST, SKINS, WINGMEN_COST } from '../src/save.js';
import { backupStore, isStoreConflict, loadStore, saveStore, storageStatus, storeConflictError } from './player-store.js';
import { BOARD_RESET, SEASON, applyBoardReset, applySeason } from './season.js';
import { CLAIM_OPEN } from '../src/campaign.js';
import { claim, displayedCheckInStreak, finishRun, startRun, grantTestBlust } from './economy.js';
import { payoutClaim, payoutReady, readTokenBalance, verifySpendTransfer } from './blust-payout.js';
import { adminPasswordSet, allow, clientIp, passwordMatches } from './security.js';
import { PASSWORD_RULE, checkPassword, cleanGmail, createCode, hashPassword, mailReady, sendMail, useCode, validPassword } from './auth.js';

const SESSION_MS = 90 * 24 * 60 * 60 * 1000;
const STORAGE_MESSAGE = 'Shared player storage is unavailable until Upstash Redis or Vercel KV is connected.';
const LEADERBOARD_MESSAGE = 'Leaderboard is unavailable until Upstash Redis or Vercel KV is connected.';
const ADMIN_DENIED = 'Admin access denied.';
export const FINISH_RATE_MAX = 20;
export const FINISH_RATE_WINDOW_MS = 15 * 60 * 1000;
const STORE_RETRY_LIMIT = 8;

let payoutApi = { payoutClaim, payoutReady, readTokenBalance, verifySpendTransfer };

export function setPayoutApiForTests(api) {
  payoutApi = api || { payoutClaim, payoutReady, readTokenBalance, verifySpendTransfer };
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

let claimOpen = CLAIM_OPEN;
// Lets the tests keep checking the payout code while claiming is switched off.
export function setClaimOpenForTests(open = CLAIM_OPEN) {
  claimOpen = open;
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
    points: Number(player.points) || 0,
    blustBalance: Number(player.claimableBlust) || 0,
    claimableBlust: Number(player.claimableBlust) || 0,
    highestCleared: Number(player.highestCleared) || 0,
    cleared: clearedLevels(player),
    airdropEarned: Number(player.airdropEarned) || 0,
    season: SEASON,
    week: player.week || null,
    lastCheckIn: player.lastCheckIn || '',
    checkInStreak: displayedCheckInStreak(player),
    lastLogin: player.lastLogin || null,
    loadout: player.loadout || null,
    walletAddress: cleanWalletAddress(player.walletAddress),
  };
}

function adminPlayer(player) {
  return {
    email: player.email || '',
    emailVerified: player.emailVerified === true,
    username: player.username || '',
    points: Number(player.points) || 0,
    blustBalance: Number(player.claimableBlust) || 0,
    claimableBlust: Number(player.claimableBlust) || 0,
    highestCleared: Number(player.highestCleared) || 0,
    lastLogin: player.lastLogin || null,
    flags: Number(player.flags) || 0,
    lastFlag: player.lastFlag || '',
    walletAddress: cleanWalletAddress(player.walletAddress),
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
  const key = session.playerKey || '';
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

function cleanWalletAddress(value) {
  const address = String(value || '').trim();
  return isAddress(address) ? address : '';
}

function bodyHasWalletSecret(body) {
  if (!body || typeof body !== 'object') return false;
  return Object.keys(body).some((key) => /private|mnemonic|seed|secret|phrase/i.test(key));
}

function findByWallet(store, address) {
  const needle = address.toLowerCase();
  return Object.values(store.players).find((player) => String(player.walletAddress || '').toLowerCase() === needle) || null;
}

function findByUsername(store, username) {
  const key = playerKey(username);
  if (store.players[key]) return { key, player: store.players[key] };
  const match = Object.entries(store.players).find(([, player]) => (
    player.username && player.username.toLowerCase() === username.toLowerCase()
  ));
  return match ? { key: match[0], player: match[1] } : null;
}

// What the player owns, kept so it follows the account to another device.
function cleanLoadout(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = (value) => (typeof value === 'string' && /^[a-z]{1,16}$/.test(value) ? value : '');
  const levels = (value) => Object.fromEntries(Object.entries(value && typeof value === 'object' ? value : {})
    .slice(0, 20).filter(([key]) => id(key)).map(([key, n]) => [key, Math.max(0, Math.min(10, Math.floor(Number(n) || 0)))]));
  return {
    unlockedSkins: (Array.isArray(raw.unlockedSkins) ? raw.unlockedSkins : []).slice(0, 20).map(id).filter(Boolean),
    abilities: levels(raw.abilities),
    fireModes: levels(raw.fireModes),
    selectedSkin: id(raw.selectedSkin),
    equippedFire: id(raw.equippedFire),
    wingmen: raw.wingmen === true,
    quantum: raw.quantum === true,
    allies: raw.allies === true,
  };
}

function starterLoadout() {
  return {
    unlockedSkins: ['scout'],
    abilities: {},
    fireModes: {},
    selectedSkin: 'scout',
    equippedFire: 'forward',
    wingmen: false,
    quantum: false,
    allies: false,
  };
}

// Paid gear lives on the server after /api/blust/spend. Missing records start as the free scout kit.
function ownedLoadout(player) {
  const owned = cleanLoadout(player && player.loadout) || starterLoadout();
  if (!owned.unlockedSkins.includes('scout')) owned.unlockedSkins = ['scout', ...owned.unlockedSkins];
  if (!owned.selectedSkin || !owned.unlockedSkins.includes(owned.selectedSkin)) owned.selectedSkin = 'scout';
  if (owned.equippedFire !== 'forward' && !(Number(owned.fireModes[owned.equippedFire]) > 0)) {
    owned.equippedFire = 'forward';
  }
  return owned;
}

// /api/progress may change the current selection. It cannot grant unpaid unlocks.
function selectionFromProgress(owned, posted) {
  const next = {
    unlockedSkins: [...owned.unlockedSkins],
    abilities: { ...owned.abilities },
    fireModes: { ...owned.fireModes },
    selectedSkin: owned.selectedSkin,
    equippedFire: owned.equippedFire,
    wingmen: owned.wingmen === true,
    quantum: owned.quantum === true,
    allies: owned.allies === true,
  };
  if (posted.selectedSkin && next.unlockedSkins.includes(posted.selectedSkin)) {
    next.selectedSkin = posted.selectedSkin;
  }
  const fire = posted.equippedFire;
  if (fire === 'forward' || (fire && Number(next.fireModes[fire]) > 0)) {
    next.equippedFire = fire;
  }
  return next;
}

function sameAmount(paid, cost) {
  return Math.abs(Number(paid) - Number(cost)) <= 0.000001;
}

function cloneLoadout(loadout) {
  return {
    unlockedSkins: [...loadout.unlockedSkins],
    abilities: { ...loadout.abilities },
    fireModes: { ...loadout.fireModes },
    selectedSkin: loadout.selectedSkin,
    equippedFire: loadout.equippedFire,
    wingmen: loadout.wingmen === true,
    quantum: loadout.quantum === true,
    allies: loadout.allies === true,
  };
}

// The posted loadout may name the shop item. The verified amount must pay for that one next purchase.
function paidPurchase(owned, posted, amount) {
  const matches = [];
  SKINS.forEach((skin) => {
    if (!(skin.cost > 0) || owned.unlockedSkins.includes(skin.id) || !posted.unlockedSkins.includes(skin.id)) return;
    if (sameAmount(amount, skin.cost)) matches.push({ kind: 'skin', id: skin.id });
  });
  FIRE_MODES.forEach((mode) => {
    if (mode.id === 'forward') return;
    const level = Number(owned.fireModes[mode.id]) || 0;
    if (level >= mode.max) return;
    if ((Number(posted.fireModes[mode.id]) || 0) < level + 1) return;
    if (sameAmount(amount, mode.costs[level])) matches.push({ kind: 'fire', id: mode.id, level: level + 1 });
  });
  ABILITIES.forEach((ability) => {
    const level = Number(owned.abilities[ability.id]) || 0;
    if (level >= ability.max) return;
    if ((Number(posted.abilities[ability.id]) || 0) < level + 1) return;
    if (sameAmount(amount, ability.costs[level])) matches.push({ kind: 'ability', id: ability.id, level: level + 1 });
  });
  if (!owned.wingmen && posted.wingmen && sameAmount(amount, WINGMEN_COST)) matches.push({ kind: 'flag', id: 'wingmen' });
  if (!owned.quantum && posted.quantum && sameAmount(amount, QUANTUM_COST)) matches.push({ kind: 'flag', id: 'quantum' });
  if (!owned.allies && posted.allies && sameAmount(amount, ALLY_COST)) matches.push({ kind: 'flag', id: 'allies' });
  return matches.length === 1 ? matches[0] : null;
}

// After a verified transfer, keep owned gear and grant only the purchase that amount pays for.
function loadoutFromSpend(owned, posted, amount) {
  const next = cloneLoadout(owned);
  const purchase = posted ? paidPurchase(owned, posted, amount) : null;
  if (purchase?.kind === 'skin') next.unlockedSkins = [...new Set([...next.unlockedSkins, purchase.id])];
  if (purchase?.kind === 'fire') next.fireModes[purchase.id] = purchase.level;
  if (purchase?.kind === 'ability') next.abilities[purchase.id] = purchase.level;
  if (purchase?.kind === 'flag') next[purchase.id] = true;
  return posted ? selectionFromProgress(next, posted) : next;
}

const HOUR = 60 * 60 * 1000;

async function handleAuth(req, res, url, store) {
  const ip = clientIp(req);
  if (req.method === 'GET' && url.pathname === '/api/auth/config') {
    send(res, 200, { emailCodes: mailReady() });
    return;
  }
  if (req.method !== 'POST') {
    send(res, 404, { error: 'Not found.' });
    return;
  }
  const body = await readBody(req);
  const email = cleanGmail(body.email);
  const byEmail = () => Object.entries(store.players).find(([, player]) => email && player.email === email);
  const refuse = async (status, error, extra) => {
    await saveStore(store); // keeps the attempt counters
    send(res, status, { error, ...extra });
  };
  const signIn = async (key, player) => {
    player.lastLogin = new Date().toISOString();
    const token = issueSession(store, key);
    await saveStore(store);
    send(res, 200, { token, player: sessionPlayer(player), admin: false });
  };
  const dropSessions = (key) => Object.entries(store.sessions).forEach(([id, entry]) => {
    if (entry.playerKey === key) delete store.sessions[id];
  });

  if (url.pathname === '/api/auth/code') {
    const purpose = body.purpose === 'reset' ? 'reset' : 'signup';
    if (!mailReady()) return refuse(503, 'Email codes are not set up yet.');
    if (!email) return refuse(400, 'Enter a Gmail address.');
    if (purpose === 'signup' && byEmail()) return refuse(409, 'That Gmail already has an account. Sign in instead.');
    if (!allow(store, `mail-gap:${email}`, 1, 60 * 1000)) return refuse(429, 'Wait a minute before asking for another code.');
    if (!allow(store, `mail:${email}`, 5, HOUR) || !allow(store, `mail-ip:${ip}`, 10, HOUR) || !allow(store, 'mail-all', 400, 24 * HOUR)) {
      return refuse(429, 'Too many codes requested. Try again later.');
    }
    // A reset for an unknown address answers the same way, so nobody can test who has an account.
    const wanted = purpose === 'signup' || byEmail();
    const code = wanted ? createCode(store, `${purpose}:${email}`) : '';
    await saveStore(store); // saved before the slow mail step so it cannot overwrite other players' changes
    if (wanted) {
      try {
        await sendMail({ to: email, subject: `${code} is your BasedForce code`, text: `Your BasedForce code is ${code}\nIt works for 10 minutes. If you did not ask for it, ignore this email.` });
      } catch {
        send(res, 502, { error: 'The email could not be sent. Try again shortly.' });
        return;
      }
    }
    send(res, 200, { sent: true });
    return;
  }

  if (url.pathname === '/api/auth/signup') {
    const username = cleanUsername(body.username);
    const country = cleanCountry(body.country);
    if (!username) return refuse(400, 'Username must be 3 to 16 letters, numbers, or underscores.');
    if (!email) return refuse(400, 'Enter a Gmail address.');
    if (!validPassword(body.password)) return refuse(400, PASSWORD_RULE);
    if (!country) return refuse(400, 'Select a country to continue.');
    if (isAdminUsername(username) || findByUsername(store, username)) return refuse(409, 'That username is already taken.');
    if (byEmail()) return refuse(409, 'That Gmail already has an account. Sign in instead.');
    if (mailReady() && !useCode(store, `signup:${email}`, body.code)) return refuse(400, 'Wrong or expired code.');
    if (!allow(store, `signup:${ip}`, 5, 24 * HOUR)) return refuse(429, 'Too many new accounts from this network today.');
    const key = playerKey(username);
    const player = { ...newPlayer(username, country), email, emailVerified: mailReady(), passwordHash: await hashPassword(body.password) };
    store.players[key] = player;
    return signIn(key, player);
  }

  if (url.pathname === '/api/auth/login') {
    const login = String(body.login || '').trim();
    if (!login || !body.password) return refuse(400, 'Enter your username and password.');
    const found = login.includes('@')
      ? Object.entries(store.players).find(([, player]) => player.email === cleanGmail(login))
      : null;
    const name = found ? found[1].username : cleanUsername(login);
    const attempts = [`login:${ip}`, `login-name:${String(name || login).toLowerCase().slice(0, 64)}`];
    const open = [allow(store, attempts[0], 30, HOUR / 4), allow(store, attempts[1], 8, HOUR / 4)].every(Boolean);
    if (!open) return refuse(429, 'Too many attempts. Try again in 15 minutes.');

    if (name && isAdminUsername(name)) {
      if (!adminPasswordSet()) return refuse(503, 'Admin login is off. Set ADMIN_PASSWORD in the server settings.');
      if (!passwordMatches(body.password)) return refuse(401, 'Wrong username or password.');
      let admin = findByUsername(store, name);
      if (!admin) {
        admin = { key: playerKey(name), player: newPlayer(name, cleanCountry(body.country) || 'US') };
        store.players[admin.key] = admin.player;
      }
      delete store.limits[attempts[1]];
      admin.player.lastLogin = new Date().toISOString();
      const token = issueSession(store, admin.key);
      store.sessions[token].admin = true;
      store.sessions[token].expires = Date.now() + 12 * HOUR;
      await saveStore(store);
      send(res, 200, { token, player: sessionPlayer(admin.player), admin: true });
      return;
    }

    const account = name ? findByUsername(store, name) : null;
    if (!account || !(await checkPassword(body.password, account.player.passwordHash))) return refuse(401, 'Wrong username or password.');
    delete store.limits[attempts[1]];
    return signIn(account.key, account.player);
  }

  if (url.pathname === '/api/auth/reset') {
    if (!email) return refuse(400, 'Enter a Gmail address.');
    if (!validPassword(body.password)) return refuse(400, PASSWORD_RULE);
    const account = byEmail();
    if (!allow(store, `reset:${ip}`, 20, HOUR) || !useCode(store, `reset:${email}`, body.code) || !account) {
      return refuse(400, 'Wrong or expired code.');
    }
    const [key, player] = account;
    player.passwordHash = await hashPassword(body.password);
    player.emailVerified = true;
    dropSessions(key); // signs out every other device
    delete store.limits[`login-name:${player.username.toLowerCase()}`];
    return signIn(key, player);
  }

  send(res, 404, { error: 'Not found.' });
}

function newPlayer(username, country) {
  const player = {
    username,
    country,
    xHandle: '',
    points: 0,
    blustBalance: 0,
    claimableBlust: 0,
    highestCleared: 0,
    lastLogin: new Date().toISOString(),
    walletAddress: '',
  };
  grantTestBlust(player);
  return player;
}

function issueSession(store, key) {
  const token = randomBytes(24).toString('hex');
  store.sessions[token] = { playerKey: key, expires: Date.now() + SESSION_MS };
  return token;
}

async function loadReadyStore() {
  for (let attempt = 0; attempt < STORE_RETRY_LIMIT; attempt += 1) {
    const store = await loadStore();
    try {
      if (!store.progressResetV1) {
        Object.values(store.players).forEach((player) => {
          player.highestCleared = 0;
        });
        store.progressResetV1 = true;
        await saveStore(store);
      }

      // Preview builds can share the live database, so only production (or a local server) resets.
      const mayReset = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';
      if (store.season < SEASON && mayReset) {
        await backupStore(store, `before-season-${SEASON}`);
        applySeason(store);
        await saveStore(store);
      }

      if (store.boardReset < BOARD_RESET && mayReset) {
        await backupStore(store, `before-board-reset-${BOARD_RESET}`);
        applyBoardReset(store);
        await saveStore(store);
      }

      if (Object.values(store.players).map(grantTestBlust).includes(true)) await saveStore(store);
      return store;
    } catch (err) {
      if (!isStoreConflict(err) || attempt === STORE_RETRY_LIMIT - 1) throw err;
    }
  }
  throw storeConflictError();
}

// Buys with $BLUST that was earned but not yet claimed: no wallet, transfer or test ETH needed.
// The server decides what the amount pays for.
async function spendClaimable(req, res, first, body) {
  const amount = Number(body.amount);
  for (let attempt = 0; attempt < STORE_RETRY_LIMIT; attempt += 1) {
    const store = attempt === 0 ? first : await loadReadyStore();
    const player = playerForSession(store, sessionRecord(store, req));
    if (!player || !player.username) {
      send(res, 401, { error: 'Choose a username before spending $BLUST.' });
      return;
    }
    // A payout in progress is already sending this balance to the wallet.
    if (player.claimPending) {
      send(res, 409, { error: 'A claim is already in progress.' });
      return;
    }
    const owned = ownedLoadout(player);
    const posted = cleanLoadout(body.loadout);
    if (!(amount > 0) || !posted || !paidPurchase(owned, posted, amount)) {
      send(res, 400, { error: 'That hangar item could not be bought. Reload and try again.' });
      return;
    }
    const balance = Number(player.claimableBlust) || 0;
    if (balance + 0.000001 < amount) {
      send(res, 409, { error: 'You do not have enough earned $BLUST.' });
      return;
    }
    player.claimableBlust = Number(Math.max(0, balance - amount).toFixed(2));
    player.loadout = loadoutFromSpend(owned, posted, amount);
    try {
      await saveStore(store);
    } catch (err) {
      if (isStoreConflict(err) && attempt < STORE_RETRY_LIMIT - 1) continue;
      if (isStoreConflict(err)) break;
      throw err;
    }
    send(res, 200, { player: sessionPlayer(player) });
    return;
  }
  send(res, 409, { error: 'The player record changed. Try again.' });
}

async function savePlayerPatch(playerKey, patchFn) {
  for (let attempt = 0; attempt < STORE_RETRY_LIMIT; attempt += 1) {
    const store = await loadStore();
    const player = playerKey && store.players[playerKey] ? store.players[playerKey] : null;
    if (!player) return null;
    patchFn(player);
    try {
      await saveStore(store);
      return { store, player };
    } catch (err) {
      if (!isStoreConflict(err) || attempt === STORE_RETRY_LIMIT - 1) throw err;
    }
  }
  throw storeConflictError();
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

  if (!status.ok) {
    const error = url.pathname === '/api/leaderboard' ? LEADERBOARD_MESSAGE : STORAGE_MESSAGE;
    send(res, 503, { error, missing: status.missing });
    return;
  }

  const store = await loadReadyStore();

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

  if (url.pathname.startsWith('/api/auth/')) {
    await handleAuth(req, res, url, store);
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
    // Selection can be saved here. Paid unlocks are granted only by /api/blust/spend.
    const body = await readBody(req);
    const posted = cleanLoadout(body.loadout);
    if (posted) {
      current.loadout = selectionFromProgress(ownedLoadout(current), posted);
      await saveStore(store);
    }
    send(res, 200, { player: sessionPlayer(current) });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/blust/claim') {
    if (!claimOpen) {
      send(res, 403, { error: 'Claiming $BLUST is switched off for now.' });
      return;
    }
    for (let attempt = 0; attempt < STORE_RETRY_LIMIT; attempt += 1) {
      const fresh = attempt === 0 ? store : await loadReadyStore();
      const freshSession = sessionRecord(fresh, req);
      const player = playerForSession(fresh, freshSession);
      if (!player || !player.username) {
        send(res, 401, { error: 'Choose a username before claiming $BLUST.' });
        return;
      }
      const wallet = cleanWalletAddress(player.walletAddress);
      if (!wallet) {
        send(res, 400, { error: 'Create a wallet before claiming $BLUST.' });
        return;
      }
      const amount = Number(Number(player.claimableBlust || 0).toFixed(2));
      if (!(amount > 0)) {
        send(res, 400, { error: 'There is no $BLUST to claim.' });
        return;
      }
      if (player.claimPending) {
        send(res, 409, { error: 'A claim is already in progress.' });
        return;
      }
      if (!payoutApi.payoutReady()) {
        send(res, 503, { error: 'Claim is unavailable right now. Try again later.' });
        return;
      }
      // The pending lock is taken only if this write still matches the loaded revision.
      player.claimPending = true;
      try {
        await saveStore(fresh);
      } catch (err) {
        if (isStoreConflict(err) && attempt < STORE_RETRY_LIMIT - 1) continue;
        if (isStoreConflict(err)) {
          send(res, 409, { error: 'A claim is already in progress.' });
          return;
        }
        throw err;
      }

      const playerKeyName = freshSession.playerKey;
      let paid;
      try {
        paid = await payoutApi.payoutClaim(wallet, amount);
      } catch (err) {
        await savePlayerPatch(playerKeyName, (locked) => {
          locked.claimPending = false;
        }).catch(() => {});
        send(res, err && err.status ? err.status : 502, { error: err && err.message ? err.message : 'The BLUST claim transfer failed.' });
        return;
      }
      const saved = await savePlayerPatch(playerKeyName, (locked) => {
        // Subtract only the amount this payout sent. Credit added during the transfer stays.
        const remaining = Number(Math.max(0, (Number(locked.claimableBlust) || 0) - amount).toFixed(2));
        locked.claimableBlust = remaining;
        locked.blustBalance = remaining;
        locked.lastClaimTx = paid.txHash;
        locked.claimPending = false;
      });
      send(res, 200, {
        player: sessionPlayer(saved && saved.player ? saved.player : player),
        txHash: paid.txHash,
        amount: paid.amount,
      });
      return;
    }
    send(res, 409, { error: 'A claim is already in progress.' });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/blust/spend') {
    if (!current || !current.username) {
      send(res, 401, { error: 'Choose a username before spending $BLUST.' });
      return;
    }
    const body = await readBody(req);
    if (body.source === 'claimable') {
      await spendClaimable(req, res, store, body);
      return;
    }
    const wallet = cleanWalletAddress(current.walletAddress);
    if (!wallet) {
      send(res, 400, { error: 'Create a wallet before spending $BLUST.' });
      return;
    }
    const amount = Number(body.amount);
    if (!(amount > 0)) {
      send(res, 400, { error: 'Enter the $BLUST amount for this purchase.' });
      return;
    }
    const txHash = String(body.txHash || '');
    current.spentTx = Array.isArray(current.spentTx) ? current.spentTx : [];
    if (current.spentTx.includes(txHash)) {
      send(res, 409, { error: 'That shop payment was already used.' });
      return;
    }
    try {
      await payoutApi.verifySpendTransfer({ txHash, from: wallet, amount });
    } catch (err) {
      send(res, err && err.status ? err.status : 502, { error: err && err.message ? err.message : 'The shop payment could not be verified.' });
      return;
    }
    current.spentTx = [...current.spentTx, txHash].slice(-500); // a forgotten payment could be used again
    const posted = cleanLoadout(body.loadout);
    current.loadout = loadoutFromSpend(ownedLoadout(current), posted, amount);
    await saveStore(store);
    send(res, 200, { player: sessionPlayer(current), chainBalance: await payoutApi.readTokenBalance(wallet) });
    return;
  }

  if (req.method === 'POST' && ['/api/run/start', '/api/run/finish', '/api/claim'].includes(url.pathname)) {
    const body = await readBody(req);
    for (let attempt = 0; attempt < STORE_RETRY_LIMIT; attempt += 1) {
      const fresh = attempt === 0 ? store : await loadReadyStore();
      const freshSession = sessionRecord(fresh, req);
      const player = playerForSession(fresh, freshSession);
      const adminNow = Boolean(freshSession?.admin && player && isAdminUsername(player.username));
      if (!player || !player.username) {
        send(res, 401, { error: 'Choose a username before playing.' });
        return;
      }
      if (url.pathname === '/api/run/finish') {
        const ip = clientIp(req);
        const name = String(player.username || '').toLowerCase();
        const open = allow(fresh, `finish:${name}`, FINISH_RATE_MAX, FINISH_RATE_WINDOW_MS)
          && allow(fresh, `finish-ip:${ip}`, FINISH_RATE_MAX * 3, FINISH_RATE_WINDOW_MS);
        if (!open) {
          try {
            await saveStore(fresh); // keeps the attempt counters
            send(res, 429, { error: 'Too many run finishes. Try again later.' });
            return;
          } catch (err) {
            if (isStoreConflict(err) && attempt < STORE_RETRY_LIMIT - 1) continue;
            if (isStoreConflict(err)) {
              send(res, 409, { error: 'The player record changed. Try again.' });
              return;
            }
            throw err;
          }
        }
      }
      const result = url.pathname === '/api/run/start' ? startRun(player, body.level, adminNow)
        : url.pathname === '/api/run/finish' ? finishRun(player, body)
          : claim(player, String(body.id || ''));
      if (result.error) {
        // Finish still writes so a consumed or expired run, and the rate-limit counters, stay saved.
        if (url.pathname === '/api/run/finish') {
          try {
            await saveStore(fresh);
          } catch (err) {
            if (isStoreConflict(err) && attempt < STORE_RETRY_LIMIT - 1) continue;
            if (isStoreConflict(err)) {
              send(res, 409, { error: 'The player record changed. Try again.' });
              return;
            }
            throw err;
          }
        }
        send(res, result.status, { error: result.error });
        return;
      }
      try {
        await saveStore(fresh);
        send(res, 200, { ...result, player: sessionPlayer(player) });
        return;
      } catch (err) {
        if (isStoreConflict(err) && attempt < STORE_RETRY_LIMIT - 1) continue;
        if (isStoreConflict(err)) {
          send(res, 409, { error: 'The player record changed. Try again.' });
          return;
        }
        throw err;
      }
    }
    send(res, 409, { error: 'The player record changed. Try again.' });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/profile') {
    if (!current || !current.username) {
      send(res, 401, { error: 'Choose a username before updating your profile.' });
      return;
    }
    const body = await readBody(req);
    const xHandle = cleanXHandle(body.xHandle);
    if (body.xHandle && !xHandle) {
      send(res, 400, { error: 'X handle must be 1 to 15 letters, numbers, or underscores.' });
      return;
    }
    current.xHandle = xHandle;
    await saveStore(store);
    send(res, 200, { player: sessionPlayer(current) });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/wallet') {
    if (!current || !current.username) {
      send(res, 401, { error: 'Choose a username before saving a wallet.' });
      return;
    }
    const body = await readBody(req);
    if (bodyHasWalletSecret(body)) {
      send(res, 400, { error: 'Send only the wallet address. The private key stays on this device.' });
      return;
    }
    const address = cleanWalletAddress(body.address);
    if (!address) {
      send(res, 400, { error: 'Enter a valid wallet address.' });
      return;
    }
    const taken = findByWallet(store, address);
    if (taken && taken !== current) {
      send(res, 409, { error: 'That wallet address is already used by another player.' });
      return;
    }
    // The first registered address stays with the username. A later device cannot replace it.
    if (!cleanWalletAddress(current.walletAddress)) {
      current.walletAddress = address;
      await saveStore(store);
    }
    send(res, 200, { player: sessionPlayer(current), walletAddress: cleanWalletAddress(current.walletAddress) });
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
      if (body.blustBalance != null) {
        player.claimableBlust = Number(Number(body.blustBalance).toFixed(2));
        player.blustBalance = 0;
      }
      if (body.giveBlust != null) {
        const gift = Number(body.giveBlust) || 0;
        player.claimableBlust = Number(Math.max(0, (Number(player.claimableBlust) || 0) + gift).toFixed(2));
        player.blustBalance = 0;
      }
      if (body.highestCleared != null) {
        const highest = Math.max(0, Math.min(100, Math.floor(Number(body.highestCleared) || 0)));
        if (highest !== (Number(player.highestCleared) || 0)) delete player.cleared; // levels 1 to highest
        player.highestCleared = highest;
      }
      if (body.newPassword && !isAdminUsername(player.username)) {
        if (!validPassword(body.newPassword)) {
          send(res, 400, { error: PASSWORD_RULE });
          return;
        }
        player.passwordHash = await hashPassword(body.newPassword);
        Object.entries(store.sessions).forEach(([id, entry]) => {
          if (entry.playerKey === recordKey) delete store.sessions[id];
        });
      }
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
