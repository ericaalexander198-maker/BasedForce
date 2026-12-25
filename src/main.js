import { drawFighter, drawSkinIcon } from './art.js';
import { Music, Sfx } from './audio.js';
import { Game } from './game.js';
import { BIOMES } from './scenery.js';
import { TEST_MODE, CAMPAIGN_WEEKS, WEEKLY_TASKS, campaignOver, weekState } from './campaign.js';
import { needsLevelCheckIn, sendLevelCheckIn } from './checkin.js';
import { ALLY_DAMAGE, ALLY_INTERVAL, RAPID_BONUS, WINGMAN_DAMAGE, WINGMAN_INTERVAL, fireStats, loadoutStats, samStats } from './stats.js';
import { drawHangarScene } from './hangar.js';
import { COUNTRIES, cleanCountry, countryFlag, countryName } from './countries.js';
import { BASE_CHAIN_ID, cleanWalletAddress, cleanXHandle, hasRewardProfile } from './profile.js';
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
  saveProfile,
  saveProgress,
  saveUsername,
} from './api.js';
import { isAdminUsername, weeklyPlanNote } from './weekly.js';
import { ADMIN_UNAVAILABLE, cleanUsername, COUNTRY_REQUIRED, LEADERBOARD_UNAVAILABLE, readableError, USERNAME_RULE } from './errors.js';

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
  leaderboard: $('leaderboard'),
  tasks: $('tasks'),
  admin: $('admin'),
};

let adminSession = false;
let pendingLevel = 1;
let lastLevel = 1;
let game;
let previewTick = 0;
let walletConnected = false;

function persist() { writeSave(save); }

function playSave() {
  return adminSession ? applyAdminUnlocks(save) : save;
}

function visiblePanel() {
  const ids = ['hangar', 'options', 'levels', 'result', 'confirm', 'username-gate', 'profile'];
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

function rewardEligible() {
  return TEST_MODE || hasRewardProfile(save, walletConnected);
}

function shortWallet(wallet) {
  const address = cleanWalletAddress(wallet);
  return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : '';
}

function updateProfileStats() {
  const number = (value) => Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  $('pf-name').textContent = save.username || 'Pilot';
  $('pf-balance').textContent = number(save.testBalance);
  $('pf-earned').textContent = number(save.airdropEarned);
  $('pf-points').textContent = number(save.points);
  $('pf-levels').textContent = `${save.highestCleared} / 100`;
  $('pf-x').textContent = save.xHandle ? `@${save.xHandle}` : 'Not added';
  const wallet = cleanWalletAddress(save.wallet);
  $('pf-wallet').textContent = wallet ? shortWallet(wallet) : 'Not connected';
}

function updateProfileStatus() {
  updateProfileStats();
  const wallet = cleanWalletAddress(save.wallet);
  const onBase = Number(save.walletChainId) === BASE_CHAIN_ID;
  $('profile-wallet-status').textContent = !wallet
    ? 'Not connected'
    : `${shortWallet(wallet)} · ${walletConnected ? 'Base connected' : onBase ? 'Not connected' : 'Switch to Base'}`;
  $('btn-wallet-remove').classList.toggle('hidden', !wallet);
  $('profile-reward-status').textContent = TEST_MODE
    ? 'Testing phase: test $BLUST is earned without a wallet or X handle.'
    : rewardEligible()
    ? 'Profile complete — simulated in-game $BLUST rewards are enabled. No on-chain token or payouts are active.'
    : 'Add a valid X handle and connect a Base wallet to enable simulated rewards. You can play without them.';
  $('profile-reward-status').classList.toggle('eligible', rewardEligible());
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
  const themeLabel = save.settings.theme === 'dark' ? 'Dark' : 'Light';
  $('btn-theme').textContent = themeLabel;
  $('btn-theme-options').textContent = themeLabel;
  const checked = save.lastCheckIn === todayKey();
  const ended = campaignOver();
  const eligible = rewardEligible();
  $('checkin-status').textContent = checked
    ? `Checked in today. Streak ${save.checkInStreak} day${save.checkInStreak === 1 ? '' : 's'}.`
    : eligible
      ? `Optional daily check-in adds ${CHECK_IN_REWARD.toFixed(2)} simulated $BLUST.`
      : 'Add your X handle and connect a Base wallet in Profile to enable simulated rewards.';
  if (ended) $('checkin-status').textContent = 'The campaign has ended.';
  $('btn-checkin').disabled = checked || ended || !eligible;
  $('btn-checkin').textContent = checked || ended ? 'Done' : eligible ? 'Check-in' : 'Rewards locked';
  if (cleanUsername(save.username) && cleanCountry(save.country)) {
    $('username-status').textContent = `Playing as ${save.username}.`;
    $('btn-username').textContent = save.username;
  } else if (cleanUsername(save.username)) {
    $('username-status').textContent = 'Select a country before playing.';
    $('btn-username').textContent = 'Choose country';
  } else {
    $('username-status').textContent = 'Choose a username before playing.';
    $('btn-username').textContent = 'Set username';
  }
  updateProfileStatus();
  const adminOpen = adminSession;
  $('btn-admin').classList.toggle('hidden', !adminOpen);
  $('btn-admin').hidden = !adminOpen;
  drawMenuShip();
}

function canPlay() {
  return Boolean(cleanUsername(save.username) && cleanCountry(save.country));
}

function injectedWallet() {
  const provider = window.ethereum;
  return provider && typeof provider.request === 'function' ? provider : null;
}

function updateWalletState(address, chainId) {
  const wallet = cleanWalletAddress(address);
  save.wallet = wallet;
  save.walletChainId = wallet && Number.isInteger(chainId) ? chainId : null;
  walletConnected = Boolean(wallet && chainId === BASE_CHAIN_ID);
  persist();
  updateProfileStatus();
  refreshStats();
}

async function refreshWalletConnection(acceptNewAccount = false) {
  const provider = injectedWallet();
  if (!provider) {
    walletConnected = false;
    updateProfileStatus();
    refreshStats();
    return;
  }
  try {
    const [accounts, chain] = await Promise.all([
      provider.request({ method: 'eth_accounts' }),
      provider.request({ method: 'eth_chainId' }),
    ]);
    const account = Array.isArray(accounts) ? cleanWalletAddress(accounts[0]) : '';
    const chainId = Number(chain);
    if (account && (account === cleanWalletAddress(save.wallet) || acceptNewAccount)) updateWalletState(account, chainId);
    else {
      walletConnected = false;
      updateProfileStatus();
      refreshStats();
    }
  } catch {
    walletConnected = false;
    updateProfileStatus();
    refreshStats();
  }
}

function bindWalletEvents() {
  const provider = injectedWallet();
  if (!provider || typeof provider.on !== 'function') return;
  provider.on('accountsChanged', () => { void refreshWalletConnection(true); });
  provider.on('chainChanged', () => { void refreshWalletConnection(); });
}

async function connectBaseWallet() {
  const provider = injectedWallet();
  if (!provider) {
    throw new Error('No compatible wallet found. Open the game in a browser with a Base-compatible wallet.');
  }
  const accounts = await provider.request({ method: 'eth_requestAccounts' });
  const account = Array.isArray(accounts) ? cleanWalletAddress(accounts[0]) : '';
  if (!account) throw new Error('The wallet did not share an account.');

  let chainId = Number(await provider.request({ method: 'eth_chainId' }));
  if (chainId !== BASE_CHAIN_ID) {
    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x2105' }],
      });
    } catch (err) {
      if (err && err.code === 4902) {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0x2105',
            chainName: 'Base',
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://mainnet.base.org'],
            blockExplorerUrls: ['https://basescan.org'],
          }],
        });
      } else {
        throw new Error('Switch to Base in your wallet to connect.');
      }
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x2105' }],
      });
    }
    chainId = Number(await provider.request({ method: 'eth_chainId' }));
  }
  if (chainId !== BASE_CHAIN_ID) throw new Error('Connect to Base to qualify for simulated rewards.');
  updateWalletState(account, chainId);
}

async function savePlayerProfile() {
  const xHandle = cleanXHandle($('profile-x-handle').value);
  if (!xHandle) {
    throw new Error('Enter a valid X handle (1 to 15 letters, numbers, or underscores).');
  }
  const wallet = cleanWalletAddress(save.wallet);
  const walletChainId = wallet ? Number(save.walletChainId) : null;
  if (save.sessionToken) {
    const result = await saveProfile(save.sessionToken, { xHandle, wallet, walletChainId });
    save.xHandle = cleanXHandle(result.player.xHandle) || xHandle;
    save.wallet = cleanWalletAddress(result.player.wallet);
    save.walletChainId = result.player.walletChainId == null ? null : Number(result.player.walletChainId);
  } else {
    save.xHandle = xHandle;
  }
  persist();
  refreshStats();
}

function requirePlay() {
  if (!canPlay()) {
    show('username');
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

// The server's numbers are the real ones.
function adoptServer(player) {
  if (!player) return;
  if (player.season && save.season !== player.season) resetProgress(save, player.season);
  // Purchases not yet reported stay deducted.
  const pending = save.serverBalance == null ? 0 : Math.max(0, save.serverBalance - save.testBalance);
  const balance = Number(player.blustBalance) || 0;
  save.testBalance = Number(Math.max(0, balance - pending).toFixed(2));
  save.serverBalance = balance;
  save.points = Number(player.points) || 0;
  save.airdropEarned = Number(player.airdropEarned) || 0;
  save.highestCleared = Number(player.highestCleared) || 0; // the server decides what is unlocked
  if (player.week) save.week = player.week;
  persist();
  refreshStats();
}

// The server pays rewards, so it needs the same X handle and wallet the screen shows.
async function sendProfile() {
  if (!save.sessionToken || !hasRewardProfile(save, walletConnected)) return;
  await saveProfile(save.sessionToken, {
    xHandle: cleanXHandle(save.xHandle), wallet: cleanWalletAddress(save.wallet), walletChainId: save.walletChainId,
  });
}

// Purchases made since the last sync are reported as spending.
async function sendSpending() {
  if (!save.sessionToken || !cleanUsername(save.username)) return;
  const spend = save.serverBalance == null ? 0 : Math.max(0, Number((save.serverBalance - save.testBalance).toFixed(2)));
  const result = await saveProgress(save.sessionToken, { spend });
  if (spend) save.serverBalance = Number((save.serverBalance - spend).toFixed(2));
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
        <label>Last login <input name="lastLogin" value="${player.lastLogin || ''}" /></label>
        <p class="muted">Planned weekly share: ${Number(player.plannedWeekly || 0).toFixed(2)} $BLUST. Not paid.</p>
        ${player.flags ? `<p class="muted">Flagged ${player.flags} times: ${player.lastFlag}</p>` : ''}
        <button class="primary" type="submit">Save player</button>
        <button type="button" class="unlock-login">Unlock login (30 min)</button>
      `;
      card.querySelector('.unlock-login').addEventListener('click', async () => {
        try {
          await patchAdminPlayer(save.sessionToken, player.username, { unlockLogin: true });
          toast(`${player.username} can sign in again for 30 minutes.`);
        } catch (err) {
          $('admin-error').textContent = readableError(err && err.message, 'Could not unlock.');
        }
      });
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
  $('level-board-note').textContent = `Play is free. Simulated in-game $BLUST requires an X handle and a connected Base wallet. No on-chain token or payouts are active. Kills and the final boss earn it.`;
  const accents = ['#4dffa6', '#ffc14d', '#3fd8ff', '#bfe9ff', '#7dff5c', '#a9b8ff', '#ff8a5c', '#ff5f4d', '#ff4fd8', '#a98bff'];
  const next = Math.min(100, save.highestCleared + 1);
  let current = null;
  for (let sector = 0; sector < 10; sector += 1) {
    const band = document.createElement('section');
    band.className = 'sortie-band';
    band.style.setProperty('--sector', accents[sector]);
    const from = sector * 10 + 1;
    const to = from + 9;
    const done = Math.max(0, Math.min(10, save.highestCleared - from + 1));
    const head = document.createElement('div');
    head.className = 'sortie-label';
    head.innerHTML = `<span>Sector ${String(sector + 1).padStart(2, '0')}</span><strong>${BIOMES[sector].name}</strong><em>${done}/10</em><i style="--done:${done * 10}%"></i>`;
    const row = document.createElement('div');
    row.className = 'sortie-row';
    for (let i = from; i <= to; i += 1) {
      const btn = document.createElement('button');
      const unlocked = adminSession || i === 1 || i <= save.highestCleared + 1;
      const cfg = levelConfig(i);
      const state = i <= save.highestCleared ? 'Cleared' : unlocked ? 'Ready' : 'Locked';
      const mark = state === 'Cleared' ? '✓ clear' : state === 'Ready' ? '▶ play' : '🔒';
      btn.type = 'button';
      btn.disabled = !unlocked;
      btn.setAttribute('aria-label', `Level ${i}, ${state}, ${cfg.giftBudget.toFixed(2)} $BLUST`);
      btn.title = `${cfg.giftBudget.toFixed(2)} $BLUST`;
      btn.innerHTML = `<span class="level-index">${String(i).padStart(2, '0')}</span><span class="level-state">${mark}</span><span class="level-reward">${i <= save.highestCleared ? 'Done' : `${Math.round(cfg.giftBudget)} $B`}</span>`;
      if (i <= save.highestCleared) btn.classList.add('cleared');
      if (unlocked && i > save.highestCleared) btn.classList.add('ready');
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
    toast('Rewards need the online server. Save your username again.');
    return false;
  }
  try {
    await queued(async () => {
      await sendProfile();
      await sendSpending();
      const result = await claimReward(save.sessionToken, id);
      adoptServer(result.player);
      toast(`+${result.reward} simulated $BLUST`);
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
  const open = rewardEligible() && !campaignOver();
  WEEKLY_TASKS.forEach((task) => {
    const claimed = week.claimed.includes(task.id);
    const progress = Math.min(task.goal, week[task.stat]);
    const ready = open && progress >= task.goal;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div><strong>${task.name}</strong><small>${progress} / ${task.goal}</small><small class="gate">${task.reward} $BLUST</small></div>`;
    const button = document.createElement('button');
    button.textContent = claimed ? 'Claimed' : ready ? 'Claim' : 'Locked';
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
    : !rewardEligible()
      ? 'Add your X handle and connect a Base wallet in Profile to claim tasks.'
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
  return save.highestCleared >= gate && save.testBalance >= cost;
}

function buyLabel(cost, gate, maxed) {
  if (maxed) return 'Maxed';
  return `Buy ${Number(cost).toFixed(2)}`;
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
      btn.textContent = buyLabel(skin.cost, skin.unlockLevel, false);
      btn.disabled = !canBuy(skin.cost, skin.unlockLevel);
      btn.addEventListener('click', () => {
        if (!canBuy(skin.cost, skin.unlockLevel)) return;
        save.testBalance = Number((save.testBalance - skin.cost).toFixed(2));
        queueMicrotask(syncProgress);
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
      buy.textContent = buyLabel(cost, gate, false);
      buy.disabled = !canBuy(cost, gate);
      buy.addEventListener('click', () => {
        if (!canBuy(cost, gate)) return;
        save.testBalance = Number((save.testBalance - cost).toFixed(2));
        queueMicrotask(syncProgress);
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
    const level = loadout.abilities[ab.id] || 0;
    const card = document.createElement('div');
    card.className = 'card';
    const cost = nextCost(ab, level);
    const gate = nextGate(ab, level);
    const gateNote = cost != null ? `<small class="gate">${Number(cost).toFixed(2)} $BLUST</small>` : '';
    card.innerHTML = `<div><strong>${ab.name} ${level}/${ab.max}</strong><small>${ab.blurb}</small><small class="num">${abilityNumbers(ab.id, level, ab.max)}</small>${gateNote}</div>`;
    const btn = document.createElement('button');
    btn.textContent = buyLabel(cost, gate, level >= ab.max);
    btn.disabled = level >= ab.max || !canBuy(cost, gate);
    btn.addEventListener('click', () => {
      if ((save.abilities[ab.id] || 0) >= ab.max || !canBuy(cost, gate)) return;
      save.testBalance = Number((save.testBalance - cost).toFixed(2));
      queueMicrotask(syncProgress);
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

  const wingmen = $('wingman-list');
  wingmen.innerHTML = '';
  const wingmanCard = document.createElement('div');
  wingmanCard.className = 'card';
  const wingmanInfo = document.createElement('div');
  wingmanInfo.innerHTML = `<strong>Wingman pair ${save.wingmen ? '· Owned' : ''}</strong><small>Two escort fighters fly beside your jet: ${WINGMAN_DAMAGE} damage each, ${one((2 * WINGMAN_DAMAGE) / WINGMAN_INTERVAL)} damage/s. One-time unlock · ${WINGMEN_COST.toFixed(2)} simulated $BLUST.</small>`;
  const wingmanButton = document.createElement('button');
  wingmanButton.textContent = save.wingmen ? 'Owned' : `Buy ${WINGMEN_COST.toFixed(2)}`;
  wingmanButton.disabled = save.wingmen || save.testBalance < WINGMEN_COST;
  wingmanButton.addEventListener('click', () => {
    if (save.wingmen || save.testBalance < WINGMEN_COST) return;
    save.testBalance = Number((save.testBalance - WINGMEN_COST).toFixed(2));
    queueMicrotask(syncProgress);
    save.wingmen = true;
    persist();
    sfx.ui();
    renderHangar();
    refreshStats();
    toast('Wingman pair unlocked with simulated credits.');
  });
  wingmanCard.append(wingmanInfo, wingmanButton);
  wingmen.appendChild(wingmanCard);

  const quantumCard = document.createElement('div');
  quantumCard.className = 'card';
  const quantumInfo = document.createElement('div');
  quantumInfo.innerHTML = `<strong>Quantum fire ${save.quantum ? '· Owned' : ''}</strong><small>Ready 10 seconds into a level, then 3× damage and 2.5× fire rate for 3 seconds. Recharges in 10 seconds. One-time unlock · ${QUANTUM_COST.toFixed(2)} simulated $BLUST.</small>`;
  const quantumBuy = document.createElement('button');
  quantumBuy.textContent = save.quantum ? 'Owned' : `Buy ${QUANTUM_COST.toFixed(2)}`;
  quantumBuy.disabled = save.quantum || save.testBalance < QUANTUM_COST;
  quantumBuy.addEventListener('click', () => {
    if (save.quantum || save.testBalance < QUANTUM_COST) return;
    save.testBalance = Number((save.testBalance - QUANTUM_COST).toFixed(2));
    queueMicrotask(syncProgress);
    save.quantum = true;
    persist();
    sfx.ui();
    renderHangar();
    refreshStats();
    toast('Quantum fire unlocked with simulated credits.');
  });
  quantumCard.append(quantumInfo, quantumBuy);
  wingmen.appendChild(quantumCard);

  const allyCard = document.createElement('div');
  allyCard.className = 'card';
  const allyInfo = document.createElement('div');
  allyInfo.innerHTML = `<strong>Ally reinforcement ${save.allies ? '· Owned' : ''}</strong><small>3 planes fire SAM missiles for 3 seconds, ${ALLY_DAMAGE} damage each (${Math.round((3 * ALLY_DAMAGE) / ALLY_INTERVAL)} damage/s). 15 second cooldown. One-time unlock · ${ALLY_COST.toFixed(2)} simulated $BLUST.</small>`;
  const allyBuy = document.createElement('button');
  allyBuy.textContent = save.allies ? 'Owned' : `Buy ${ALLY_COST.toFixed(2)}`;
  allyBuy.disabled = save.allies || save.testBalance < ALLY_COST;
  allyBuy.addEventListener('click', () => {
    if (save.allies || save.testBalance < ALLY_COST) return;
    save.testBalance = Number((save.testBalance - ALLY_COST).toFixed(2));
    queueMicrotask(syncProgress);
    save.allies = true;
    persist();
    sfx.ui();
    renderHangar();
    refreshStats();
    toast('Ally reinforcement unlocked with simulated credits.');
  });
  allyCard.append(allyInfo, allyBuy);
  wingmen.appendChild(allyCard);
}

function askStart(level) {
  if (!adminSession && level !== 1 && level > save.highestCleared + 1) return;
  pendingLevel = level;
  const cfg = levelConfig(level);
  $('confirm-title').textContent = `Launch level ${level}`;
  $('confirm-body').textContent = rewardEligible()
    ? `Starting this level is free. Kills and the final boss can earn simulated in-game $BLUST, up to ${formatTokens(cfg.giftBudget)}. No on-chain token or payouts are active.`
    : 'Starting this level is free. You can play without reward eligibility. Add an X handle and connect a Base wallet in Profile to earn simulated in-game $BLUST. No on-chain token or payouts are active.';
  const gate = needsLevelCheckIn(save, level);
  if (gate) $('confirm-body').textContent = `Level ${level} needs a check-in on Base: a 0 ETH transaction from your wallet. You pay only the network gas fee. Replaying cleared levels needs none.`;
  $('btn-confirm-yes').textContent = gate ? 'Check in & start' : 'Start';
  $('btn-confirm-yes').disabled = false;
  ui.confirm.classList.remove('hidden');
}

// A transaction that is still confirming is reused, so a retry never charges gas twice.
const pendingCheckIns = new Map();

async function checkInThenStart(level) {
  const button = $('btn-confirm-yes');
  button.disabled = true;
  button.textContent = 'Confirm in wallet…';
  try {
    if (!pendingCheckIns.has(level)) {
      await connectBaseWallet();
      pendingCheckIns.set(level, sendLevelCheckIn(injectedWallet(), cleanWalletAddress(save.wallet), level));
    }
    const hash = await pendingCheckIns.get(level);
    save.chainCheckins = { ...save.chainCheckins, [level]: hash };
    persist();
    pendingCheckIns.delete(level);
    // Only start if the player is still waiting on this dialog.
    if (ui.confirm.classList.contains('hidden') || pendingLevel !== level) return;
    ui.confirm.classList.add('hidden');
    startLevel(level);
  } catch (err) {
    pendingCheckIns.delete(level);
    button.disabled = false;
    button.textContent = 'Check in & start';
    $('confirm-body').textContent = readableError(err && err.message, 'Check-in was not completed.');
  }
}

let currentRun = Promise.resolve('');

function startLevel(level) {
  lastLevel = level;
  currentRun = save.sessionToken
    ? queued(async () => {
      await sendProfile();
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

// The login is put away on this device, so the same name can sign back in here.
async function signOut() {
  await sendSpending().catch(() => {}); // anything unsent stays stored with the account
  switchAccount(save, '', !adminSession);
  adminSession = false;
  walletConnected = false;
  persist();
  refreshStats();
  $('username-input').value = '';
  $('username-country').value = '';
  $('admin-password').value = '';
  $('admin-password-field').classList.add('hidden');
  $('username-error').textContent = '';
  show('username');
  toast('Signed out.');
}

function signedOut() {
  save.sessionToken = '';
  persist();
  toast('You are signed out. Tap your pilot name to sign in again.');
}

async function restoreSession() {
  if (!save.sessionToken) return;
  try {
    const me = await fetchMe(save.sessionToken);
    if (cleanUsername(me.player && me.player.username)) save.username = me.player.username;
    save.country = cleanCountry(me.player && me.player.country) || save.country;
    save.xHandle = cleanXHandle(me.player && me.player.xHandle);
    save.wallet = cleanWalletAddress(me.player && me.player.wallet);
    save.walletChainId = me.player && me.player.walletChainId != null
      ? Number(me.player.walletChainId)
      : null;
    walletConnected = false;
    adminSession = Boolean(me.admin) && isAdminUsername(save.username);
    adoptServer(me.player);
    sanitizeLoadout(save);
    persist();
    refreshStats();
    if (canPlay()) show('menu');
    else show('username');
  } catch (err) {
    // Only the server saying the login is invalid signs you out. A weak signal keeps it.
    adminSession = false;
    if (err && err.status === 401) signedOut();
    persist();
    refreshStats();
    if (!canPlay()) show('username');
  }
}

async function chooseUsername(raw, rawCountry, password) {
  const username = cleanUsername(raw);
  if (!username) {
    throw new Error(USERNAME_RULE);
  }
  const country = cleanCountry(rawCountry);
  if (!country) {
    throw new Error(COUNTRY_REQUIRED);
  }
  const name = username.toLowerCase();
  const stored = save.accounts?.[name];
  // Changing pilots: each name has its own levels, $BLUST and purchases.
  const changing = save.username ? save.username.toLowerCase() !== name : Boolean(stored);
  const token = changing ? stored?.sessionToken || '' : save.sessionToken;
  try {
    const result = await saveUsername(username, country, token, password);
    if (changing) {
      switchAccount(save, username, !adminSession);
      walletConnected = false;
    }
    save.username = result.player.username;
    save.country = cleanCountry(result.player.country) || country;
    if (result.token) {
      if (result.token !== save.sessionToken) save.serverBalance = null;
      save.sessionToken = result.token;
    }
    if (Number.isFinite(Number(result.player.points))) save.points = Number(result.player.points);
    adminSession = Boolean(result.admin) && isAdminUsername(save.username);
    adoptServer(result.player);
  } catch (err) {
    // The admin name never falls back to an offline profile.
    if (changing || isAdminUsername(username) || (err && [400, 401, 409, 429].includes(err.status))) throw err;
    save.username = username;
    save.country = country;
    adminSession = false;
    if (err && err.status === 503) {
      toast(readableError(err && err.message, 'Shared player storage is unavailable until Upstash Redis or Vercel KV is connected.'));
    }
  }
  sanitizeLoadout(save);
  persist();
  refreshStats();
}

function bind() {
  document.body.addEventListener('pointerdown', unlockAudio, { once: false });
  $('btn-checkin').addEventListener('click', async () => {
    unlockAudio();
    if (!rewardEligible()) {
      show('profile');
      return;
    }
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
  $('btn-hangar').addEventListener('click', () => {
    sfx.ui();
    if (!requirePlay()) return;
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
  $('btn-admin').addEventListener('click', () => { sfx.ui(); openAdmin(); });
  $('btn-admin-back').addEventListener('click', () => show('menu'));
  $('btn-username').addEventListener('click', () => {
    sfx.ui();
    $('username-input').value = save.username || '';
    $('username-country').value = cleanCountry(save.country);
    $('username-error').textContent = '';
    show('username');
  });
  $('btn-username-save').addEventListener('click', async () => {
    $('username-error').textContent = '';
    try {
      await queued(() => chooseUsername($('username-input').value, $('username-country').value, $('admin-password').value));
      $('admin-password').value = '';
      $('admin-password-field').classList.add('hidden');
      show('menu');
      toast(`Username saved: ${save.username}`);
    } catch (err) {
      if (err && err.data && err.data.needPassword) {
        $('admin-password-field').classList.remove('hidden');
        $('admin-password').focus();
      }
      $('username-error').textContent = readableError(err && err.message, 'Could not save username.');
    }
  });
  $('btn-profile').addEventListener('click', () => {
    sfx.ui();
    $('profile-x-handle').value = save.xHandle ? `@${save.xHandle}` : '';
    $('profile-error').textContent = '';
    updateProfileStatus();
    show('profile');
  });
  $('btn-profile-back').addEventListener('click', () => show('menu'));
  $('btn-signout').addEventListener('click', () => queued(() => signOut()));
  $('btn-wallet-connect').addEventListener('click', async () => {
    $('profile-error').textContent = '';
    try {
      await connectBaseWallet();
      await queued(sendProfile);
    } catch (err) {
      $('profile-error').textContent = readableError(err && err.message, 'Could not connect the wallet.');
    }
  });
  $('btn-wallet-remove').addEventListener('click', async () => {
    $('profile-error').textContent = '';
    try {
      if (save.sessionToken) {
        await saveProfile(save.sessionToken, {
          xHandle: cleanXHandle(save.xHandle),
          wallet: '',
          walletChainId: null,
        });
      }
      save.wallet = '';
      save.walletChainId = null;
      walletConnected = false;
      persist();
      refreshStats();
    } catch (err) {
      $('profile-error').textContent = readableError(err && err.message, 'Could not remove the wallet.');
    }
  });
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
    if (needsLevelCheckIn(save, pendingLevel)) {
      void checkInThenStart(pendingLevel);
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
    const next = Math.min(MAX_LEVEL, lastLevel + (save.highestCleared >= lastLevel ? 1 : 0));
    askStart(save.highestCleared >= lastLevel ? next : lastLevel);
  });
}

game = new Game($('view'), {
  onHud(state) {
    $('hud-score').textContent = String(state.score || 0);
    $('hud-wave').textContent = state.shield ? `${state.wave} · Shield ${state.shield}` : state.wave;
    $('hud-gift-count').textContent = `${Math.round(state.tokens || 0)}`;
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
  onSfx(name, detail) {
    if (typeof sfx[name] === 'function') sfx[name](detail);
  },
  onEnd(report) {
    const eligible = rewardEligible();
    const score = Math.max(0, Math.floor(Number(report.score) || 0));
    if (report.won) save.highestCleared = Math.max(save.highestCleared, report.level);
    save.points = Math.max(0, Math.floor(Number(save.points) || 0)) + score; // the server's total replaces this
    persist();
    refreshStats();
    $('result-title').textContent = report.won ? 'Victory' : 'Game over';
    $('result-kicker').textContent = report.won ? 'Level clear' : 'Fighter down';
    $('result-score').textContent = String(score);
    $('result-tokens').textContent = formatTokens(save.testBalance);
    $('result-best').textContent = `Level ${report.level}`;
    $('result-body').textContent = `${report.won ? `Level ${report.level} cleared.` : `Level ${report.level} failed.`} ${eligible
      ? 'Kills and the final boss earn simulated in-game $BLUST; no on-chain token or payouts are active.'
      : 'You can keep playing. Add an X handle and connect a Base wallet in Profile to earn simulated in-game $BLUST.'}`;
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
      $('result-tokens').textContent = formatTokens(save.testBalance);
      $('result-earned').textContent = result.rejected
        ? `Not counted: ${result.rejected}.`
        : `Simulated $BLUST earned: ${formatTokens(result.reward)}${result.note ? ` (${result.note})` : ''}`;
    }).catch((err) => {
      const line = $('result-earned');
      if (line) line.textContent = `No $BLUST for this run: ${readableError(err && err.message, 'not saved.')}`;
    });
    const shots = report.shotStats || { total: 0, aimed: 0 };
    const aimedPct = shots.total ? Math.round((shots.aimed / shots.total) * 100) : 0;
    const bossLine = report.bossSeen && report.bossName ? `<li>Boss: ${report.bossName}</li>` : '';
    $('result-list').innerHTML = `
      <li>Kills: ${report.kills}</li>
      ${bossLine}
      <li id="result-earned">Checking $BLUST…</li>
      <li>Aimed enemy shots: ${aimedPct}% of ${shots.total}</li>
      <li>Points: ${save.points}</li>
    `;
    $('btn-result-again').textContent = 'Continue';
    show('result');
  },
});

// iPad Safari ignores the no-zoom setting, and a zoomed page cuts off the edges.
['gesturestart', 'gesturechange'].forEach((name) => document.addEventListener(name, (event) => event.preventDefault(), { passive: false }));
populateCountrySelect();
bind();
bindWalletEvents();
applyTheme();
applySettings();
show('menu');
if (!canPlay()) show('username');
restoreSession().then(refreshWalletConnection);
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
