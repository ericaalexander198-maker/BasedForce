import { drawFighter, drawSkinIcon } from './art.js';
import { Music, Sfx } from './audio.js';
import { Game } from './game.js';
import { EMP_WAIT, STRIKE_TIME, STRIKE_WAIT } from './warfare.js';
import { CAMPAIGN_WEEKS, CLAIM_OPEN, TEST_MODE, WEEKLY_TASKS, campaignOver, clearedLevels, weekState, weeklyTaskButtonLabel } from './campaign.js';
import { ALLY_DAMAGE, ALLY_INTERVAL, RAPID_BONUS, WINGMAN_DAMAGE, WINGMAN_INTERVAL, fireStats, loadoutStats, samStats } from './stats.js';
import { drawHangarScene } from './hangar.js';
import { COUNTRIES, cleanCountry, countryFlag, countryName } from './countries.js';
import { cleanXHandle } from './profile.js';
import {
  AIRDROP_POOL,
  CHECK_IN_REWARD,
  MAX_LEVEL,
  levelConfig,
} from './levels.js';
import {
  ABILITIES,
  FIRE_MODES,
  SKINS,
  WINGMEN_COST,
  ALLY_COST,
  QUANTUM_COST,
  applyAdminUnlocks,
  resetProgress,
  switchAccount,
  mergeLoadout,
  pickLoadout,
  fireModeById,
  formatTokens,
  loadSave,
  nextCost,
  nextGate,
  sanitizeLoadout,
  skinById,
  todayKey,
  writeSave,
} from './save.js';
import {
  fetchAdminPlayers,
  fetchLeaderboard,
  fetchMe,
  patchAdminPlayer,
  startRunOnServer,
  finishRunOnServer,
  claimReward,
  claimBlust,
  spendBlust,
  saveProfile,
  saveProgress,
  saveWallet,
  authCall,
  authConfig,
} from './api.js';
import { basescanAddressUrl, basescanTokenUrl } from './chain.js';
import {
  checksumAddress,
  deploymentInfo,
  ensureDeviceWallet,
  loadDeviceWallet,
  readBlustBalance,
  readEthBalance,
  sendBlust,
} from './wallet.js';
import { isAdminUsername, weeklyPlanNote } from './weekly.js';
import { ADMIN_UNAVAILABLE, cleanUsername, COUNTRY_REQUIRED, LEADERBOARD_UNAVAILABLE, readableError, USERNAME_RULE } from './errors.js';
import { hangarBuyLabel, hangarBuyReason, hudBlustLine, hudCrateLine, resultCrateLine, resultSplitNote } from './play-copy.js';

const $ = (id) => document.getElementById(id);
const save = sanitizeLoadout(loadSave());
writeSave(save);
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
  username: $('username-gate'),
  profile: $('profile'),
  wallet: $('wallet'),
  leaderboard: $('leaderboard'),
  tasks: $('tasks'),
  admin: $('admin'),
};

let walletView = { address: '', hasKey: false };
let claimNote = '';

let adminSession = false;
let pendingLevel = 1;
let lastLevel = 1;
let game;
let previewTick = 0;
let authMode = 'login';
let emailCodes = false;

function persist() { writeSave(save); }

function playSave() {
  return adminSession ? applyAdminUnlocks(save) : save;
}

function visiblePanel() {
  const ids = ['hangar', 'options', 'levels', 'result', 'confirm', 'username-gate', 'profile', 'wallet'];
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
  document.body.classList.toggle('combat-active', name === 'play');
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
    ui.username.classList.add('hidden');
    ui.profile.classList.add('hidden');
    ui.wallet.classList.add('hidden');
    ui.leaderboard.classList.add('hidden');
    ui.tasks.classList.add('hidden');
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
  drawFighter(ctx, save.selectedSkin, 44, 48, 0.875);
}

function populateCountrySelect() {
  const select = $('username-country');
  COUNTRIES.forEach((country) => {
    const option = document.createElement('option');
    option.value = country.code;
    option.textContent = `${countryFlag(country.code)} ${country.name}`;
    select.appendChild(option);
  });
}

function updateProfileStats() {
  const number = (value) => Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  $('pf-name').textContent = save.username || 'Pilot';
  $('pf-balance').textContent = number(save.claimableBlust);
  $('pf-chain').textContent = number(save.chainBalance);
  $('pf-earned').textContent = number(save.airdropEarned);
  $('pf-points').textContent = number(save.points);
  $('pf-levels').textContent = `${clearedLevels(save).length} / 100`;
  $('pf-x').textContent = save.xHandle ? `@${save.xHandle}` : 'Not added';
  $('pf-wallet').textContent = walletView.address || (canPlay() ? 'Creating wallet…' : 'Sign in to create a wallet.');
  const claimable = Number(save.claimableBlust) || 0;
  if (!CLAIM_OPEN) {
    $('pf-claim-status').textContent = 'Claiming is switched off for now. Your $BLUST is kept here and works in the hangar.';
  } else {
    $('pf-claim-status').textContent = claimable > 0
      ? `${formatTokens(claimable)} is ready to claim.`
      : (claimNote || 'Nothing to claim.');
  }
  $('btn-profile-claim').disabled = !CLAIM_OPEN || !(claimable > 0);
}

function updateProfileStatus() {
  updateProfileStats();
}

function refreshStats() {
  const claimable = Number(save.claimableBlust) || 0;
  $('stat-tokens').textContent = claimable > 0
    ? `${formatTokens(save.chainBalance)} · ${claimable.toFixed(2)} claimable`
    : formatTokens(save.chainBalance);
  $('stat-best').textContent = `Level ${save.highestCleared}`;
  $('btn-sound').textContent = save.sound ? 'Sound on' : 'Sound off';
  $('btn-sound-options').textContent = save.sound ? 'On' : 'Off';
  $('btn-music').textContent = save.music ? 'Music on' : 'Music off';
  $('btn-music-options').textContent = save.music ? 'On' : 'Off';
  $('btn-shake').textContent = save.settings.shake ? 'On' : 'Off';
  $('btn-fps').textContent = save.settings.showFps ? 'On' : 'Off';
  $('opt-graphics').value = save.settings.graphics;
  $('opt-difficulty').value = save.settings.difficulty;
  const themeLabel = save.settings.theme === 'dark' ? 'Dark' : 'Light';
  $('btn-theme').textContent = themeLabel;
  $('btn-theme-options').textContent = themeLabel;
  const checked = save.lastCheckIn === todayKey();
  const ended = campaignOver();
  $('checkin-status').textContent = checked
    ? `Checked in today. Streak ${save.checkInStreak} day${save.checkInStreak === 1 ? '' : 's'}.`
    : `Optional daily check-in adds ${CHECK_IN_REWARD.toFixed(2)} claimable $BLUST.`;
  if (ended) $('checkin-status').textContent = 'The campaign has ended.';
  $('btn-checkin').disabled = checked || ended;
  $('btn-checkin').textContent = checked || ended ? 'Done' : 'Check-in';
  if (canPlay()) {
    $('username-status').textContent = `Playing as ${save.username}.`;
    $('btn-username').textContent = save.username;
  } else {
    $('username-status').textContent = 'Sign in to play.';
    $('btn-username').textContent = 'Sign in';
  }
  updateProfileStatus();
  const adminOpen = adminSession;
  $('btn-admin').classList.toggle('hidden', !adminOpen);
  $('btn-admin').hidden = !adminOpen;
  drawMenuShip();
}

function canPlay() {
  return Boolean(save.sessionToken && cleanUsername(save.username) && cleanCountry(save.country));
}

async function savePlayerProfile() {
  const xHandle = cleanXHandle($('profile-x-handle').value);
  if (!xHandle) {
    throw new Error('Enter a valid X handle (1 to 15 letters, numbers, or underscores).');
  }
  if (save.sessionToken) {
    const result = await saveProfile(save.sessionToken, { xHandle });
    save.xHandle = cleanXHandle(result.player.xHandle) || xHandle;
  } else {
    save.xHandle = xHandle;
  }
  persist();
  refreshStats();
}

function requirePlay() {
  if (!canPlay()) {
    openGate();
    return false;
  }
  return true;
}

// Server calls run one at a time so a spend and a reward never overwrite each other.
let serverQueue = Promise.resolve();
function queued(task) {
  const next = serverQueue.then(task, task);
  serverQueue = next.catch(() => {});
  return next;
}

async function refreshChainBalance() {
  const address = walletView.address || checksumAddress(save.walletAddress);
  if (!address) {
    save.chainBalance = 0;
    save.testBalance = 0;
    persist();
    refreshStats();
    return 0;
  }
  try {
    const blust = await readBlustBalance(address);
    save.chainBalance = Number(Number(blust || 0).toFixed(2));
    save.testBalance = save.chainBalance;
    persist();
    refreshStats();
  } catch {
    /* keep the last known wallet balance */
  }
  return save.chainBalance;
}

// The server's numbers are the real ones.
function adoptServer(player) {
  if (!player) return;
  if (player.season && save.season !== player.season) resetProgress(save, player.season);
  const claimable = Number(player.claimableBlust ?? player.blustBalance) || 0;
  save.claimableBlust = Number(claimable.toFixed(2));
  save.serverBalance = save.claimableBlust;
  save.points = Number(player.points) || 0;
  save.airdropEarned = Number(player.airdropEarned) || 0;
  save.highestCleared = Number(player.highestCleared) || 0; // the server decides what is unlocked
  save.cleared = player.cleared || null;
  if (player.week) save.week = player.week;
  if (typeof player.lastCheckIn === 'string') save.lastCheckIn = player.lastCheckIn || null;
  if (player.checkInStreak != null) save.checkInStreak = Math.max(0, Math.floor(Number(player.checkInStreak) || 0));
  if (player.walletAddress) save.walletAddress = checksumAddress(player.walletAddress) || player.walletAddress;
  persist();
  refreshStats();
}

async function sendSpending() {
  if (!save.sessionToken || !cleanUsername(save.username)) return;
  const result = await saveProgress(save.sessionToken, { loadout: pickLoadout(save) });
  adoptServer(result.player);
}

function syncProgress() {
  return queued(sendSpending).catch((err) => {
    toast(readableError(err && err.message, 'Progress was not saved.'));
  });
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
    $('leaderboard-list').innerHTML = data.rows.map((row) => {
      const flag = countryFlag(row.country);
      const name = countryName(row.country);
      const country = flag
        ? `<span class="country-flag" role="img" aria-label="${name}" title="${name}">${flag}</span>`
        : '';
      return `<li class="board-row"><span>${row.rank}. ${country}${row.username}</span><span>${row.points}</span></li>`;
    }).join('');
  } catch (err) {
    const message = err && err.status === 503
      ? LEADERBOARD_UNAVAILABLE
      : readableError(err && err.message, LEADERBOARD_UNAVAILABLE);
    $('leaderboard-list').textContent = '';
    const row = document.createElement('li');
    row.className = 'board-row';
    row.textContent = message;
    $('leaderboard-list').appendChild(row);
  }
}

async function openAdmin() {
  if (!adminSession) {
    toast('Admin access denied.');
    show('menu');
    return;
  }
  show('admin');
  $('admin-error').textContent = '';
  $('admin-plan').textContent = weeklyPlanNote();
  $('admin-list').innerHTML = '';
  if (!save.sessionToken) {
    $('admin-error').textContent = ADMIN_UNAVAILABLE;
    return;
  }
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
        <label>Points <input name="points" type="number" min="0" value="${player.points || 0}" /></label>
        <label>$BLUST <input name="blustBalance" type="number" step="0.01" value="${Number(player.blustBalance || 0).toFixed(2)}" /></label>
        <label>Give extra $BLUST <input name="giveBlust" type="number" step="0.01" value="0" /></label>
        <label>Level progress <input name="highestCleared" type="number" min="0" max="100" value="${player.highestCleared || 0}" /></label>
        <label>Gmail <input value="${player.email || 'none'}" readonly /></label>
        <label>New password <input name="newPassword" type="text" minlength="8" autocomplete="off" placeholder="leave empty to keep" /></label>
        <label>Wallet <input value="${player.walletAddress || 'none'}" readonly /></label>
        <label>Last login <input name="lastLogin" value="${player.lastLogin || ''}" /></label>
        <p class="muted">Planned weekly share: ${Number(player.plannedWeekly || 0).toFixed(2)} $BLUST. Not paid.</p>
        ${player.flags ? `<p class="muted">Flagged ${player.flags} times: ${player.lastFlag}</p>` : ''}
        <button class="primary" type="submit">Save player</button>
      `;
      card.addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(card);
        try {
          await patchAdminPlayer(save.sessionToken, player.username, {
            username: String(form.get('username') || ''),
            points: Number(form.get('points')),
            // Only send the balance if it was edited, so a save never undoes recent earnings.
            blustBalance: Number(form.get('blustBalance')) === Number(Number(player.blustBalance || 0).toFixed(2)) ? undefined : Number(form.get('blustBalance')),
            giveBlust: Number(form.get('giveBlust')) || undefined,
            highestCleared: Number(form.get('highestCleared')),
            lastLogin: String(form.get('lastLogin') || ''),
            newPassword: String(form.get('newPassword') || '') || undefined,
          });
          toast('Player saved.');
          openAdmin();
        } catch (err) {
          $('admin-error').textContent = readableError(err && err.message, 'Could not save player.');
        }
      });
      $('admin-list').appendChild(card);
    });
  } catch (err) {
    $('admin-error').textContent = err && err.status === 503
      ? ADMIN_UNAVAILABLE
      : err && (err.status === 403 || err.status === 401)
        ? 'Admin access denied.'
        : readableError(err && err.message, 'Admin panel unavailable.');
  }
}

function applyTheme() {
  const theme = save.settings.theme === 'dark' ? 'dark' : 'light';
  save.settings.theme = theme;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#05060f' : '#0a1f3a');
}

function applySettings() {
  sfx.setEnabled(save.sound);
  music.setEnabled(save.music !== false);
  applyTheme();
  game.setSettings(save.settings);
  persist();
  refreshStats();
}

function toggleTheme() {
  save.settings.theme = save.settings.theme === 'dark' ? 'light' : 'dark';
  applySettings();
  sfx.ui();
}

function renderLevels() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  $('airdrop-pool').textContent = AIRDROP_POOL.toLocaleString('en-US');
  $('airdrop-earned').textContent = weekState(save).levels.toFixed(2);
  $('level-board-note').textContent = `Play is free. Game balances use $BLUST on Base Sepolia. Kills and the final boss earn it.`;
  const accents = ['#4dffa6', '#ffc14d', '#3fd8ff', '#bfe9ff', '#7dff5c', '#a9b8ff', '#ff8a5c', '#ff5f4d', '#ff4fd8', '#a98bff'];
  const done_ = new Set(clearedLevels(save));
  const next = Math.min(100, save.highestCleared + 1);
  let current = null;
  for (let sector = 0; sector < 10; sector += 1) {
    const band = document.createElement('section');
    band.className = 'sortie-band';
    band.style.setProperty('--sector', accents[sector]);
    const from = sector * 10 + 1;
    const to = from + 9;
    const done = [...done_].filter((n) => n >= from && n < from + 10).length;
    const head = document.createElement('div');
    head.className = 'sortie-label';
    head.innerHTML = `<span>Sector ${String(sector + 1).padStart(2, '0')}</span><strong>Levels ${from}–${from + 9}</strong><em>${done}/10</em><i style="--done:${done * 10}%"></i>`;
    const row = document.createElement('div');
    row.className = 'sortie-row';
    for (let i = from; i <= to; i += 1) {
      const btn = document.createElement('button');
      const unlocked = TEST_MODE || adminSession || i === 1 || i <= save.highestCleared + 1;
      const cfg = levelConfig(i);
      const state = done_.has(i) ? 'Cleared' : unlocked ? 'Ready' : 'Locked';
      const mark = state === 'Cleared' ? '✓ clear' : state === 'Ready' ? '▶ play' : '🔒';
      btn.type = 'button';
      btn.disabled = !unlocked;
      btn.setAttribute('aria-label', `Level ${i}, ${state}, ${cfg.giftBudget.toFixed(2)} $BLUST`);
      btn.title = `${cfg.giftBudget.toFixed(2)} $BLUST`;
      btn.innerHTML = `<span class="level-index">${String(i).padStart(2, '0')}</span><span class="level-state">${mark}</span><span class="level-reward">${done_.has(i) ? 'Done' : `${Math.round(cfg.giftBudget)} $B`}</span>`;
      if (done_.has(i)) btn.classList.add('cleared');
      if (unlocked && !done_.has(i)) btn.classList.add('ready');
      if (!unlocked) btn.classList.add('locked');
      if (i === next) {
        btn.classList.add('current');
        current = btn;
      }
      btn.addEventListener('click', () => askStart(i));
      row.appendChild(btn);
    }
    band.append(head, row);
    grid.appendChild(band);
  }
  // Open the ladder at the next level to play, once the screen is visible.
  if (current && next > 10) requestAnimationFrame(() => current.scrollIntoView({ block: 'center' }));
}

async function claimFromServer(id) {
  if (!save.sessionToken) {
    toast('Rewards need the online server. Please sign in again.');
    return false;
  }
  try {
    await queued(async () => {
      await sendSpending();
      const result = await claimReward(save.sessionToken, id);
      adoptServer(result.player);
      toast(`+${result.reward} claimable $BLUST`);
    });
    sfx.checkin();
    return true;
  } catch (err) {
    toast(readableError(err && err.message, 'Reward was not added.'));
    return false;
  }
}

function renderTasks() {
  const list = $('task-list');
  list.innerHTML = '';
  const week = weekState(save);
  const open = !campaignOver();
  WEEKLY_TASKS.forEach((task) => {
    const claimed = week.claimed.includes(task.id);
    const progress = Math.min(task.goal, week[task.stat]);
    const ready = open && progress >= task.goal;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div><strong>${task.name}</strong><small>${progress} / ${task.goal}</small><small class="gate">${task.reward} $BLUST</small></div>`;
    const button = document.createElement('button');
    button.textContent = weeklyTaskButtonLabel(task, week, !open);
    button.disabled = claimed || !ready;
    button.addEventListener('click', async () => {
      button.disabled = true;
      if (await claimFromServer(task.id)) renderTasks();
      else button.disabled = false;
    });
    card.appendChild(button);
    list.appendChild(card);
  });
  $('task-note').textContent = campaignOver()
    ? 'The campaign has ended.'
    : `Week ${week.n} of ${CAMPAIGN_WEEKS}. Tasks reset Monday 00:00 UTC. Daily check-in adds ${CHECK_IN_REWARD} $BLUST.`;
}

function drawHangarPreview() {
  drawHangarScene($('hangar-preview'), playSave(), save.selectedSkin, save.equippedFire, previewTick);
}

const one = (value) => Number(value.toFixed(1));

function renderHangarStats() {
  const stats = loadoutStats(playSave(), save.equippedFire, save.selectedSkin);
  const rows = [
    ['Total damage / sec', one(stats.dps)],
    ['Main gun damage / hit', one(stats.fire.perHit)],
    ['Volleys / sec', one(stats.fire.rate)],
    ['Speed', `${stats.speed}%`],
    ['Hull', stats.hull],
    ['Shield hits', stats.shield],
    ['SAM drones / sec', one(stats.sam.dps)],
    ['Wingmen / sec', one(stats.wing)],
  ];
  $('hangar-stats').innerHTML = rows.map(([label, value]) => `<div><span>${label}</span><b>${value}</b></div>`).join('');
}

function skinNumbers(skin) {
  return `Damage ×${skin.damage.toFixed(2)} · Speed ${Math.round(skin.speed * 100)}% · Hull ${5 + skin.hull}`;
}

function fireNumbers(mode, level, loadout) {
  const at = (tier) => fireStats(mode.id, tier, loadout.abilities.rapid || 0, save.selectedSkin);
  const now = at(Math.max(1, level));
  const next = mode.id !== 'forward' && level > 0 && level < mode.max ? ` · next tier ${one(at(level + 1).dps)}` : '';
  return `${one(now.perHit)} damage × ${now.hits} · ${one(now.rate)} volleys/s · ${one(now.dps)} damage/s${next}`;
}

function abilityNumbers(id, level, max) {
  const value = (n) => {
    if (id === 'rapid') return `+${Math.round(n * RAPID_BONUS * 100)}% fire rate`;
    if (id === 'aegis') return `${n} shield hits`;
    if (id === 'magnet') return `${70 + n * 36} pull range`;
    if (id === 'hull') return `+${n * 2} hull`;
    if (id === 'afterburn') return `${Math.round(((18 + n * 4.5) / 18) * 100)}% speed`;
    if (id === 'repair') return `${n} repairs (50% hull each)`;
    const sam = samStats(n);
    return `${sam.damage} damage × ${sam.shots * 2} missiles · ${one(sam.dps)} damage/s`;
  };
  return level < max ? `Now: ${value(level)} → next: ${value(level + 1)}` : `Now: ${value(level)}`;
}

function canBuy(cost, gate) {
  return (TEST_MODE || save.highestCleared >= gate) && (save.claimableBlust >= cost || save.chainBalance >= cost);
}

function paintHangarBuy(btn, cost, gate, { owned = false, maxed = false, keepPrice = false } = {}) {
  btn.textContent = hangarBuyLabel(save, cost, gate, { owned, maxed, keepPrice });
  btn.disabled = owned || maxed || !canBuy(cost, gate);
  const reason = owned || maxed ? '' : hangarBuyReason(save, cost, gate);
  const named = keepPrice && reason ? `${Number(cost).toFixed(2)} $BLUST. ${reason}` : reason;
  btn.title = named;
  if (named) btn.setAttribute('aria-label', named);
  else btn.removeAttribute('aria-label');
}

function loadoutWith(update) {
  const next = pickLoadout(save);
  update(next);
  return next;
}

async function spendTokens(cost, loadout) {
  if (!save.sessionToken) throw new Error('Sign in before spending $BLUST.');
  // Earned $BLUST pays first: it works on any device and needs no test ETH.
  if (save.claimableBlust >= cost) {
    const bought = await queued(() => spendBlust(save.sessionToken, { source: 'claimable', amount: cost, loadout: loadout || pickLoadout(save) }));
    adoptServer(bought.player);
    return;
  }
  await ensurePlayerWallet();
  const info = deploymentInfo();
  if (!info.deployer) throw new Error('The game treasury address is missing.');
  toast('Sending $BLUST to the hangar…');
  const txHash = await sendBlust(save.username, info.deployer, cost);
  const result = await spendBlust(save.sessionToken, { txHash, amount: cost, loadout: loadout || pickLoadout(save) });
  if (result.chainBalance != null) {
    save.chainBalance = Number(Number(result.chainBalance).toFixed(2));
    save.testBalance = save.chainBalance;
  }
  adoptServer(result.player);
  await refreshChainBalance();
}

function renderHangar() {
  const loadout = playSave();
  const equipped = skinById(save.selectedSkin);
  const fire = fireModeById(save.equippedFire);
  const fireTier = fire.id === 'forward' ? 0 : (loadout.fireModes[fire.id] || 0);
  $('hangar-skin-name').textContent = `Equipped: ${equipped.name}`;
  $('hangar-fire-name').textContent = fireTier ? `Fire mode: ${fire.name} ${fireTier}/${fire.max}` : `Fire mode: ${fire.name}`;
  drawHangarPreview();
  renderHangarStats();
  const skins = $('skin-list');
  skins.innerHTML = '';
  SKINS.forEach((skin) => {
    const owned = loadout.unlockedSkins.includes(skin.id);
    const card = document.createElement('div');
    card.className = 'card';
    const swatch = document.createElement('canvas');
    swatch.className = 'swatch';
    drawSkinIcon(swatch, skin.id);
    const info = document.createElement('div');
    info.innerHTML = `<strong>${skin.name}</strong><small>${skin.blurb}</small><small class="num">${skinNumbers(skin)}</small>`;
    const btn = document.createElement('button');
    if (!owned) {
      paintHangarBuy(btn, skin.cost, skin.unlockLevel, { keepPrice: true });
      btn.addEventListener('click', async () => {
        if (!canBuy(skin.cost, skin.unlockLevel)) return;
        btn.disabled = true;
        try {
          await spendTokens(skin.cost, loadoutWith((next) => {
            next.unlockedSkins = [...new Set([...next.unlockedSkins, skin.id])];
            next.selectedSkin = skin.id;
          }));
          save.unlockedSkins.push(skin.id);
          save.selectedSkin = skin.id;
          persist();
          sfx.ui();
          renderHangar();
          refreshStats();
          toast(`${skin.name} unlocked`);
        } catch (err) {
          toast(readableError(err && err.message, 'The hangar purchase failed.'));
          renderHangar();
        }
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
    const level = mode.id === 'forward' ? 0 : (loadout.fireModes[mode.id] || 0);
    const card = document.createElement('div');
    card.className = 'card';
    const cost = nextCost(mode, level);
    const gate = nextGate(mode, level);
    const tierText = mode.id === 'forward' ? 'Starter' : `${level}/${mode.max}`;
    const gateNote = cost != null ? `<small class="gate">${Number(cost).toFixed(2)} $BLUST</small>` : '';
    card.innerHTML = `<div><strong>${mode.name} ${tierText}</strong><small>${mode.blurb}</small><small class="num">${fireNumbers(mode, level, loadout)}</small>${gateNote}</div>`;
    const actions = document.createElement('div');
    actions.className = 'card-actions';
    if (mode.id !== 'forward' && level < mode.max) {
      const buy = document.createElement('button');
      paintHangarBuy(buy, cost, gate);
      buy.addEventListener('click', async () => {
        if (!canBuy(cost, gate)) return;
        buy.disabled = true;
        try {
          await spendTokens(cost, loadoutWith((next) => {
            next.fireModes = { ...next.fireModes, [mode.id]: level + 1 };
            next.equippedFire = mode.id;
          }));
          save.fireModes[mode.id] = level + 1;
          save.equippedFire = mode.id;
          persist();
          sfx.ui();
          renderHangar();
          refreshStats();
          toast(`${mode.name} upgraded`);
        } catch (err) {
          toast(readableError(err && err.message, 'The hangar purchase failed.'));
          renderHangar();
        }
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
    const level = loadout.abilities[ab.id] || 0;
    const card = document.createElement('div');
    card.className = 'card';
    const cost = nextCost(ab, level);
    const gate = nextGate(ab, level);
    const gateNote = cost != null ? `<small class="gate">${Number(cost).toFixed(2)} $BLUST</small>` : '';
    card.innerHTML = `<div><strong>${ab.name} ${level}/${ab.max}</strong><small>${ab.blurb}</small><small class="num">${abilityNumbers(ab.id, level, ab.max)}</small>${gateNote}</div>`;
    const btn = document.createElement('button');
    paintHangarBuy(btn, cost, gate, { maxed: level >= ab.max });
    btn.addEventListener('click', async () => {
      if ((save.abilities[ab.id] || 0) >= ab.max || !canBuy(cost, gate)) return;
      btn.disabled = true;
      try {
        await spendTokens(cost, loadoutWith((next) => {
          next.abilities = { ...next.abilities, [ab.id]: level + 1 };
        }));
        save.abilities[ab.id] = level + 1;
        persist();
        sfx.ui();
        renderHangar();
        refreshStats();
        toast(`${ab.name} upgraded`);
      } catch (err) {
        toast(readableError(err && err.message, 'The hangar purchase failed.'));
        renderHangar();
      }
    });
    card.appendChild(btn);
    abilities.appendChild(card);
  });

  const wingmen = $('wingman-list');
  wingmen.innerHTML = '';
  const wingmanCard = document.createElement('div');
  wingmanCard.className = 'card';
  const wingmanInfo = document.createElement('div');
  wingmanInfo.innerHTML = `<strong>Wingman pair ${save.wingmen ? '· Owned' : ''}</strong><small>Two escort fighters fly beside your jet: ${WINGMAN_DAMAGE} damage each, ${one((2 * WINGMAN_DAMAGE) / WINGMAN_INTERVAL)} damage/s. One-time unlock · ${WINGMEN_COST.toFixed(2)} $BLUST.</small>`;
  const wingmanButton = document.createElement('button');
  paintHangarBuy(wingmanButton, WINGMEN_COST, 0, { owned: save.wingmen });
  wingmanButton.addEventListener('click', async () => {
    if (save.wingmen || !canBuy(WINGMEN_COST, 0)) return;
    wingmanButton.disabled = true;
    try {
      await spendTokens(WINGMEN_COST, loadoutWith((next) => { next.wingmen = true; }));
      save.wingmen = true;
      persist();
      sfx.ui();
      renderHangar();
      refreshStats();
      toast('Wingman pair unlocked with $BLUST.');
    } catch (err) {
      toast(readableError(err && err.message, 'The hangar purchase failed.'));
      renderHangar();
    }
  });
  wingmanCard.append(wingmanInfo, wingmanButton);
  wingmen.appendChild(wingmanCard);

  const quantumCard = document.createElement('div');
  quantumCard.className = 'card';
  const quantumInfo = document.createElement('div');
  quantumInfo.innerHTML = `<strong>Quantum fire ${save.quantum ? '· Owned' : ''}</strong><small>Ready 10 seconds into a level, then 3× damage and 2.5× fire rate for 3 seconds. Recharges in 10 seconds. One-time unlock · ${QUANTUM_COST.toFixed(2)} $BLUST.</small>`;
  const quantumBuy = document.createElement('button');
  paintHangarBuy(quantumBuy, QUANTUM_COST, 0, { owned: save.quantum });
  quantumBuy.addEventListener('click', async () => {
    if (save.quantum || !canBuy(QUANTUM_COST, 0)) return;
    quantumBuy.disabled = true;
    try {
      await spendTokens(QUANTUM_COST, loadoutWith((next) => { next.quantum = true; }));
      save.quantum = true;
      persist();
      sfx.ui();
      renderHangar();
      refreshStats();
      toast('Quantum fire unlocked with $BLUST.');
    } catch (err) {
      toast(readableError(err && err.message, 'The hangar purchase failed.'));
      renderHangar();
    }
  });
  quantumCard.append(quantumInfo, quantumBuy);
  wingmen.appendChild(quantumCard);

  const allyCard = document.createElement('div');
  allyCard.className = 'card';
  const allyInfo = document.createElement('div');
  allyInfo.innerHTML = `<strong>Ally reinforcement ${save.allies ? '· Owned' : ''}</strong><small>3 planes fire SAM missiles for 3 seconds, ${ALLY_DAMAGE} damage each (${Math.round((3 * ALLY_DAMAGE) / ALLY_INTERVAL)} damage/s). 15 second cooldown. One-time unlock · ${ALLY_COST.toFixed(2)} $BLUST.</small>`;
  const allyBuy = document.createElement('button');
  paintHangarBuy(allyBuy, ALLY_COST, 0, { owned: save.allies });
  allyBuy.addEventListener('click', async () => {
    if (save.allies || !canBuy(ALLY_COST, 0)) return;
    allyBuy.disabled = true;
    try {
      await spendTokens(ALLY_COST, loadoutWith((next) => { next.allies = true; }));
      save.allies = true;
      persist();
      sfx.ui();
      renderHangar();
      refreshStats();
      toast('Ally reinforcement unlocked with $BLUST.');
    } catch (err) {
      toast(readableError(err && err.message, 'The hangar purchase failed.'));
      renderHangar();
    }
  });
  allyCard.append(allyInfo, allyBuy);
  wingmen.appendChild(allyCard);
}

function askStart(level) {
  if (!TEST_MODE && !adminSession && level !== 1 && level > save.highestCleared + 1) return;
  pendingLevel = level;
  const cfg = levelConfig(level);
  $('confirm-title').textContent = `Launch level ${level}`;
  $('confirm-body').textContent = `Starting this level is free. Kills and the final boss can earn $BLUST, up to ${formatTokens(cfg.giftBudget)}. Base Sepolia testnet only.`;
  $('btn-confirm-yes').textContent = 'Start';
  $('btn-confirm-yes').disabled = false;
  ui.confirm.classList.remove('hidden');
}

let currentRun = Promise.resolve('');

function startLevel(level) {
  lastLevel = level;
  currentRun = save.sessionToken
    ? queued(async () => {
      await sendSpending();
      const start = () => startRunOnServer(save.sessionToken, level);
      // One more try if the connection dropped (no status means the server never answered).
      const run = await start().catch(async (err) => {
        if (err && err.status) throw err;
        await new Promise((done) => setTimeout(done, 1500));
        return start();
      });
      return run.runId;
    }).catch((err) => {
      if (err && err.status === 401) signedOut();
      return { error: readableError(err && err.message, 'the server was not reached.') };
    })
    : Promise.resolve('');
  show('play');
  $('btn-pause').textContent = '❚❚';
  $('btn-pause-exit').classList.add('hidden');
  $('pause-menu').classList.add('hidden');
  game.startLevel(level, JSON.parse(JSON.stringify(playSave())));
}

function refreshPauseMenu() {
  $('pause-fps-limit').value = String(save.settings.fpsLimit ?? 60);
  $('pause-graphics').value = save.settings.graphics;
  $('btn-pause-music').textContent = `Music: ${save.music ? 'On' : 'Off'}`;
  $('btn-pause-sound').textContent = `Sound: ${save.sound ? 'On' : 'Off'}`;
  $('btn-pause-fps').textContent = `Show FPS: ${save.settings.showFps ? 'On' : 'Off'}`;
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

const AUTH_TITLES = { login: 'Sign in', signup: 'Create account', reset: 'Reset password' };

function setAuthMode(mode) {
  authMode = mode;
  const show_ = (id, on) => $(id).classList.toggle('hidden', !on);
  $('auth-title').textContent = AUTH_TITLES[mode];
  show_('f-username', mode !== 'reset');
  $('username-label').textContent = mode === 'login' ? 'Username or Gmail' : 'Username';
  $('username-input').maxLength = mode === 'login' ? 80 : 16;
  show_('f-email', mode !== 'login');
  show_('f-code', mode !== 'login' && emailCodes);
  show_('f-country', mode === 'signup');
  $('password-label').textContent = mode === 'login' ? 'Password' : 'New password (8+ characters)';
  $('password-input').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  $('btn-username-save').textContent = mode === 'reset' ? 'Save new password' : AUTH_TITLES[mode];
  $('btn-auth-switch').textContent = mode === 'login' ? 'Create an account' : 'I already have an account';
  show_('btn-auth-forgot', mode === 'login' && emailCodes);
  $('username-error').textContent = '';
}

function openGate(mode = 'login') {
  ['username-input', 'email-input', 'code-input', 'password-input'].forEach((id) => { $(id).value = ''; });
  setAuthMode(mode);
  show('username');
}

// Brings the signed-in account onto this device.
function enterAccount(result) {
  const player = result.player;
  if (String(save.username || '').toLowerCase() !== player.username.toLowerCase()) switchAccount(save, player.username, false);
  save.username = player.username;
  save.country = cleanCountry(player.country);
  save.xHandle = cleanXHandle(player.xHandle);
  save.sessionToken = result.token;
  save.serverBalance = null;
  adminSession = Boolean(result.admin) && isAdminUsername(save.username);
  adoptServer(player);
  mergeLoadout(save, player.loadout);
  sanitizeLoadout(save);
  persist();
  refreshStats();
  queued(() => ensurePlayerWallet().then(() => refreshChainBalance())).catch(() => {});
}

async function ensurePlayerWallet() {
  if (!canPlay()) {
    walletView = { address: '', hasKey: false };
    return walletView;
  }
  const registered = checksumAddress(save.walletAddress);
  const local = loadDeviceWallet(save.username);
  if (registered) {
    const match = Boolean(local && local.address.toLowerCase() === registered.toLowerCase());
    walletView = { address: registered, hasKey: match };
    refreshStats();
    return walletView;
  }
  const created = local || ensureDeviceWallet(save.username);
  walletView = { address: created.address, hasKey: true };
  refreshStats();
  if (!save.sessionToken) return walletView;
  const result = await saveWallet(save.sessionToken, created.address);
  const next = checksumAddress(result.walletAddress || result.player?.walletAddress) || created.address;
  save.walletAddress = next;
  const match = next.toLowerCase() === created.address.toLowerCase();
  walletView = { address: next, hasKey: match };
  persist();
  refreshStats();
  return walletView;
}

async function renderWallet() {
  $('wallet-game-balance').textContent = formatTokens(save.claimableBlust);
  $('wallet-chain-balance').textContent = '—';
  $('wallet-eth-balance').textContent = '—';
  const info = deploymentInfo();
  if (info.deployed) {
    $('wallet-token-status').textContent = 'BLUST is live on Base Sepolia. Total supply 1,000,000,000.';
    $('wallet-token-address').textContent = info.address;
    $('wallet-token-link').href = basescanTokenUrl(info.address);
    $('wallet-token-link').classList.remove('hidden');
  } else {
    $('wallet-token-status').textContent = 'BLUST is the Base Sepolia game currency. Total supply 1,000,000,000. The live contract deploy is waiting on a Base Sepolia wallet with test ETH.';
    $('wallet-token-address').textContent = 'Contract ready. Not deployed yet.';
    $('wallet-token-link').classList.add('hidden');
  }
  if (!canPlay()) {
    $('wallet-address').textContent = 'Sign in to create a wallet.';
    $('wallet-key-status').textContent = 'The private key is stored only on this device.';
    $('wallet-explorer').classList.add('hidden');
    return;
  }
  try {
    await ensurePlayerWallet();
  } catch (err) {
    toast(readableError(err && err.message, 'Wallet address was not saved.'));
  }
  const address = walletView.address;
  $('wallet-address').textContent = address || 'Wallet unavailable.';
  $('wallet-key-status').textContent = walletView.hasKey
    ? 'The private key is stored only on this device and is never sent to the server.'
    : 'This device does not hold the private key. Sign in on the device that created this wallet.';
  if (address) {
    $('wallet-explorer').href = basescanAddressUrl(address);
    $('wallet-explorer').classList.remove('hidden');
  } else {
    $('wallet-explorer').classList.add('hidden');
  }
  if (!address) return;
  try {
    const [eth, blust] = await Promise.all([
      readEthBalance(address),
      info.deployed ? readBlustBalance(address) : Promise.resolve(null),
    ]);
    if (eth != null) $('wallet-eth-balance').textContent = `${Number(eth).toFixed(6)} ETH`;
    if (info.deployed && blust != null) {
      save.chainBalance = Number(Number(blust).toFixed(2));
      save.testBalance = save.chainBalance;
      persist();
      refreshStats();
    }
    $('wallet-chain-balance').textContent = info.deployed && blust != null
      ? `${Number(blust).toLocaleString('en-US', { maximumFractionDigits: 4 })} $BLUST`
      : 'Waiting for deploy';
  } catch {
    $('wallet-eth-balance').textContent = 'Unavailable';
    $('wallet-chain-balance').textContent = info.deployed ? 'Unavailable' : 'Waiting for deploy';
  }
}

async function openWallet() {
  if (!requirePlay()) return;
  show('wallet');
  await renderWallet();
}

async function openProfile() {
  $('profile-x-handle').value = save.xHandle ? `@${save.xHandle}` : '';
  $('profile-error').textContent = '';
  updateProfileStatus();
  show('profile');
  try {
    await ensurePlayerWallet();
    await refreshChainBalance();
  } catch (err) {
    $('profile-error').textContent = readableError(err && err.message, 'Wallet balances could not be refreshed.');
  }
  updateProfileStatus();
}

async function claimProfileBlust() {
  $('profile-error').textContent = '';
  if (!requirePlay()) return;
  const button = $('btn-profile-claim');
  button.disabled = true;
  try {
    await ensurePlayerWallet();
    const result = await claimBlust(save.sessionToken);
    adoptServer(result.player);
    await refreshChainBalance();
    claimNote = `Claimed ${formatTokens(result.amount)}. Transaction ${result.txHash}.`;
    toast(`Claimed ${formatTokens(result.amount)}.`);
  } catch (err) {
    const message = readableError(err && err.message, 'The $BLUST claim failed.');
    $('profile-error').textContent = message;
    toast(message);
  }
  updateProfileStatus();
}

async function receiveProfileBlust() {
  $('profile-error').textContent = '';
  try {
    await ensurePlayerWallet();
    const address = walletView.address;
    if (!address) throw new Error('Create a wallet before receiving $BLUST.');
    try {
      await navigator.clipboard.writeText(address);
      toast('Receive address copied.');
    } catch {
      toast(address);
    }
    $('pf-wallet').textContent = address;
  } catch (err) {
    $('profile-error').textContent = readableError(err && err.message, 'The receive address is unavailable.');
  }
}

async function sendProfileBlust() {
  $('profile-error').textContent = '';
  if (!requirePlay()) return;
  const button = $('btn-profile-send');
  button.disabled = true;
  try {
    await ensurePlayerWallet();
    const to = checksumAddress($('profile-send-to').value);
    const amount = Number($('profile-send-amount').value);
    if (!to) throw new Error('Enter a valid Base Sepolia address.');
    if (!(amount > 0)) throw new Error('Enter a $BLUST amount greater than zero.');
    toast('Sending $BLUST…');
    const txHash = await sendBlust(save.username, to, amount);
    await refreshChainBalance();
    $('profile-send-amount').value = '';
    toast(`Sent ${formatTokens(amount)}.`);
    $('profile-error').textContent = `Sent ${formatTokens(amount)}. Transaction ${txHash}.`;
  } catch (err) {
    const message = readableError(err && err.message, 'The $BLUST transfer failed.');
    $('profile-error').textContent = message;
    toast(message);
  }
  button.disabled = false;
  updateProfileStatus();
}

async function submitAuth() {
  const name = $('username-input').value.trim();
  const email = $('email-input').value.trim();
  const code = $('code-input').value.trim();
  const password = $('password-input').value;
  const country = cleanCountry($('username-country').value);
  if (authMode !== 'reset' && !(authMode === 'login' ? name : cleanUsername(name))) throw new Error(authMode === 'login' ? 'Enter your username or Gmail.' : USERNAME_RULE);
  if (authMode === 'signup' && !country) throw new Error(COUNTRY_REQUIRED);
  if (authMode === 'signup' && !email) throw new Error('Enter a Gmail address.');
  if (!password) throw new Error('Enter your password.');
  const body = authMode === 'login' ? { login: name, password, country: save.country }
    : authMode === 'signup' ? { username: name, email, code, password, country }
      : { email, code, password };
  enterAccount(await authCall(authMode, body));
  await sendSpending().catch(() => {});
}

async function sendEmailCode() {
  const button = $('btn-send-code');
  button.disabled = true;
  $('username-error').textContent = 'Sending…';
  try {
    await authCall('code', { email: $('email-input').value, purpose: authMode === 'reset' ? 'reset' : 'signup' });
    $('username-error').textContent = 'Code sent. Check your Gmail, including spam.';
  } catch (err) {
    $('username-error').textContent = readableError(err && err.message, 'Could not send the code.');
  }
  button.disabled = false;
}

async function signOut() {
  await sendSpending().catch(() => {}); // anything unsent stays stored with the account
  switchAccount(save, '', false);
  adminSession = false;
  persist();
  walletView = { address: '', hasKey: false };
  refreshStats();
  openGate();
  toast('Signed out.');
}

function signedOut() {
  save.sessionToken = '';
  persist();
  toast('You are signed out. Please sign in again.');
}

async function restoreSession() {
  if (!save.sessionToken) return;
  try {
    const me = await fetchMe(save.sessionToken);
    if (cleanUsername(me.player && me.player.username)) save.username = me.player.username;
    save.country = cleanCountry(me.player && me.player.country) || save.country;
    save.xHandle = cleanXHandle(me.player && me.player.xHandle);
    adminSession = Boolean(me.admin) && isAdminUsername(save.username);
    adoptServer(me.player);
    mergeLoadout(save, me.player && me.player.loadout, false);
    sanitizeLoadout(save);
    persist();
    refreshStats();
    if (canPlay()) {
      queued(() => ensurePlayerWallet().then(() => refreshChainBalance())).catch(() => {});
      show('menu');
    } else openGate();
  } catch (err) {
    // Only the server saying the login is invalid signs you out. A weak signal keeps it.
    adminSession = false;
    if (err && err.status === 401) signedOut();
    persist();
    refreshStats();
    if (!canPlay()) openGate();
  }
}

function bind() {
  document.body.addEventListener('pointerdown', unlockAudio, { once: false });
  $('btn-checkin').addEventListener('click', async () => {
    unlockAudio();
    if (!requirePlay()) return;
    if (save.lastCheckIn === todayKey() || campaignOver()) return;
    if (await claimFromServer('checkin')) {
      save.lastCheckIn = todayKey();
      persist();
      refreshStats();
    }
  });
  $('btn-play').addEventListener('click', () => {
    sfx.ui();
    if (!requirePlay()) return;
    renderLevels();
    show('levels');
  });
  $('btn-hangar').addEventListener('click', async () => {
    sfx.ui();
    if (!requirePlay()) return;
    await refreshChainBalance();
    renderHangar();
    show('hangar');
  });
  $('btn-tasks').addEventListener('click', () => {
    sfx.ui();
    if (!requirePlay()) return;
    renderTasks();
    show('tasks');
  });
  $('btn-tasks-back').addEventListener('click', () => show('menu'));
  $('btn-leaderboard').addEventListener('click', () => { sfx.ui(); openLeaderboard(); });
  $('btn-leaderboard-back').addEventListener('click', () => show('menu'));
  $('btn-wallet').addEventListener('click', () => { sfx.ui(); openWallet(); });
  $('btn-wallet-back').addEventListener('click', () => show('menu'));
  $('btn-profile-wallet').addEventListener('click', () => { sfx.ui(); openWallet(); });
  $('btn-wallet-copy').addEventListener('click', async () => {
    const address = walletView.address;
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      toast('Address copied.');
    } catch {
      toast(address);
    }
  });
  $('btn-admin').addEventListener('click', () => { sfx.ui(); openAdmin(); });
  $('btn-admin-back').addEventListener('click', () => show('menu'));
  $('btn-username').addEventListener('click', () => {
    sfx.ui();
    if (canPlay()) openProfile();
    else openGate();
  });
  $('auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    $('username-error').textContent = '';
    $('btn-username-save').disabled = true;
    try {
      await queued(() => submitAuth());
      $('password-input').value = '';
      show('menu');
      toast(`Signed in as ${save.username}`);
      queued(() => ensurePlayerWallet().then(() => refreshChainBalance())).catch(() => {});
    } catch (err) {
      $('username-error').textContent = readableError(err && err.message, 'Could not sign in.');
    }
    $('btn-username-save').disabled = false;
  });
  $('btn-auth-switch').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'signup' : 'login'));
  $('btn-auth-forgot').addEventListener('click', () => setAuthMode('reset'));
  $('btn-send-code').addEventListener('click', () => sendEmailCode());
  $('btn-profile').addEventListener('click', () => {
    sfx.ui();
    if (!requirePlay()) return;
    openProfile();
  });
  $('btn-profile-back').addEventListener('click', () => show('menu'));
  $('btn-profile-claim').addEventListener('click', () => queued(() => claimProfileBlust()));
  $('btn-profile-receive').addEventListener('click', () => receiveProfileBlust());
  $('btn-profile-send').addEventListener('click', () => queued(() => sendProfileBlust()));
  $('btn-signout').addEventListener('click', () => queued(() => signOut()));
  $('btn-profile-save').addEventListener('click', async () => {
    $('profile-error').textContent = '';
    try {
      await savePlayerProfile();
      toast('Player profile saved.');
    } catch (err) {
      $('profile-error').textContent = readableError(err && err.message, 'Could not save the profile.');
    }
  });
  $('profile-x-handle').addEventListener('input', () => {
    $('profile-error').textContent = '';
  });
  $('btn-options').addEventListener('click', () => { sfx.ui(); refreshStats(); show('options'); });
  $('btn-levels-back').addEventListener('click', () => show('menu'));
  $('btn-hangar-back').addEventListener('click', () => show('menu'));
  $('btn-options-back').addEventListener('click', () => show('menu'));
  $('btn-sound').addEventListener('click', toggleSound);
  $('btn-sound-options').addEventListener('click', toggleSound);
  $('btn-music').addEventListener('click', toggleMusic);
  $('btn-music-options').addEventListener('click', toggleMusic);
  $('btn-theme').addEventListener('click', toggleTheme);
  $('btn-theme-options').addEventListener('click', toggleTheme);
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
  $('btn-confirm-no').addEventListener('click', () => {
    ui.confirm.classList.add('hidden');
  });
  $('btn-confirm-yes').addEventListener('click', () => {
    if (!requirePlay()) {
      ui.confirm.classList.add('hidden');
      return;
    }
    ui.confirm.classList.add('hidden');
    startLevel(pendingLevel);
  });
  $('btn-pause').addEventListener('click', () => {
    const paused = game.togglePause();
    $('btn-pause').textContent = paused ? '▶' : '❚❚';
    $('btn-pause-exit').classList.add('hidden');
    $('pause-menu').classList.toggle('hidden', !paused);
    if (paused) refreshPauseMenu();
  });
  $('btn-pause-resume').addEventListener('click', () => {
    if (!game.paused) return;
    game.togglePause();
    $('btn-pause').textContent = '❚❚';
    $('pause-menu').classList.add('hidden');
  });
  $('btn-pause-menu-exit').addEventListener('click', () => goMenu());
  $('pause-fps-limit').addEventListener('change', (e) => {
    save.settings.fpsLimit = Number(e.target.value);
    applySettings();
  });
  $('pause-graphics').addEventListener('change', (e) => {
    save.settings.graphics = e.target.value;
    applySettings();
  });
  $('btn-pause-music').addEventListener('click', () => {
    toggleMusic();
    refreshPauseMenu();
  });
  $('btn-pause-sound').addEventListener('click', () => {
    toggleSound();
    refreshPauseMenu();
  });
  $('btn-pause-fps').addEventListener('click', () => {
    save.settings.showFps = !save.settings.showFps;
    applySettings();
    refreshPauseMenu();
  });
  $('btn-ally').addEventListener('click', () => {
    if (game.callAllies()) sfx.ui();
  });
  $('btn-emp').addEventListener('click', () => {
    if (game.empBlast()) sfx.ui();
  });
  $('btn-strike').addEventListener('click', () => {
    if (game.airStrike()) sfx.ui();
  });
  $('btn-quantum').addEventListener('click', () => {
    if (!game.activatePostQuantum()) return;
    sfx.ui();
  });
  const goMenu = () => {
    game.stop();
    $('btn-pause-exit').classList.add('hidden');
    $('pause-menu').classList.add('hidden');
    $('btn-pause').textContent = '❚❚';
    show('menu');
    refreshStats();
  };
  $('btn-pause-exit').addEventListener('click', goMenu);
  $('btn-result-menu').addEventListener('click', goMenu);
  $('btn-result-home').addEventListener('click', goMenu);
  $('btn-result-board').addEventListener('click', () => openLeaderboard());
  $('btn-result-again').addEventListener('click', () => {
    game.stop();
    renderLevels();
    show('levels');
    const won = clearedLevels(save).includes(lastLevel);
    const next = Math.min(MAX_LEVEL, lastLevel + (won ? 1 : 0));
    askStart(next);
  });
}

game = new Game($('view'), {
  onHud(state) {
    $('hud-score').textContent = String(state.score || 0);
    $('hud-wave').textContent = state.shield ? `${state.wave} · Shield ${state.shield}` : state.wave;
    $('hud-gift-count').textContent = hudCrateLine(state.giftsTaken, state.giftTotal);
    $('hud-blust-count').textContent = hudBlustLine(state.tokens);
    const ratio = state.maxHp ? Math.max(0, state.hp) / state.maxHp : 0;
    $('hud-hp-fill').style.width = `${Math.round(ratio * 100)}%`;
    $('hud-hp-fill').style.height = '100%';
    $('hud-hp').textContent = `${Math.max(0, state.hp)}/${state.maxHp}`;
    $('hud-fps').classList.toggle('hidden', !save.settings.showFps);
    $('hud-fps').textContent = `${state.fps} FPS`;
    $('hud-drone').textContent = `2 drones · SAM Lv ${state.droneLevel || 0}`;
    if (state.wingmen) $('hud-drone').textContent += ' · Wingmen';
    $('hud-fire').textContent = state.fireTier ? `${state.fireMode} ${state.fireTier}` : (state.fireMode || 'Forward shot');
    const quantumButton = $('btn-quantum');
    // A button's ring drains while it is firing and refills while it recharges.
    const paint = (button, label, time, duration, cooldown, wait) => {
      const active = time > 0;
      button.classList.toggle('active', active);
      const charge = active ? time / duration : 1 - Math.min(1, cooldown / wait);
      button.style.setProperty('--charge', `${Math.round(charge * 100)}%`);
      button.disabled = active || cooldown > 0;
      label.textContent = active ? 'FIRING' : cooldown > 0 ? `${Math.ceil(cooldown)}s` : 'READY';
    };
    quantumButton.classList.toggle('hidden', !state.quantumOwned);
    paint(quantumButton, $('quantum-status'), state.quantumTime, 3, state.quantumCooldown, 10);
    $('btn-ally').classList.toggle('hidden', !state.alliesOwned);
    paint($('btn-ally'), $('ally-status'), state.allyTime, 3, state.allyCooldown, 15);
    paint($('btn-emp'), $('emp-status'), 0, 1, state.empCooldown, EMP_WAIT);
    paint($('btn-strike'), $('strike-status'), state.strikeTime, STRIKE_TIME, state.strikeCooldown, STRIKE_WAIT);
    const bossOn = Boolean(state.bossMax);
    $('hud-boss').classList.toggle('hidden', !bossOn);
    if (bossOn) {
      $('hud-boss-name').textContent = state.bossName || 'Boss';
      $('hud-boss-fill').style.width = `${Math.round((state.bossHp / state.bossMax) * 100)}%`;
      $('hud-boss-hp').textContent = `${Math.ceil((state.bossHp / state.bossMax) * 100)}%`;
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
  onSfx(name, detail) {
    if (typeof sfx[name] === 'function') sfx[name](detail);
  },
  onEnd(report) {
    const score = Math.max(0, Math.floor(Number(report.score) || 0));
    if (report.won) {
      save.cleared = [...new Set([...clearedLevels(save), report.level])];
      save.highestCleared = Math.max(save.highestCleared, report.level);
    }
    save.points = Math.max(0, Math.floor(Number(save.points) || 0)) + score; // the server's total replaces this
    persist();
    refreshStats();
    $('result-title').textContent = report.won ? 'Victory' : 'Game over';
    $('result-kicker').textContent = report.won ? 'Level clear' : 'Fighter down';
    $('result-score').textContent = String(score);
    $('result-tokens').textContent = formatTokens(save.claimableBlust);
    $('result-best').textContent = `Level ${report.level}`;
    $('result-body').textContent = `${report.won ? `Level ${report.level} cleared.` : `Level ${report.level} failed.`} ${resultSplitNote()}`;
    const run = currentRun;
    currentRun = Promise.resolve('');
    queued(async () => {
      const runId = await run;
      if (!runId || runId.error) {
        if (runId) throw new Error(runId.error);
        throw new Error(save.sessionToken ? 'the server was not reached.' : 'you are signed out. Tap your pilot name in the menu to sign in.');
      }
      const result = await finishRunOnServer(save.sessionToken, {
        runId, won: report.won, kills: report.kills, score, automated: navigator.webdriver === true,
      });
      adoptServer(result.player);
      $('result-tokens').textContent = formatTokens(save.claimableBlust);
      $('result-earned').textContent = result.rejected
        ? `Not counted: ${result.rejected}.`
        : `$BLUST earned: ${formatTokens(result.reward)}${result.note ? ` (${result.note})` : ''}`;
    }).catch((err) => {
      const line = $('result-earned');
      if (line) line.textContent = `No $BLUST for this run: ${readableError(err && err.message, 'not saved.')}`;
    });
    const bossLine = report.bossSeen && report.bossName ? `<li>Boss: ${report.bossName}</li>` : '';
    $('result-list').innerHTML = `
      <li>Kills: ${report.kills}</li>
      ${bossLine}
      <li>${resultCrateLine(report.giftsTaken, report.giftTotal)}</li>
      <li id="result-earned">Checking $BLUST…</li>
      <li>Points: ${score}</li>
    `;
    $('btn-result-again').textContent = 'Continue';
    show('result');
  },
});

// iPad Safari ignores the no-zoom setting, and a zoomed page cuts off the edges.
['gesturestart', 'gesturechange'].forEach((name) => document.addEventListener(name, (event) => event.preventDefault(), { passive: false }));
populateCountrySelect();
bind();
applyTheme();
applySettings();
show('menu');
if (!canPlay()) openGate();
restoreSession();
authConfig().then((config) => { emailCodes = Boolean(config.emailCodes); setAuthMode(authMode); }).catch(() => {});
setInterval(() => {
  if (!$('hangar').classList.contains('hidden')) {
    previewTick += 0.12;
    drawHangarPreview();
  }
}, 50);
// Development only: these helpers can skip to bosses, so they never exist on the live site.
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__basedforce = {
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
// iOS ignores maximum-scale, so block pinch zoom here.
document.addEventListener('gesturestart', (event) => event.preventDefault());
