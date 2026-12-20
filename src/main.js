import { drawFighter, drawSkinIcon } from './art.js';
import { Music, Sfx } from './audio.js';
import { Game } from './game.js';
import { ENTRY_COST, MAX_LEVEL, levelConfig } from './levels.js';
import {
  ABILITIES,
  DRONE_COST,
  SKINS,
  abilityCost,
  formatTokens,
  loadSave,
  skinById,
  todayKey,
  writeSave,
} from './save.js';
import { connectInjectedWallet, shortAddress } from './wallet.js';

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
};

let pendingLevel = 1;
let lastLevel = 1;
let droneArmed = false;
let game;
let previewTick = 0;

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
    music.setMode('combat');
  } else {
    music.setMode('menu');
  }
}

function drawMenuShip() {
  const canvas = $('menu-ship');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 88, 88);
  drawFighter(ctx, save.selectedSkin, 44, 48, 1.45);
}

function refreshDroneButton() {
  const btn = $('btn-drone');
  const canBuy = save.points >= DRONE_COST;
  btn.disabled = !canBuy && !droneArmed;
  btn.classList.toggle('armed', droneArmed);
  const sam = save.abilities.sam || 0;
  btn.textContent = droneArmed
    ? `SAM drone Lv ${sam} attached`
    : canBuy
      ? `Attach SAM drone Lv ${sam} · ${DRONE_COST} pts`
      : `Need ${DRONE_COST} pts for SAM drone`;
  $('drone-status').textContent = droneArmed
    ? `SAM drone level ${sam} ready. Upgrade it in the Hangar.`
    : 'Optional each round. Upgrade SAM drone in the Hangar for faster fire, twin missiles, and heavier hits.';
}

function refreshStats() {
  $('stat-tokens').textContent = formatTokens(save.testBalance);
  $('stat-points').textContent = `${save.points} pts`;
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
    : 'Check in today before starting a level.';
  $('btn-checkin').disabled = checked;
  $('btn-checkin').textContent = checked ? 'Done' : 'Check-in';
  if (save.wallet) {
    $('wallet-status').textContent = `Wallet connected: ${shortAddress(save.wallet)}. Play still uses the local test balance.`;
    $('btn-wallet').textContent = 'Linked';
  }
  drawMenuShip();
  refreshDroneButton();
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
  drawFighter(ctx, save.selectedSkin, w * 0.5, h * 0.52 + Math.sin(previewTick) * 4, 2.7);
}

function renderHangar() {
  const equipped = skinById(save.selectedSkin);
  $('hangar-skin-name').textContent = `Equipped: ${equipped.name}`;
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
    info.innerHTML = `<strong>${skin.name}</strong><small>${skin.blurb}</small>`;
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
        refreshStats();
      });
    }
    card.append(swatch, info, btn);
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
  droneArmed = false;
  const cfg = levelConfig(level);
  $('confirm-title').textContent = `Start level ${level}`;
  $('confirm-body').textContent = `Entry is ${formatTokens(ENTRY_COST)} from your local test balance. This level has gift crates worth about ${formatTokens(cfg.giftBudget)} in total, dropped across the fight. Test only. No real money is charged.`;
  refreshDroneButton();
  ui.confirm.classList.remove('hidden');
}

function startLevel(level) {
  if (droneArmed) {
    if (save.points < DRONE_COST) {
      toast('Not enough points to attach the drone.');
      droneArmed = false;
      refreshDroneButton();
      return;
    }
    save.points -= DRONE_COST;
  }
  save.testBalance = Number((save.testBalance - ENTRY_COST).toFixed(2));
  persist();
  refreshStats();
  lastLevel = level;
  show('play');
  $('btn-pause').textContent = '❚❚';
  game.startLevel(level, JSON.parse(JSON.stringify(save)), { drone: droneArmed });
  droneArmed = false;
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
    save.testBalance = Number((save.testBalance + 5).toFixed(2));
    persist();
    sfx.checkin();
    refreshStats();
    toast('Checked in. +5.00 test tokens added to the local test balance.');
  });
  $('btn-play').addEventListener('click', () => { sfx.ui(); renderLevels(); show('levels'); });
  $('btn-hangar').addEventListener('click', () => { sfx.ui(); renderHangar(); show('hangar'); });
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
  $('btn-drone').addEventListener('click', () => {
    if (droneArmed) {
      droneArmed = false;
    } else if (save.points >= DRONE_COST) {
      droneArmed = true;
    } else {
      toast(`Need ${DRONE_COST} points to attach the drone.`);
    }
    sfx.ui();
    refreshDroneButton();
  });
  $('btn-confirm-no').addEventListener('click', () => {
    droneArmed = false;
    ui.confirm.classList.add('hidden');
  });
  $('btn-confirm-yes').addEventListener('click', () => {
    ui.confirm.classList.add('hidden');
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
    $('hud-drone').classList.toggle('hidden', !state.drone);
    $('hud-drone').textContent = state.drone ? `SAM Lv ${state.droneLevel || 0}` : 'Drone';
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
    const points = report.kills * 3 + (report.won ? levelConfig(report.level).pointsClear : 10);
    save.points += points;
    const tokens = Number(report.gifts.toFixed(2));
    save.testBalance = Number((save.testBalance + tokens).toFixed(2));
    if (report.won) save.highestCleared = Math.max(save.highestCleared, report.level);
    persist();
    refreshStats();
    $('result-title').textContent = report.won ? 'Victory' : 'Game over';
    $('result-kicker').textContent = report.won ? 'Level clear' : 'Fighter down';
    $('result-score').textContent = String(report.score || 0);
    $('result-tokens').textContent = formatTokens(save.testBalance);
    $('result-best').textContent = `Level ${save.highestCleared}`;
    $('result-body').textContent = report.won
      ? `Level ${report.level} cleared. Only collected gift crates count.`
      : `Level ${report.level} failed. Collected test tokens and points are kept.`;
    const shots = report.shotStats || { total: 0, aimed: 0 };
    const aimedPct = shots.total ? Math.round((shots.aimed / shots.total) * 100) : 0;
    $('result-list').innerHTML = `
      <li>Kills: ${report.kills}</li>
      <li>Points earned: ${points}</li>
      <li>Gift crates: ${report.giftsTaken || 0} / ${report.giftTotal || 0}</li>
      <li>Test tokens collected: ${formatTokens(tokens)}</li>
      <li>Aimed enemy shots: ${aimedPct}% of ${shots.total}</li>
    `;
    $('btn-result-again').textContent = 'Continue';
    show('result');
  },
});

bind();
applySettings();
show('menu');
setInterval(() => {
  if (!$('hangar').classList.contains('hidden')) {
    previewTick += 0.12;
    drawHangarPreview();
  }
}, 50);
window.__basedforce = { save, game, music, startLevel, askStart };
