import { Sfx } from './audio.js';
import { Game } from './game.js';
import { HangarPreview } from './hangar.js';
import { ENTRY_COST, MAX_LEVEL, levelConfig } from './levels.js';
import {
  ABILITIES,
  SKINS,
  abilityCost,
  formatTokens,
  loadSave,
  todayKey,
  writeSave,
} from './save.js';
import { connectInjectedWallet, shortAddress } from './wallet.js';

const $ = (id) => document.getElementById(id);
const save = loadSave();
const sfx = new Sfx();
sfx.setEnabled(save.sound);

const ui = {
  menu: $('menu'),
  levels: $('levels'),
  hangar: $('hangar'),
  hud: $('hud'),
  result: $('result'),
  confirm: $('confirm'),
  topbar: $('topbar'),
};

let pendingLevel = 1;
let lastLevel = 1;
let game;
const hangarPreview = new HangarPreview($('hangar-preview'));

function persist() { writeSave(save); }

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 2200);
}

function show(name) {
  Object.entries(ui).forEach(([key, el]) => {
    if (key === 'topbar' || key === 'hud') return;
    el.classList.toggle('hidden', key !== name);
  });
  ui.hud.classList.toggle('hidden', name !== 'play');
  ui.topbar.classList.toggle('hidden', name === 'play');
  if (name === 'play') {
    ui.menu.classList.add('hidden');
    ui.levels.classList.add('hidden');
    ui.hangar.classList.add('hidden');
    ui.result.classList.add('hidden');
    ui.confirm.classList.add('hidden');
  }
  hangarPreview.setActive(name === 'hangar');
}

function refreshStats() {
  $('stat-tokens').textContent = formatTokens(save.testBalance);
  $('stat-points').textContent = `${save.points} pts`;
  $('btn-sound').textContent = `Sound: ${save.sound ? 'on' : 'off'}`;
  const checked = save.lastCheckIn === todayKey();
  $('checkin-status').textContent = checked
    ? `Checked in today. Streak ${save.checkInStreak} day${save.checkInStreak === 1 ? '' : 's'}.`
    : 'Check in today before starting a level.';
  $('btn-checkin').disabled = checked;
  $('btn-checkin').textContent = checked ? 'Checked in' : 'Daily check-in';
  if (save.wallet) {
    $('wallet-status').textContent = `Wallet connected: ${shortAddress(save.wallet)}. Play still uses the local test balance.`;
    $('btn-wallet').textContent = 'Wallet connected';
  }
}

function renderLevels() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  for (let i = 1; i <= MAX_LEVEL; i += 1) {
    const btn = document.createElement('button');
    const unlocked = i === 1 || i <= save.highestCleared + 1;
    btn.textContent = String(i);
    btn.disabled = !unlocked;
    if (i <= save.highestCleared) btn.classList.add('cleared');
    if (!unlocked) btn.classList.add('locked');
    btn.addEventListener('click', () => askStart(i));
    grid.appendChild(btn);
  }
}

function renderHangar() {
  const equipped = SKINS.find((skin) => skin.id === save.selectedSkin) || SKINS[0];
  hangarPreview.setSkin(equipped.id);
  hangarPreview.setActive(true);
  $('hangar-skin-name').textContent = `Equipped: ${equipped.name}`;
  const skins = $('skin-list');
  skins.innerHTML = '';
  SKINS.forEach((skin) => {
    const owned = save.unlockedSkins.includes(skin.id);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div><strong>${skin.name}</strong><small>${skin.blurb}</small></div>`;
    const btn = document.createElement('button');
    if (!owned) {
      btn.textContent = `Unlock ${skin.cost} pts`;
      btn.disabled = save.points < skin.cost;
      btn.addEventListener('click', () => {
        if (save.points < skin.cost) return;
        save.points -= skin.cost;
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
      });
    }
    card.appendChild(btn);
    skins.appendChild(card);
  });

  const abilities = $('ability-list');
  abilities.innerHTML = '';
  ABILITIES.forEach((ab) => {
    const level = save.abilities[ab.id] || 0;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div><strong>${ab.name} ${level}/${ab.max}</strong><small>${ab.blurb}</small></div>`;
    const btn = document.createElement('button');
    const cost = abilityCost(level);
    btn.textContent = level >= ab.max ? 'Maxed' : `Upgrade ${cost} pts`;
    btn.disabled = level >= ab.max || save.points < cost;
    btn.addEventListener('click', () => {
      if ((save.abilities[ab.id] || 0) >= ab.max || save.points < cost) return;
      save.points -= cost;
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
  if (save.lastCheckIn !== todayKey()) {
    toast('Daily check-in is required before starting a level.');
    return;
  }
  if (save.testBalance < ENTRY_COST) {
    toast('Not enough test tokens for the 5.00 entry.');
    return;
  }
  pendingLevel = level;
  const cfg = levelConfig(level);
  $('confirm-title').textContent = `Start level ${level}`;
  $('confirm-body').textContent = `Entry is ${formatTokens(ENTRY_COST)} from your local test balance. Gift crates in this level total about ${formatTokens(cfg.giftBudget)}. This is test-only and charges no real money.`;
  ui.confirm.classList.remove('hidden');
}

function startLevel(level) {
  save.testBalance = Number((save.testBalance - ENTRY_COST).toFixed(2));
  persist();
  refreshStats();
  lastLevel = level;
  show('play');
  game.startLevel(level, JSON.parse(JSON.stringify(save)));
}

function projectFloater(text, pos) {
  const lifted = pos.clone();
  lifted.y += 1.4;
  lifted.z -= 0.8;
  const v = lifted.project(game.camera);
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  let left = (v.x * 0.5 + 0.5) * 100;
  let top = (-v.y * 0.5 + 0.5) * 100 - 6;
  if (game.player) {
    const p = game.player.position.clone().project(game.camera);
    const px = (p.x * 0.5 + 0.5) * 100;
    const py = (-p.y * 0.5 + 0.5) * 100;
    if (Math.hypot(left - px, top - py) < 10) {
      top = py - 14;
      left = px + (left >= px ? 8 : -8);
    }
  }
  el.style.left = `${Math.max(12, Math.min(88, left))}%`;
  el.style.top = `${Math.max(14, Math.min(72, top))}%`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function bind() {
  $('btn-checkin').addEventListener('click', () => {
    sfx.ensure();
    const today = todayKey();
    if (save.lastCheckIn === today) return;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    save.checkInStreak = save.lastCheckIn === todayKey(yesterday) ? save.checkInStreak + 1 : 1;
    save.lastCheckIn = today;
    save.testBalance = Number((save.testBalance + 5).toFixed(2));
    persist();
    sfx.checkin();
    refreshStats();
    toast('Checked in. +5.00 test tokens added to the local test balance.');
  });

  $('btn-play').addEventListener('click', () => {
    sfx.ui();
    renderLevels();
    show('levels');
  });
  $('btn-hangar').addEventListener('click', () => {
    sfx.ui();
    renderHangar();
    show('hangar');
  });
  $('btn-levels-back').addEventListener('click', () => show('menu'));
  $('btn-hangar-back').addEventListener('click', () => show('menu'));
  $('btn-sound').addEventListener('click', () => {
    save.sound = !save.sound;
    sfx.setEnabled(save.sound);
    persist();
    refreshStats();
    sfx.ui();
  });
  $('btn-wallet').addEventListener('click', async () => {
    sfx.ui();
    const result = await connectInjectedWallet();
    if (!result.ok) {
      toast(result.reason);
      return;
    }
    save.wallet = result.address;
    persist();
    refreshStats();
    toast('Wallet connected. No transaction was sent.');
  });
  $('btn-confirm-no').addEventListener('click', () => ui.confirm.classList.add('hidden'));
  $('btn-confirm-yes').addEventListener('click', () => {
    ui.confirm.classList.add('hidden');
    startLevel(pendingLevel);
  });
  $('btn-result-menu').addEventListener('click', () => {
    game.stop();
    show('menu');
    refreshStats();
  });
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
    $('hud-level').textContent = `Level ${state.level}`;
    $('hud-wave').textContent = state.shield ? `${state.wave} · Shield ${state.shield}` : state.wave;
    $('hud-hp').textContent = `Hull ${Math.max(0, state.hp)} / ${state.maxHp}`;
    $('hud-gifts').textContent = `Gifts ${formatTokens(state.gifts)}`;
  },
  onWave(label) {
    const banner = $('wave-banner');
    banner.textContent = label;
    banner.classList.remove('hidden');
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.add('hidden'), 1500);
  },
  onSfx(name) {
    if (typeof sfx[name] === 'function') sfx[name]();
  },
  onFloater: projectFloater,
  onEnd(report) {
    const points = report.kills * 3 + (report.won ? levelConfig(report.level).pointsClear : 10);
    save.points += points;
    const tokens = Number(report.gifts.toFixed(2));
    save.testBalance = Number((save.testBalance + tokens).toFixed(2));
    if (report.won) save.highestCleared = Math.max(save.highestCleared, report.level);
    persist();
    refreshStats();
    $('result-title').textContent = report.won ? 'Victory' : 'Defeat';
    $('result-kicker').textContent = report.won ? 'Level clear' : 'Fighter down';
    $('result-body').textContent = report.won
      ? `Level ${report.level} cleared. Rewards below are test tokens and points.`
      : `Level ${report.level} failed. Collected test tokens and kill points are kept.`;
    $('result-list').innerHTML = `
      <li>Kills: ${report.kills}</li>
      <li>Points earned: ${points}</li>
      <li>Gift crates collected: ${formatTokens(tokens)}</li>
      <li>Test balance: ${formatTokens(save.testBalance)}</li>
    `;
    $('btn-result-again').textContent = report.won && report.level < MAX_LEVEL ? 'Next / retry' : 'Retry';
    show('result');
  },
});

bind();
refreshStats();
show('menu');
window.__basedforce = { save, game, startLevel, askStart };
