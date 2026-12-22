import { drawFighter, drawSkinIcon } from './art.js';
import { Music, Sfx } from './audio.js';
import { Game } from './game.js';
import {
  AIRDROP_POOL,
  AIRDROP_PLAYER_TARGET,
  CHECK_IN_REWARD,
  MAX_AIRDROP_PER_PLAYER,
  MAX_LEVEL,
  fullPathPlayersInPool,
  levelConfig,
  rewardPathTotal,
} from './levels.js';
import {
  ABILITIES,
  FIRE_MODES,
  SKINS,
  fireModeById,
  formatTokens,
  loadSave,
  nextCost,
  nextGate,
  skinById,
  todayKey,
  writeSave,
} from './save.js';
import {
  hasInjectedWallet,
  isBaseChain,
  loginWithBase,
  shortAddress,
  signLoginMessage,
  switchToBase,
  watchWallet,
} from './wallet.js';
import {
  fetchAdminPlayers,
  fetchLeaderboard,
  fetchMe,
  patchAdminPlayer,
  requestNonce,
  saveProgress,
  saveUsername,
  verifyLogin,
} from './api.js';
import { weeklyPlanNote } from './weekly.js';
import { readableError } from './errors.js';

const $ = (id) => document.getElementById(id);
const save = loadSave();
const sfx = new Sfx();
const music = new Music(sfx);
sfx.setEnabled(save.sound);
music.enabled = save.music !== false;

const ui = {
  menu: $('menu'),
  levels: $('levels'),
  hangar: $('hangar'),
  options: $('options'),
  hud: $('hud'),
  result: $('result'),
  confirm: $('confirm'),
  chain: $('chain-prompt'),
  sign: $('sign-prompt'),
  username: $('username-gate'),
  leaderboard: $('leaderboard'),
  admin: $('admin'),
};

let pendingSign = null;
let adminSession = false;

let pendingLevel = 1;
let lastLevel = 1;
let game;
let previewTick = 0;

function persist() { writeSave(save); }

function visiblePanel() {
  const ids = ['hangar', 'options', 'levels', 'result', 'confirm', 'chain-prompt'];
  for (const id of ids) {
    const screen = $(id);
    if (screen && !screen.classList.contains('hidden')) {
      return screen.querySelector('.panel') || screen;
    }
  }
  return null;
}

function toast(msg) {
  const el = $('toast');
  const menuOpen = !$('menu').classList.contains('hidden');
  const panel = menuOpen ? null : visiblePanel();
  const text = readableError(msg, 'Something went wrong.');
  el.textContent = text;
  el.classList.remove('hidden');
  el.classList.toggle('toast-inline', menuOpen || Boolean(panel));
  if (menuOpen) {
    document.querySelector('.menu-shell').insertBefore(el, document.querySelector('.menu-hero'));
  } else if (panel) {
    panel.insertBefore(el, panel.firstChild);
  } else if (el.parentElement !== document.getElementById('app')) {
    document.getElementById('app').appendChild(el);
  }
  document.getElementById('app').classList.toggle('toast-open', !menuOpen && !panel);
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    el.classList.add('hidden');
    el.classList.remove('toast-inline');
    if (el.parentElement !== document.getElementById('app')) {
      document.getElementById('app').appendChild(el);
    }
    document.getElementById('app').classList.remove('toast-open');
  }, text.length > 48 ? 6000 : 2200);
}

function show(name) {
  Object.entries(ui).forEach(([key, el]) => {
    if (key === 'hud') return;
    el.classList.toggle('hidden', key !== name);
  });
  ui.hud.classList.toggle('hidden', name !== 'play');
  if (name === 'play') {
    ui.menu.classList.add('hidden');
    ui.levels.classList.add('hidden');
    ui.hangar.classList.add('hidden');
    ui.options.classList.add('hidden');
    ui.result.classList.add('hidden');
    ui.confirm.classList.add('hidden');
    ui.chain.classList.add('hidden');
    ui.sign.classList.add('hidden');
    ui.username.classList.add('hidden');
    ui.leaderboard.classList.add('hidden');
    ui.admin.classList.add('hidden');
    music.setMode('combat');
  } else {
    music.setMode('menu');
  }
}

function drawMenuShip() {
  const canvas = $('menu-ship');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 88, 88);
  drawFighter(ctx, save.selectedSkin, 44, 48, 1.25);
}

function refreshStats() {
  $('stat-tokens').textContent = formatTokens(save.testBalance);
  $('stat-best').textContent = `Level ${save.highestCleared}`;
  $('btn-sound').textContent = save.sound ? 'Sound on' : 'Sound off';
  $('btn-sound-options').textContent = save.sound ? 'On' : 'Off';
  $('btn-music').textContent = save.music ? 'Music on' : 'Music off';
  $('btn-music-options').textContent = save.music ? 'On' : 'Off';
  $('btn-shake').textContent = save.settings.shake ? 'On' : 'Off';
  $('btn-fps').textContent = save.settings.showFps ? 'On' : 'Off';
  $('opt-graphics').value = save.settings.graphics;
  $('opt-difficulty').value = save.settings.difficulty;
  const checked = save.lastCheckIn === todayKey();
  $('checkin-status').textContent = checked
    ? `Checked in today. Streak ${save.checkInStreak} day${save.checkInStreak === 1 ? '' : 's'}.`
    : `Optional daily check-in adds ${CHECK_IN_REWARD.toFixed(2)} $BLUST. Starting a level is free.`;
  $('btn-checkin').disabled = checked;
  $('btn-checkin').textContent = checked ? 'Done' : 'Check-in';
  const loginBtn = $('btn-login');
  const disconnectBtn = $('btn-disconnect');
  if (save.sessionToken && save.username) {
    $('wallet-status').textContent = `Signed in as ${save.username}. Wallet ${shortAddress(save.wallet)} on Base.`;
    loginBtn.textContent = save.username;
    disconnectBtn.classList.remove('hidden');
  } else if (save.sessionToken) {
    $('wallet-status').textContent = 'Signed in. Choose a username before playing.';
    loginBtn.textContent = 'Set username';
    disconnectBtn.classList.remove('hidden');
  } else if (save.wallet && !isBaseChain(save.walletChainId)) {
    $('wallet-status').textContent = `Wallet ${shortAddress(save.wallet)} needs Base (chain 8453) to finish login.`;
    loginBtn.textContent = 'Switch to Base';
    disconnectBtn.classList.remove('hidden');
  } else if (!hasInjectedWallet()) {
    $('wallet-status').textContent = 'No wallet found. Sign in with a Base wallet to play.';
    loginBtn.textContent = 'Login with Base';
    disconnectBtn.classList.add('hidden');
  } else {
    $('wallet-status').textContent = 'Connect a Base wallet, then sign the login message. No transaction is sent.';
    loginBtn.textContent = 'Login with Base';
    disconnectBtn.classList.toggle('hidden', !save.wallet);
  }
  $('btn-admin').classList.toggle('hidden', !save.sessionToken);
  drawMenuShip();
}

function canPlay() {
  return Boolean(save.sessionToken && save.username);
}

function requirePlay() {
  if (!save.sessionToken) {
    toast('Sign in with a Base wallet before playing.');
    return false;
  }
  if (!save.username) {
    show('username');
    return false;
  }
  return true;
}

async function syncProgress(addPoints = 0) {
  if (!save.sessionToken || !save.username) return;
  try {
    const result = await saveProgress(save.sessionToken, {
      addPoints,
      blustBalance: save.testBalance,
      highestCleared: save.highestCleared,
    });
    save.points = result.player.points;
    persist();
  } catch (err) {
    toast(err.message || 'Could not save progress.');
  }
}

async function openLeaderboard() {
  show('leaderboard');
  $('leaderboard-plan').textContent = weeklyPlanNote();
  $('leaderboard-list').innerHTML = '<li class="board-row">Loading leaderboard…</li>';
  try {
    const data = await fetchLeaderboard();
    $('leaderboard-plan').textContent = data.plan || weeklyPlanNote();
    if (!data.rows.length) {
      $('leaderboard-list').innerHTML = '<li class="board-row">No scores yet.</li>';
      return;
    }
    $('leaderboard-list').innerHTML = data.rows.map((row) => (
      `<li class="board-row"><span>${row.rank}. ${row.username}</span><span>${row.points}</span></li>`
    )).join('');
  } catch (err) {
    $('leaderboard-list').innerHTML = `<li class="board-row">${err.message || 'Leaderboard unavailable.'}</li>`;
  }
}

async function openAdmin() {
  show('admin');
  $('admin-error').textContent = '';
  $('admin-plan').textContent = weeklyPlanNote();
  $('admin-list').innerHTML = '';
  try {
    const data = await fetchAdminPlayers(save.sessionToken);
    $('admin-plan').textContent = data.plan || weeklyPlanNote();
    const players = [...(data.rows || []), ...(data.unnamed || [])];
    if (!players.length) {
      $('admin-list').innerHTML = '<p class="muted">No players yet.</p>';
      return;
    }
    players.forEach((player) => {
      const card = document.createElement('form');
      card.className = 'admin-card';
      card.innerHTML = `
        <strong>${player.username || 'No username'}</strong>
        <label>Username <input name="username" value="${player.username || ''}" /></label>
        <label>Wallet <input name="wallet" value="${player.wallet}" /></label>
        <label>Points <input name="points" type="number" min="0" value="${player.points || 0}" /></label>
        <label>$BLUST <input name="blustBalance" type="number" step="0.01" value="${Number(player.blustBalance || 0).toFixed(2)}" /></label>
        <label>Level progress <input name="highestCleared" type="number" min="0" max="100" value="${player.highestCleared || 0}" /></label>
        <label>Last login <input name="lastLogin" value="${player.lastLogin || ''}" /></label>
        <p class="muted">Planned weekly share: ${Number(player.plannedWeekly || 0).toFixed(2)} $BLUST. Not paid.</p>
        <button class="primary" type="submit">Save player</button>
      `;
      card.addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(card);
        try {
          await patchAdminPlayer(save.sessionToken, player.wallet, {
            username: String(form.get('username') || ''),
            wallet: String(form.get('wallet') || ''),
            points: Number(form.get('points')),
            blustBalance: Number(form.get('blustBalance')),
            highestCleared: Number(form.get('highestCleared')),
            lastLogin: String(form.get('lastLogin') || ''),
          });
          toast('Player saved.');
          openAdmin();
        } catch (err) {
          $('admin-error').textContent = err.message || 'Could not save player.';
        }
      });
      $('admin-list').appendChild(card);
    });
  } catch (err) {
    $('admin-error').textContent = err.status === 403 || err.status === 401
      ? 'Admin access denied.'
      : (err.message || 'Admin panel unavailable.');
  }
}

function applySettings() {
  sfx.setEnabled(save.sound);
  music.setEnabled(save.music !== false);
  game.setSettings(save.settings);
  persist();
  refreshStats();
}

function renderLevels() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  $('airdrop-pool').textContent = AIRDROP_POOL.toLocaleString('en-US');
  $('airdrop-cap').textContent = MAX_AIRDROP_PER_PLAYER.toFixed(2);
  $('airdrop-earned').textContent = Number(save.airdropEarned || 0).toFixed(2);
  $('level-board-note').textContent = `Starting a level is free. Gift crates drop at random times. Uncollected crates are not granted. A full clear pays ${rewardPathTotal().toFixed(2)} $BLUST per player. The ${AIRDROP_POOL.toLocaleString('en-US')} airdrop pool covers ${fullPathPlayersInPool().toLocaleString('en-US')} full-path players, not the ${AIRDROP_PLAYER_TARGET.toLocaleString('en-US')} player target. $BLUST is in-game accounting only.`;
  for (let sector = 0; sector < 10; sector += 1) {
    const band = document.createElement('section');
    band.className = 'sortie-band';
    const head = document.createElement('p');
    head.className = 'sortie-label';
    const from = sector * 10 + 1;
    const to = from + 9;
    head.textContent = `Sector ${String(sector + 1).padStart(2, '0')} · Levels ${from}–${to}`;
    const row = document.createElement('div');
    row.className = 'sortie-row';
    for (let i = from; i <= to; i += 1) {
      const btn = document.createElement('button');
      const unlocked = i === 1 || i <= save.highestCleared + 1;
      const cfg = levelConfig(i);
      const state = i <= save.highestCleared ? 'Cleared' : unlocked ? 'Ready' : 'Locked';
      btn.type = 'button';
      btn.disabled = !unlocked;
      btn.setAttribute('aria-label', `Level ${i}, ${state}, ${cfg.giftBudget.toFixed(2)} $BLUST`);
      btn.innerHTML = `<span class="level-index">${String(i).padStart(2, '0')}</span><span class="level-copy"><span class="level-state">${state}</span><span class="level-reward">${cfg.giftBudget.toFixed(2)} $BLUST</span></span>`;
      if (i <= save.highestCleared) btn.classList.add('cleared');
      if (unlocked && i > save.highestCleared) btn.classList.add('ready');
      if (!unlocked) btn.classList.add('locked');
      btn.addEventListener('click', () => askStart(i));
      row.appendChild(btn);
    }
    band.append(head, row);
    grid.appendChild(band);
  }
}

function drawHangarPreview() {
  const canvas = $('hangar-preview');
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth || 320;
  const h = canvas.clientHeight || 180;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  drawFighter(ctx, save.selectedSkin, w * 0.5, h * 0.52 + Math.sin(previewTick) * 4, 2.32);
}

function canBuy(cost, gate) {
  return save.highestCleared >= gate && save.testBalance >= cost;
}

function buyLabel(cost, gate, maxed) {
  if (maxed) return 'Maxed';
  if (save.highestCleared < gate) return `Clear level ${gate}`;
  return `Buy ${Number(cost).toFixed(2)}`;
}

function renderHangar() {
  const equipped = skinById(save.selectedSkin);
  const fire = fireModeById(save.equippedFire);
  const fireTier = fire.id === 'forward' ? 0 : (save.fireModes[fire.id] || 0);
  $('hangar-skin-name').textContent = `Equipped: ${equipped.name}`;
  $('hangar-fire-name').textContent = fireTier ? `Fire mode: ${fire.name} ${fireTier}/${fire.max}` : `Fire mode: ${fire.name}`;
  drawHangarPreview();
  const skins = $('skin-list');
  skins.innerHTML = '';
  SKINS.forEach((skin) => {
    const owned = save.unlockedSkins.includes(skin.id);
    const card = document.createElement('div');
    card.className = 'card';
    const swatch = document.createElement('canvas');
    swatch.className = 'swatch';
    drawSkinIcon(swatch, skin.id);
    const info = document.createElement('div');
    const gateNote = !owned && skin.unlockLevel > 0 ? `<small class="gate">Clear level ${skin.unlockLevel}</small>` : '';
    info.innerHTML = `<strong>${skin.name}</strong><small>${skin.blurb}</small>${gateNote}`;
    const btn = document.createElement('button');
    if (!owned) {
      btn.textContent = buyLabel(skin.cost, skin.unlockLevel, false);
      btn.disabled = !canBuy(skin.cost, skin.unlockLevel);
      btn.addEventListener('click', () => {
        if (!canBuy(skin.cost, skin.unlockLevel)) return;
        save.testBalance = Number((save.testBalance - skin.cost).toFixed(2));
        save.unlockedSkins.push(skin.id);
        save.selectedSkin = skin.id;
        persist();
        sfx.ui();
        renderHangar();
        refreshStats();
        toast(`${skin.name} unlocked`);
      });
    } else {
      btn.textContent = save.selectedSkin === skin.id ? 'Equipped' : 'Equip';
      btn.disabled = save.selectedSkin === skin.id;
      btn.addEventListener('click', () => {
        save.selectedSkin = skin.id;
        persist();
        sfx.ui();
        renderHangar();
        refreshStats();
      });
    }
    card.append(swatch, info, btn);
    skins.appendChild(card);
  });

  const fires = $('fire-list');
  fires.innerHTML = '';
  FIRE_MODES.forEach((mode) => {
    const level = mode.id === 'forward' ? 0 : (save.fireModes[mode.id] || 0);
    const card = document.createElement('div');
    card.className = 'card';
    const cost = nextCost(mode, level);
    const gate = nextGate(mode, level);
    const tierText = mode.id === 'forward' ? 'Starter' : `${level}/${mode.max}`;
    const gateNote = cost != null ? `<small class="gate">Clear level ${gate} · ${Number(cost).toFixed(2)} $BLUST</small>` : '';
    card.innerHTML = `<div><strong>${mode.name} ${tierText}</strong><small>${mode.blurb}</small>${gateNote}</div>`;
    const actions = document.createElement('div');
    actions.className = 'card-actions';
    if (mode.id !== 'forward' && level < mode.max) {
      const buy = document.createElement('button');
      buy.textContent = buyLabel(cost, gate, false);
      buy.disabled = !canBuy(cost, gate);
      buy.addEventListener('click', () => {
        if (!canBuy(cost, gate)) return;
        save.testBalance = Number((save.testBalance - cost).toFixed(2));
        save.fireModes[mode.id] = level + 1;
        save.equippedFire = mode.id;
        persist();
        sfx.ui();
        renderHangar();
        refreshStats();
        toast(`${mode.name} upgraded`);
      });
      actions.appendChild(buy);
    }
    const equip = document.createElement('button');
    const owned = mode.id === 'forward' || level > 0;
    equip.textContent = save.equippedFire === mode.id ? 'Equipped' : 'Equip';
    equip.disabled = !owned || save.equippedFire === mode.id;
    equip.addEventListener('click', () => {
      if (!owned) return;
      save.equippedFire = mode.id;
      persist();
      sfx.ui();
      renderHangar();
    });
    actions.appendChild(equip);
    card.appendChild(actions);
    fires.appendChild(card);
  });

  const abilities = $('ability-list');
  abilities.innerHTML = '';
  ABILITIES.forEach((ab) => {
    const level = save.abilities[ab.id] || 0;
    const card = document.createElement('div');
    card.className = 'card';
    const cost = nextCost(ab, level);
    const gate = nextGate(ab, level);
    const gateNote = cost != null ? `<small class="gate">Clear level ${gate} · ${Number(cost).toFixed(2)} $BLUST</small>` : '';
    card.innerHTML = `<div><strong>${ab.name} ${level}/${ab.max}</strong><small>${ab.blurb}</small>${gateNote}</div>`;
    const btn = document.createElement('button');
    btn.textContent = buyLabel(cost, gate, level >= ab.max);
    btn.disabled = level >= ab.max || !canBuy(cost, gate);
    btn.addEventListener('click', () => {
      if ((save.abilities[ab.id] || 0) >= ab.max || !canBuy(cost, gate)) return;
      save.testBalance = Number((save.testBalance - cost).toFixed(2));
      save.abilities[ab.id] = level + 1;
      persist();
      sfx.ui();
      renderHangar();
      refreshStats();
      toast(`${ab.name} upgraded`);
    });
    card.appendChild(btn);
    abilities.appendChild(card);
  });
}

function askStart(level) {
  pendingLevel = level;
  const cfg = levelConfig(level);
  $('confirm-title').textContent = `Launch level ${level}`;
  const remaining = Math.max(0, MAX_AIRDROP_PER_PLAYER - (save.airdropEarned || 0));
  $('confirm-body').textContent = `Starting this level charges nothing. Gift crates worth ${formatTokens(cfg.giftBudget)} drop at random times. Uncollected crates are not granted. Airdrop remaining: ${remaining.toFixed(2)} of ${MAX_AIRDROP_PER_PLAYER.toFixed(2)} $BLUST. Accounting only.`;
  ui.confirm.classList.remove('hidden');
}

function startLevel(level) {
  lastLevel = level;
  show('play');
  $('btn-pause').textContent = '❚❚';
  game.startLevel(level, JSON.parse(JSON.stringify(save)));
}

function toggleSound() {
  save.sound = !save.sound;
  applySettings();
  sfx.ui();
}

function toggleMusic() {
  save.music = !save.music;
  applySettings();
  sfx.ui();
}

function unlockAudio() {
  sfx.ensure();
  if (save.music) music.start(ui.hud.classList.contains('hidden') ? 'menu' : 'combat');
}

async function beginSignIn(address, chainId) {
  save.wallet = address;
  save.walletChainId = chainId;
  persist();
  const nonce = await requestNonce(address, chainId);
  pendingSign = { address, message: nonce.message };
  $('sign-message').textContent = nonce.message;
  show('sign');
}

async function finishSignedLogin(result) {
  save.sessionToken = result.token;
  save.wallet = result.player.wallet;
  save.walletChainId = 8453;
  save.username = result.player.username || '';
  save.points = Number(result.player.points) || 0;
  if (Number.isFinite(Number(result.player.blustBalance))) save.testBalance = Number(result.player.blustBalance);
  save.highestCleared = Math.max(0, Math.floor(Number(result.player.highestCleared) || 0));
  adminSession = Boolean(result.admin);
  persist();
  refreshStats();
  if (!save.username) show('username');
  else {
    show('menu');
    toast(`Signed in as ${save.username}. No transaction was sent.`);
  }
}

function clearLogin() {
  save.wallet = null;
  save.walletChainId = null;
  save.sessionToken = '';
  save.username = '';
  adminSession = false;
  pendingSign = null;
  persist();
  refreshStats();
}

function showChainPrompt(reason) {
  $('chain-prompt-body').textContent = readableError(reason, 'Login requires the Base network (chain 8453). Switch your wallet to Base to continue.');
  ui.chain.classList.remove('hidden');
}

async function attemptLogin(prompt) {
  if (!prompt && save.sessionToken) {
    try {
      const me = await fetchMe(save.sessionToken);
      save.username = me.player.username || '';
      save.points = Number(me.player.points) || 0;
      save.wallet = me.player.wallet;
      adminSession = Boolean(me.admin);
      persist();
      refreshStats();
      if (!save.username) show('username');
      return me;
    } catch {
      save.sessionToken = '';
      adminSession = false;
      persist();
    }
  }
  const result = await loginWithBase({ prompt });
  if (result.ok) {
    if (!prompt) {
      refreshStats();
      return result;
    }
    try {
      await beginSignIn(result.address, result.chainId);
    } catch (err) {
      toast(err.message || 'Could not start sign-in.');
    }
    return result;
  }
  if (result.needsSwitch) {
    if (result.address) {
      save.wallet = result.address;
      save.walletChainId = result.chainId || null;
      persist();
      refreshStats();
    }
    if (prompt) showChainPrompt(result.reason);
    else toast(result.reason);
    return result;
  }
  if (prompt || !result.silent) toast(result.reason);
  return result;
}

function bind() {
  document.body.addEventListener('pointerdown', unlockAudio, { once: false });
  $('btn-checkin').addEventListener('click', () => {
    unlockAudio();
    const today = todayKey();
    if (save.lastCheckIn === today) return;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    save.checkInStreak = save.lastCheckIn === todayKey(yesterday) ? save.checkInStreak + 1 : 1;
    save.lastCheckIn = today;
    save.testBalance = Number((save.testBalance + CHECK_IN_REWARD).toFixed(2));
    persist();
    sfx.checkin();
    refreshStats();
    toast(`Checked in. +${CHECK_IN_REWARD.toFixed(2)} $BLUST added to the local balance.`);
    syncProgress(0);
  });
  $('btn-play').addEventListener('click', () => {
    sfx.ui();
    if (!requirePlay()) return;
    renderLevels();
    show('levels');
  });
  $('btn-hangar').addEventListener('click', () => {
    sfx.ui();
    if (!requirePlay()) return;
    renderHangar();
    show('hangar');
  });
  $('btn-leaderboard').addEventListener('click', () => { sfx.ui(); openLeaderboard(); });
  $('btn-leaderboard-back').addEventListener('click', () => show('menu'));
  $('btn-admin').addEventListener('click', () => { sfx.ui(); openAdmin(); });
  $('btn-admin-back').addEventListener('click', () => show('menu'));
  $('btn-sign-no').addEventListener('click', () => {
    pendingSign = null;
    show('menu');
  });
  $('btn-sign-yes').addEventListener('click', async () => {
    if (!pendingSign) return;
    try {
      const signature = await signLoginMessage(pendingSign.address, pendingSign.message);
      const result = await verifyLogin(pendingSign.address, signature);
      pendingSign = null;
      await finishSignedLogin(result);
    } catch (err) {
      toast(err.message || 'Sign-in was cancelled.');
    }
  });
  $('btn-username-save').addEventListener('click', async () => {
    const username = $('username-input').value.trim();
    $('username-error').textContent = '';
    try {
      const result = await saveUsername(save.sessionToken, username);
      save.username = result.player.username;
      persist();
      refreshStats();
      show('menu');
      toast(`Username saved: ${save.username}`);
    } catch (err) {
      $('username-error').textContent = err.message || 'Could not save username.';
    }
  });
  $('btn-options').addEventListener('click', () => { sfx.ui(); refreshStats(); show('options'); });
  $('btn-levels-back').addEventListener('click', () => show('menu'));
  $('btn-hangar-back').addEventListener('click', () => show('menu'));
  $('btn-options-back').addEventListener('click', () => show('menu'));
  $('btn-sound').addEventListener('click', toggleSound);
  $('btn-sound-options').addEventListener('click', toggleSound);
  $('btn-music').addEventListener('click', toggleMusic);
  $('btn-music-options').addEventListener('click', toggleMusic);
  $('btn-shake').addEventListener('click', () => {
    save.settings.shake = !save.settings.shake;
    applySettings();
  });
  $('btn-fps').addEventListener('click', () => {
    save.settings.showFps = !save.settings.showFps;
    applySettings();
  });
  $('opt-graphics').addEventListener('change', (e) => {
    save.settings.graphics = e.target.value;
    applySettings();
  });
  $('opt-difficulty').addEventListener('change', (e) => {
    save.settings.difficulty = e.target.value;
    applySettings();
  });
  $('btn-login').addEventListener('click', async () => {
    sfx.ui();
    if (save.sessionToken && !save.username) {
      show('username');
      return;
    }
    if (save.sessionToken && save.username) {
      toast(`Already signed in as ${save.username}.`);
      return;
    }
    await attemptLogin(true);
  });
  $('btn-disconnect').addEventListener('click', () => {
    sfx.ui();
    clearLogin();
    toast('Disconnected. Local progress is unchanged.');
  });
  $('btn-switch-cancel').addEventListener('click', () => {
    ui.chain.classList.add('hidden');
  });
  $('btn-switch-base').addEventListener('click', async () => {
    sfx.ui();
    const switched = await switchToBase();
    if (!switched.ok) {
      toast(switched.reason);
      return;
    }
    ui.chain.classList.add('hidden');
    await attemptLogin(true);
  });
  $('btn-confirm-no').addEventListener('click', () => {
    ui.confirm.classList.add('hidden');
  });
  $('btn-confirm-yes').addEventListener('click', () => {
    ui.confirm.classList.add('hidden');
    if (!requirePlay()) return;
    startLevel(pendingLevel);
  });
  $('btn-pause').addEventListener('click', () => {
    const paused = game.togglePause();
    $('btn-pause').textContent = paused ? '▶' : '❚❚';
  });
  const goMenu = () => {
    game.stop();
    show('menu');
    refreshStats();
  };
  $('btn-result-menu').addEventListener('click', goMenu);
  $('btn-result-home').addEventListener('click', goMenu);
  $('btn-result-board').addEventListener('click', () => openLeaderboard());
  $('btn-result-again').addEventListener('click', () => {
    game.stop();
    renderLevels();
    show('levels');
    const next = Math.min(MAX_LEVEL, lastLevel + (save.highestCleared >= lastLevel ? 1 : 0));
    askStart(save.highestCleared >= lastLevel ? next : lastLevel);
  });
}

game = new Game($('view'), {
  onHud(state) {
    $('hud-score').textContent = String(state.score || 0);
    $('hud-wave').textContent = state.shield ? `${state.wave} · Shield ${state.shield}` : state.wave;
    $('hud-gift-count').textContent = `${state.giftsTaken || 0}/${state.giftTotal || 0}`;
    const ratio = state.maxHp ? Math.max(0, state.hp) / state.maxHp : 0;
    $('hud-hp-fill').style.height = `${Math.round(ratio * 100)}%`;
    $('hud-hp').textContent = `${Math.max(0, state.hp)}/${state.maxHp}`;
    $('hud-fps').classList.toggle('hidden', !save.settings.showFps);
    $('hud-fps').textContent = `${state.fps} FPS`;
    $('hud-drone').textContent = `2 drones · SAM Lv ${state.droneLevel || 0}`;
    $('hud-fire').textContent = state.fireTier ? `${state.fireMode} ${state.fireTier}` : (state.fireMode || 'Forward shot');
    const bossOn = Boolean(state.bossMax);
    $('hud-boss').classList.toggle('hidden', !bossOn);
    if (bossOn) {
      $('hud-boss-name').textContent = state.bossName || 'Boss';
      $('hud-boss-fill').style.width = `${Math.round((state.bossHp / state.bossMax) * 100)}%`;
      $('hud-boss-hp').textContent = `${state.bossHp}/${state.bossMax}`;
    }
    $('move-hint').classList.toggle('hidden', !state.hint);
  },
  onWave(label) {
    const banner = $('wave-banner');
    banner.textContent = label;
    banner.classList.remove('hidden');
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.add('hidden'), 1100);
  },
  onSfx(name) {
    if (typeof sfx[name] === 'function') sfx[name]();
  },
  onEnd(report) {
    const collected = Number(report.gifts.toFixed(2));
    const remaining = Math.max(0, MAX_AIRDROP_PER_PLAYER - (save.airdropEarned || 0));
    const tokens = Number(Math.min(collected, remaining).toFixed(2));
    save.airdropEarned = Number(((save.airdropEarned || 0) + tokens).toFixed(2));
    save.testBalance = Number((save.testBalance + tokens).toFixed(2));
    if (report.won) save.highestCleared = Math.max(save.highestCleared, report.level);
    save.points = Math.max(0, Math.floor(Number(save.points) || 0)) + Math.max(0, Math.floor(Number(report.score) || 0));
    persist();
    syncProgress(Math.max(0, Math.floor(Number(report.score) || 0)));
    refreshStats();
    $('result-title').textContent = report.won ? 'Victory' : 'Game over';
    $('result-kicker').textContent = report.won ? 'Level clear' : 'Fighter down';
    $('result-score').textContent = String(report.score || 0);
    $('result-tokens').textContent = formatTokens(save.testBalance);
    $('result-best').textContent = `Level ${report.level}`;
    $('result-body').textContent = report.won
      ? `Level ${report.level} cleared. Only collected gift crates count.`
      : `Level ${report.level} failed. Collected $BLUST is kept.`;
    const shots = report.shotStats || { total: 0, aimed: 0 };
    const aimedPct = shots.total ? Math.round((shots.aimed / shots.total) * 100) : 0;
    const bossLine = report.bossSeen && report.bossName ? `<li>Boss: ${report.bossName}</li>` : '';
    $('result-list').innerHTML = `
      <li>Kills: ${report.kills}</li>
      ${bossLine}
      <li>Gift crates: ${report.giftsTaken || 0} / ${report.giftTotal || 0}</li>
      <li>$BLUST collected: ${formatTokens(tokens)}</li>
      <li>Airdrop earned: ${Number(save.airdropEarned || 0).toFixed(2)} / ${MAX_AIRDROP_PER_PLAYER.toFixed(2)}</li>
      <li>Aimed enemy shots: ${aimedPct}% of ${shots.total}</li>
      <li>Points: ${save.points}</li>
    `;
    $('btn-result-again').textContent = 'Continue';
    show('result');
  },
});

bind();
applySettings();
show('menu');
watchWallet({
  onAccounts(accounts) {
    if (!accounts.length) {
      if (save.wallet) {
        clearLogin();
        toast('Wallet disconnected.');
      }
      return;
    }
    if (save.wallet && accounts[0] && accounts[0].toLowerCase() !== save.wallet.toLowerCase()) {
      save.wallet = accounts[0];
      persist();
    }
    if (save.wallet) attemptLogin(false);
  },
  onChain(chainId) {
    if (!save.wallet) return;
    save.walletChainId = chainId;
    persist();
    if (!isBaseChain(chainId)) {
      refreshStats();
      showChainPrompt('Wallet left Base. Switch back to Base (chain 8453) to stay logged in.');
      return;
    }
    attemptLogin(false);
  },
});
if (save.sessionToken || save.wallet) attemptLogin(false);
setInterval(() => {
  if (!$('hangar').classList.contains('hidden')) {
    previewTick += 0.12;
    drawHangarPreview();
  }
}, 50);
window.__basedforce = {
  save,
  game,
  music,
  startLevel,
  askStart,
  equipFire(id) {
    if (id !== 'forward') save.fireModes[id] = Math.max(1, save.fireModes[id] || 0);
    save.equippedFire = id;
    persist();
  },
  forceBoss() {
    if (!game.playing) return '';
    game.enemies = [];
    game.spawning = false;
    game.spawnQueue = [];
    game.waveIndex = game.cfg.waves;
    game.bossSpawned = false;
    game.waveTimer = 0;
    game.beginWave();
    return game.bossType;
  },
  spawnShowcase() {
    if (!game.playing) return [];
    const types = ['falcon', 'hornet', 'phantom', 'striker', 'lynx', 'kestrel', 'mantis', 'spectre', 'raptor', 'scythe', 'bomber', 'vortex', 'needle', 'forge', 'mirage', 'harrier', 'gale', 'obsidian'];
    game.enemies = [];
    game.spawning = false;
    game.spawnQueue = [];
    types.forEach((type, i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      game.spawnEnemy(type, 36 + col * ((game.w - 72) / 5), game.hudSafeTop() + 36 + row * 70);
    });
    game.enemies.forEach((enemy) => {
      enemy.holdY = enemy.y;
      enemy.fire = 0.05;
    });
    return types;
  },
};
