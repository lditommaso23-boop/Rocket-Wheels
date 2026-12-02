// PART 1 OF 5

// =====================================================
// ROCKET WHEELS - COMPLETE UPDATED JAVASCRIPT
// 5 laps, bot overtaking boosts, fixed rankings and rewards
// Garage, upgrades, bots, collisions, bosses, multiplayer
// AFK chamber, race results, saving and dual music system
// Four-button mobile touch controls
// =====================================================

const $ = (id) => document.getElementById(id);

const canvas = $('raceCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const garageCanvas = $('garageCanvas');
const gctx = garageCanvas ? garageCanvas.getContext('2d') : null;

if (!canvas || !ctx || !garageCanvas || !gctx) {
  console.error('Rocket Wheels could not find raceCanvas or garageCanvas. Check your HTML panel.');
}

const SAVE_KEY = 'rocketWheels_v1';
const OLD_SAVE_KEY = 'pocketRacers_v1';

const TRACK_SAMPLES = 1000;
const ROAD_WIDTH = 170;
const ROAD_HALF = ROAD_WIDTH / 2;
const WALL_LIMIT = ROAD_HALF - 16;
const LAP_COUNT = 5;

const freshSave = () => ({
  cash: 0,
  bossesDefeated: [],
  afkTotal: 0,
  owned: {
    body: ['Starter Body'],
    engine: ['Starter Engine'],
    wheels: ['Starter Wheels'],
    trail: ['Starter Trail'],
  },
  equipped: {
    body: 'Starter Body',
    engine: 'Starter Engine',
    wheels: 'Starter Wheels',
    trail: 'Starter Trail',
  },
});

let save = freshSave();

// =====================================================
// SAVING AND LOADING
// =====================================================

function loadSave() {
  try {
    let stored = localStorage.getItem(SAVE_KEY);

    if (!stored) stored = localStorage.getItem(OLD_SAVE_KEY);

    const old = stored ? JSON.parse(stored) : null;
    if (!old || typeof old !== 'object') return;

    save.cash = Number.isFinite(Number(old.cash))
      ? Math.max(0, Number(old.cash)) : 0;

    save.afkTotal = Number.isFinite(Number(old.afkTotal))
      ? Math.max(0, Number(old.afkTotal)) : 0;

    save.bossesDefeated = Array.isArray(old.bossesDefeated)
      ? old.bossesDefeated : [];

    ['body', 'engine', 'wheels', 'trail'].forEach((category) => {
      if (old.owned && Array.isArray(old.owned[category])) {
        save.owned[category] = old.owned[category];
      }

      if (old.equipped && typeof old.equipped[category] === 'string') {
        save.equipped[category] = old.equipped[category];
      }
    });
  } catch (error) {
    console.warn('Starting a new Rocket Wheels save.', error);
  }
}

loadSave();

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (error) {
    console.warn('Could not save Rocket Wheels.', error);
  }
  updateCash();
}

function updateCash() {
  const cashElement = $('cash');
  if (cashElement) cashElement.textContent = Math.floor(save.cash);
}

function addCash(amount) {
  save.cash += amount;
  saveGame();
}

function multiplier() {
  return 1 + save.bossesDefeated.length * 0.25;
}

// =====================================================
// UPGRADES
// =====================================================

const upgrades = {
  body: [
    { name: 'Starter Body', rarity: 'Common', price: 0, color: '#ffe13b', shape: 'normal', speedBonus: 1 },
    { name: 'Sport Body', rarity: 'Uncommon', price: 150, color: '#42c9ff', shape: 'sport', speedBonus: 2 },
    { name: 'Racer Body', rarity: 'Rare', price: 350, color: '#ff5656', shape: 'low', speedBonus: 3 },
    { name: 'Aero Body', rarity: 'Epic', price: 700, color: '#a56cff', shape: 'aero', speedBonus: 4 },
    { name: 'Pro Body', rarity: 'Legendary', price: 1200, color: '#ff9c32', shape: 'wide', speedBonus: 5 },
    { name: 'Mythic Body', rarity: 'Mythic', price: 2000, color: '#ff4edb', shape: 'mythic', speedBonus: 6 },
  ],

  engine: [
    { name: 'Starter Engine', rarity: 'Common', price: 0, power: 0, speedBonus: 2 },
    { name: 'Turbo Engine', rarity: 'Uncommon', price: 150, power: 20, speedBonus: 4 },
    { name: 'Racing Engine', rarity: 'Rare', price: 350, power: 45, speedBonus: 6 },
    { name: 'V8 Engine', rarity: 'Epic', price: 700, power: 75, speedBonus: 8 },
    { name: 'Rocket Engine', rarity: 'Legendary', price: 1200, power: 110, speedBonus: 10 },
    { name: 'Mythic Engine', rarity: 'Mythic', price: 2000, power: 150, speedBonus: 12 },
  ],

  wheels: [
    { name: 'Starter Wheels', rarity: 'Common', price: 0, grip: 0.62, speedBonus: 1.5 },
    { name: 'Street Wheels', rarity: 'Uncommon', price: 150, grip: 0.82, speedBonus: 2 },
    { name: 'Sport Wheels', rarity: 'Rare', price: 350, grip: 0.92, speedBonus: 2.5 },
    { name: 'Racing Wheels', rarity: 'Epic', price: 700, grip: 1.04, speedBonus: 3 },
    { name: 'Pro Wheels', rarity: 'Legendary', price: 1200, grip: 1.12, speedBonus: 3.5 },
    { name: 'Mythic Wheels', rarity: 'Mythic', price: 2000, grip: 1.18, speedBonus: 4 },
  ],

  trail: [
    { name: 'Starter Trail', rarity: 'Common', price: 0, color: '#ffffff', speedBonus: 0 },
    { name: 'Blue Trail', rarity: 'Uncommon', price: 100, color: '#42d9ff', speedBonus: 0.5 },
    { name: 'Red Trail', rarity: 'Rare', price: 250, color: '#ff5555', speedBonus: 1 },
    { name: 'Purple Trail', rarity: 'Epic', price: 500, color: '#bd65ff', speedBonus: 1.5 },
    { name: 'Gold Trail', rarity: 'Legendary', price: 900, color: '#ffce42', speedBonus: 2 },
    { name: 'Rainbow Trail', rarity: 'Mythic', price: 1500, color: 'rainbow', speedBonus: 2.5 },
  ],
};

const rarityColors = {
  Common: '#b7c1d8',
  Uncommon: '#54d99a',
  Rare: '#50aaff',
  Epic: '#c47bff',
  Legendary: '#ffb84f',
  Mythic: '#ff68ca',
};

function normalizeCategory(category) {
  const aliases = {
    body: 'body', bodies: 'body',
    engine: 'engine', engines: 'engine',
    wheel: 'wheels', wheels: 'wheels',
    trail: 'trail', trails: 'trail',
  };

  return aliases[String(category).toLowerCase()] || null;
}

function getUpgrade(category) {
  const key = normalizeCategory(category);

  if (!key || !Array.isArray(upgrades[key])) {
    console.error('Unknown upgrade category:', category);
    return {
      name: 'Starter',
      speedBonus: 0,
      grip: 1,
      color: '#ffe13b',
      shape: 'normal',
    };
  }

  return upgrades[key].find(
    (item) => item.name === save.equipped[key]
  ) || upgrades[key][0];
}

function playerMaxSpeed() {
  return 75
    + getUpgrade('body').speedBonus
    + getUpgrade('wheels').speedBonus
    + getUpgrade('engine').speedBonus
    + getUpgrade('trail').speedBonus;
}

function totalSpeedBonus() {
  return playerMaxSpeed() - 75;
}

['body', 'engine', 'wheels', 'trail'].forEach((category) => {
  if (!Array.isArray(save.owned[category])) {
    save.owned[category] = [upgrades[category][0].name];
  }

  if (!save.owned[category].includes(upgrades[category][0].name)) {
    save.owned[category].unshift(upgrades[category][0].name);
  }

  if (!save.owned[category].includes(save.equipped[category])) {
    save.equipped[category] = upgrades[category][0].name;
  }
});

function refreshUpgradeDisplays() {
  drawGarage();
  drawShop();
}

// =====================================================
// BOT SPEED SETTINGS
// =====================================================

const botSpeedSettings = {
  easy: [65, 70, 75, 80],
  medium: [95, 100, 105, 110],
  hard: [130, 135, 140, 145],
};

function updateBotSpeedDisplay() {
  const difficultySelect = $('difficultySelect');
  if (!difficultySelect) return;

  let display = $('botSpeedDisplay');

  if (!display) {
    display = document.createElement('div');
    display.id = 'botSpeedDisplay';
    display.style.padding = '12px';
    display.style.marginTop = '10px';
    display.style.borderRadius = '10px';
    display.style.background = '#30284f';
    display.style.color = 'white';
    display.style.lineHeight = '1.8';
    display.style.fontFamily = 'Arial, sans-serif';
    difficultySelect.insertAdjacentElement('afterend', display);
  }

  const selected = difficultySelect.value;
  const speeds = botSpeedSettings[selected] || botSpeedSettings.easy;

  display.innerHTML = `
    <b>🏎️ BOT TOP SPEEDS — ${selected.toUpperCase()}</b><br>
    <span style="color:#f04444">Bot 1:</span> ${speeds[0]}<br>
    <span style="color:#3198ff">Bot 2:</span> ${speeds[1]}<br>
    <span style="color:#35c96b">Bot 3:</span> ${speeds[2]}<br>
    <span style="color:#a45cff">Bot 4:</span> ${speeds[3]}<br>
    <small>Some bots can temporarily boost while overtaking.</small>
  `;
}

if ($('difficultySelect')) {
  $('difficultySelect').addEventListener('change', updateBotSpeedDisplay);
}

// =====================================================
// ROCKET WHEELS DUAL MUSIC SYSTEM
// =====================================================

const MENU_MUSIC_URL =
  'https://raw.githubusercontent.com/lditommaso23-boop/Rocket-Wheels-Music/133fe001754b731be4ea1310ff38ab834f1186ea/whispers_of_the_verdant_grove.wav';

const RACE_MUSIC_URL =
  'https://raw.githubusercontent.com/lditommaso23-boop/Rocket-Wheels-Music/488a28c02d0a3fdab92110e34688247e444caa54/apex_afterdark_phonk.wav';

const menuMusic = new Audio(MENU_MUSIC_URL);
const raceMusic = new Audio(RACE_MUSIC_URL);

menuMusic.loop = true;
raceMusic.loop = true;
menuMusic.volume = 0;
raceMusic.volume = 0;
menuMusic.preload = 'auto';
raceMusic.preload = 'auto';

let musicEnabled = true;
let musicVolume = 0.45;
const musicFadeFrames = new Map();

function fadeAudioTo(audio, target, duration = 900, pauseAfter = false) {
  target = Math.max(0, Math.min(1, Number(target) || 0));

  if (musicFadeFrames.has(audio)) {
    cancelAnimationFrame(musicFadeFrames.get(audio));
    musicFadeFrames.delete(audio);
  }

  const startVolume = Math.max(0, Math.min(1, Number(audio.volume) || 0));
  const startTime = performance.now();

  function fadeStep(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    const nextVolume = startVolume + (target - startVolume) * progress;
    audio.volume = Math.max(0, Math.min(1, nextVolume));

    if (progress < 1) {
      musicFadeFrames.set(audio, requestAnimationFrame(fadeStep));
    } else {
      musicFadeFrames.delete(audio);
      audio.volume = Math.max(0, Math.min(1, target));
      if (pauseAfter && target === 0) audio.pause();
    }
  }

  musicFadeFrames.set(audio, requestAnimationFrame(fadeStep));
}

function getMusicForScreen(screenName) {
  if (screenName === 'home' || screenName === 'garage') return menuMusic;
  if (screenName === 'race') return raceMusic;
  return null;
}

function updateRocketMusic(screenName) {
  if (!musicEnabled) {
    fadeAudioTo(menuMusic, 0, 700, true);
    fadeAudioTo(raceMusic, 0, 700, true);
    return;
  }

  const selectedMusic = getMusicForScreen(screenName);

  if (!selectedMusic) {
    fadeAudioTo(menuMusic, 0, 700, true);
    fadeAudioTo(raceMusic, 0, 700, true);
    return;
  }

  const otherMusic = selectedMusic === menuMusic ? raceMusic : menuMusic;
  fadeAudioTo(otherMusic, 0, 900, true);

  if (selectedMusic.paused) {
    selectedMusic.play().then(() => {
      if (musicEnabled) fadeAudioTo(selectedMusic, musicVolume, 1200);
    }).catch((error) => {
      console.log('Music waiting for player interaction:', error);
    });
  } else {
    fadeAudioTo(selectedMusic, musicVolume, 900);
  }
}

// =====================================================
// MUSIC CONTROLS - DESKTOP AND MOBILE
// =====================================================

function syncMusicButtons() {
  const desktopButton = $('musicToggle');
  const mobileButton = $('mobileMusicButton');

  if (desktopButton) {
    desktopButton.textContent = musicEnabled ? '🎵 Music: ON' : '🔇 Music: OFF';
  }

  if (mobileButton) {
    mobileButton.textContent = musicEnabled ? '🎵' : '🔇';
    mobileButton.setAttribute('aria-label', musicEnabled ? 'Turn music off' : 'Turn music on');
    mobileButton.title = musicEnabled ? 'Music ON' : 'Music OFF';
  }
}

function toggleRocketMusic() {
  musicEnabled = !musicEnabled;
  syncMusicButtons();
  updateRocketMusic(currentScreen);
}

function createMusicControls() {
  if ($('rocketMusicControls')) return;

  const panel = document.createElement('div');
  panel.id = 'rocketMusicControls';

  panel.style.cssText = `
    position: fixed;
    right: 15px;
    bottom: 15px;
    z-index: 9999;
    background: rgba(27, 24, 49, 0.95);
    color: white;
    padding: 12px;
    border: 2px solid #ffe13b;
    border-radius: 12px;
    font-family: Arial, sans-serif;
    display: flex;
    align-items: center;
    gap: 10px;
    box-shadow: 0 4px 15px rgba(0,0,0,.4);
  `;

  const button = document.createElement('button');
  button.id = 'musicToggle';
  button.style.cssText = `
    padding: 8px 12px;
    border: none;
    border-radius: 7px;
    background: #ffe13b;
    color: #24212f;
    font-weight: bold;
    cursor: pointer;
  `;

  const volume = document.createElement('input');
  volume.id = 'musicVolume';
  volume.type = 'range';
  volume.min = '0';
  volume.max = '100';
  volume.value = '45';
  volume.title = 'Music volume';

  panel.append(button, volume);
  document.body.appendChild(panel);

  button.addEventListener('click', toggleRocketMusic);

  volume.addEventListener('input', () => {
    musicVolume = Number(volume.value) / 100;
    const activeMusic = getMusicForScreen(currentScreen);

    if (musicEnabled && activeMusic && !activeMusic.paused) {
      activeMusic.volume = musicVolume;
    }
  });

  syncMusicButtons();
}

createMusicControls();

const mobileMusicButton = $('mobileMusicButton');

if (mobileMusicButton) {
  mobileMusicButton.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleRocketMusic();
  });
}

// =====================================================
// BROWSER AUDIO UNLOCK
// =====================================================

function unlockRocketMusic() {
  const activeMusic = getMusicForScreen(currentScreen);

  if (musicEnabled && activeMusic && activeMusic.paused) {
    updateRocketMusic(currentScreen);
  }
}

document.addEventListener('pointerdown', unlockRocketMusic);
document.addEventListener('keydown', unlockRocketMusic);

// =====================================================
// NAVIGATION
// =====================================================

let currentScreen = 'home';

function showScreen(name) {
  if (currentScreen === 'afk' && name !== 'afk') stopAfk();

  document.querySelectorAll('.screen').forEach((screen) => {
    screen.classList.remove('active');
  });

  const target = $(name);

  if (!target) {
    console.warn('Screen not found:', name);
    return;
  }

  target.classList.add('active');
  currentScreen = name;

  updateRocketMusic(name);
  updateTouchArrowVisibility(name);

  const musicPanel = $('rocketMusicControls');
  if (musicPanel) musicPanel.style.display = name === 'race' ? 'none' : 'flex';

  if (name === 'garage') drawGarage();
  if (name === 'shop') drawShop();
  if (name === 'bossMenu') drawBosses();
  if (name === 'afk') enterAfk();
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-screen]');
  if (!button) return;

  event.preventDefault();
  showScreen(button.dataset.screen);
});

// =====================================================
// MOBILE FOUR-ARROW TOUCH CONTROLS
// =====================================================

const touchInput = { up: false, down: false, left: false, right: false };

function resetTouchArrows() {
  touchInput.up = false;
  touchInput.down = false;
  touchInput.left = false;
  touchInput.right = false;

  ['touchUp', 'touchDown', 'touchLeft', 'touchRight'].forEach((id) => {
    const button = $(id);
    if (button) button.classList.remove('pressed');
  });
}

function createTouchArrowControls() {
  const controls = [
    ['touchUp', 'up'],
    ['touchDown', 'down'],
    ['touchLeft', 'left'],
    ['touchRight', 'right'],
  ];

  controls.forEach(([id, direction]) => {
    const button = $(id);
    if (!button) return;

    button.style.touchAction = 'none';

    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      touchInput[direction] = true;
      button.classList.add('pressed');

      try {
        button.setPointerCapture(event.pointerId);
      } catch (error) {}
    });

    const release = (event) => {
      event.preventDefault();
      touchInput[direction] = false;
      button.classList.remove('pressed');
    };

    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', () => {
      touchInput[direction] = false;
      button.classList.remove('pressed');
    });
  });
}

function updateTouchArrowVisibility(screenName) {
  const controls = document.querySelector('.mobile-controls');
  if (!controls) return;

  const isSmallScreen = window.matchMedia('(max-width: 900px)').matches;
  const shouldShow = screenName === 'race' && isSmallScreen;

  controls.style.display = shouldShow ? 'flex' : 'none';

  if (!shouldShow) resetTouchArrows();
}

createTouchArrowControls();
setupTouchTransparency();

window.addEventListener('resize', () => {
  updateTouchArrowVisibility(currentScreen);
});

window.addEventListener('blur', resetTouchArrows);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetTouchArrows();
});// =====================================================
// CAR DRAWING
// =====================================================

const botColors = [
  '#f04444',
  '#3198ff',
  '#35c96b',
  '#a45cff',
  '#ff9b32',
  '#ffdf38',
];

function drawCar(context, x, y, angle, kind = 'player', scale = 1) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(scale, scale);

  const body = kind === 'player' ? getUpgrade('body') : null;
  const color = body ? body.color : kind;
  const shape = body ? body.shape : 'normal';

  context.fillStyle = '#20212b';
  context.fillRect(-13, -13, 10, 6);
  context.fillRect(8, -13, 10, 6);
  context.fillRect(-13, 8, 10, 6);
  context.fillRect(8, 8, 10, 6);

  context.fillStyle = '#171a24';
  context.fillRect(-21, -10, 5, 20);

  context.fillStyle = color;
  context.beginPath();

  if (shape === 'sport' || shape === 'aero') {
    context.moveTo(22, 0);
    context.lineTo(12, -9);
    context.lineTo(-15, -8);
    context.lineTo(-20, 0);
    context.lineTo(-15, 8);
    context.lineTo(12, 9);
  } else if (shape === 'low') {
    context.moveTo(21, 0);
    context.lineTo(12, -7);
    context.lineTo(-19, -7);
    context.lineTo(-21, 0);
    context.lineTo(-19, 7);
    context.lineTo(12, 7);
  } else if (shape === 'wide' || shape === 'mythic') {
    context.moveTo(20, 0);
    context.lineTo(12, -12);
    context.lineTo(-15, -12);
    context.lineTo(-20, 0);
    context.lineTo(-15, 12);
    context.lineTo(12, 12);
  } else {
    context.rect(-18, -9, 38, 18);
  }

  context.closePath();
  context.fill();

  context.fillStyle = 'rgba(255,255,255,.75)';
  context.fillRect(1, -6, 9, 12);

  context.fillStyle = '#fff4a6';
  context.fillRect(16, -6, 3, 4);
  context.fillRect(16, 2, 3, 4);

  context.fillStyle = '#24242c';
  context.fillRect(-20, -12, 5, 24);

  context.restore();
}

// =====================================================
// GARAGE
// =====================================================

function drawGarage() {
  if (!gctx) return;

  gctx.fillStyle = '#39345f';
  gctx.fillRect(0, 0, 520, 300);

  gctx.fillStyle = '#51477d';
  gctx.fillRect(0, 205, 520, 95);

  for (let x = 15; x < 520; x += 50) {
    gctx.fillStyle = 'rgba(255,255,255,.07)';
    gctx.fillRect(x, 0, 2, 300);
  }

  gctx.fillStyle = '#f9d875';
  gctx.font = 'bold 17px Arial';
  gctx.textAlign = 'center';
  gctx.fillText('ROCKET WHEELS GARAGE', 260, 35);

  drawCar(gctx, 260, 155, 0, 'player', 2.2);

  gctx.save();
  gctx.fillStyle = '#ffffff';
  gctx.font = 'bold 18px Arial';
  gctx.textAlign = 'center';
  gctx.shadowColor = '#000000';
  gctx.shadowBlur = 4;
  gctx.fillText('TOTAL SPEED: ' + playerMaxSpeed().toFixed(1), 260, 250);
  gctx.restore();

  const carName = $('garageCarName');
  if (carName) carName.textContent = getUpgrade('body').name;

  const list = $('garageUpgrades');
  if (!list) return;

  list.innerHTML = '';

  Object.entries(save.equipped).forEach(([category, name]) => {
    const upgrade = getUpgrade(category);
    const bonus = Number(upgrade.speedBonus) || 0;

    const row = document.createElement('div');
    row.className = 'equipped-row';
    row.innerHTML = `
      <b>${category.toUpperCase()}</b><br>
      ${name}<br>
      <span style="color:#54e69a;font-weight:bold">+${bonus} Speed</span>
    `;

    list.appendChild(row);
  });

  const speed = document.createElement('div');
  speed.className = 'equipped-row';
  speed.innerHTML = `
    <b>TOTAL SPEED INCREASE</b><br>
    <span style="color:#54e69a;font-weight:bold">+${totalSpeedBonus().toFixed(1)} Speed</span><br>
    <b>MAX SPEED</b><br>
    ${playerMaxSpeed().toFixed(1)}
  `;

  list.appendChild(speed);
}

// =====================================================
// SHOP
// =====================================================

let shopCategory = 'body';

const shopTabs = $('shopTabs');

if (shopTabs) {
  shopTabs.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      const category = normalizeCategory(button.dataset.category);
      if (!category) return;

      shopCategory = category;
      drawShop();
    });
  });
}

function drawShop() {
  const tabs = $('shopTabs');
  const heading = $('shopHeading');
  const list = $('shopList');

  if (!tabs || !heading || !list) return;

  tabs.querySelectorAll('button').forEach((button) => {
    button.classList.toggle(
      'selected',
      normalizeCategory(button.dataset.category) === shopCategory
    );
  });

  const names = {
    body: '🚘 Car Bodies',
    engine: '⚡ Engines',
    wheels: '🛞 Wheels',
    trail: '✨ Trails',
  };

  heading.innerHTML = `<h3>${names[shopCategory]}</h3>`;

  const speedInfo = document.createElement('div');
  speedInfo.className = 'shop-speed-info';
  speedInfo.style.padding = '10px';
  speedInfo.style.marginBottom = '12px';
  speedInfo.style.borderRadius = '10px';
  speedInfo.style.background = '#30284f';
  speedInfo.style.color = '#ffffff';
  speedInfo.style.fontWeight = 'bold';
  speedInfo.textContent =
    `🚀 Current Total Speed: ${playerMaxSpeed().toFixed(1)}`;

  list.innerHTML = '';
  list.appendChild(speedInfo);

  upgrades[shopCategory].forEach((item) => {
    const owned = save.owned[shopCategory].includes(item.name);
    const equipped = save.equipped[shopCategory] === item.name;

    const card = document.createElement('div');
    card.className = 'shop-item';

    const title = document.createElement('h3');
    title.textContent = item.name;

    const rarity = document.createElement('p');
    rarity.className = 'rarity';
    rarity.style.color = rarityColors[item.rarity];
    rarity.textContent = item.rarity;

    const price = document.createElement('p');
    price.textContent = item.price === 0
      ? 'Free starter upgrade'
      : `$${item.price}`;

    const bonus = document.createElement('p');
    bonus.textContent = `Speed bonus: +${item.speedBonus}`;

    const button = document.createElement('button');

    if (equipped) {
      button.textContent = '✓ Equipped';
      button.disabled = true;
    } else if (owned) {
      button.textContent = 'Equip';

      button.addEventListener('click', () => {
        save.equipped[shopCategory] = item.name;
        saveGame();
        refreshUpgradeDisplays();
      });
    } else {
      button.textContent = 'Buy Upgrade';

      button.addEventListener('click', () => {
        if (save.cash < item.price) {
          alert('You need more cash!');
          return;
        }

        save.cash -= item.price;

        if (!save.owned[shopCategory].includes(item.name)) {
          save.owned[shopCategory].push(item.name);
        }

        save.equipped[shopCategory] = item.name;

        saveGame();
        refreshUpgradeDisplays();
      });
    }

    card.append(title, rarity, price, bonus, button);
    list.appendChild(card);
  });
}

// =====================================================
// BOSSES
// =====================================================

const bosses = [
  { id: 'common', name: 'Rookie Rex', rarity: 'Common', speed: 75, grip: 0.62, reward: 75, color: '#f2df48' },
  { id: 'uncommon', name: 'Turbo Tina', rarity: 'Uncommon', speed: 85, grip: 0.75, reward: 125, color: '#48d9a1' },
  { id: 'rare', name: 'Racing Ron', rarity: 'Rare', speed: 100, grip: 0.86, reward: 200, color: '#4b9fff' },
  { id: 'epic', name: 'Violet Viper', rarity: 'Epic', speed: 120, grip: 0.96, reward: 300, color: '#b77aff' },
  { id: 'legendary', name: 'Golden Gear', rarity: 'Legendary', speed: 145, grip: 1.08, reward: 450, color: '#ffae39' },
  { id: 'mythic', name: 'Mythic Max', rarity: 'Mythic', speed: 170, grip: 1.18, reward: 650, color: '#ff5cce' },
];

let selectedBoss = null;

function drawBosses() {
  const multiplierDisplay = $('multiplierDisplay');
  const bossProgress = $('bossProgress');
  const list = $('bossList');

  if (multiplierDisplay) {
    multiplierDisplay.textContent = 'x' + multiplier().toFixed(2);
  }

  if (bossProgress) {
    bossProgress.textContent =
      `${save.bossesDefeated.length} / 6 bosses defeated`;
  }

  if (!list) return;

  list.innerHTML = '';

  bosses.forEach((boss) => {
    const defeated = save.bossesDefeated.includes(boss.id);

    const card = document.createElement('div');
    card.className = 'boss-card' + (defeated ? ' defeated' : '');

    const title = document.createElement('h3');
    title.textContent = boss.name;

    const details = document.createElement('p');
    details.textContent =
      `${boss.rarity} Boss · Speed ${boss.speed} · Reward $${boss.reward}`;

    const status = document.createElement('p');
    status.textContent = defeated ? '✓ Defeated' : 'Not defeated yet';

    const button = document.createElement('button');
    button.textContent = defeated ? 'Challenge Again' : 'Challenge Boss';

    button.addEventListener('click', () => {
      selectedBoss = boss;
      startRace(true);
    });

    card.append(title, details, status, button);
    list.appendChild(card);
  });
}

// =====================================================
// TRACK GENERATION - OVAL, TRIANGLE, SQUARE AND TRAPEZOID
// =====================================================

let trackPath = [];
let trackType = 'oval';
let trackLength = 0;

function buildTrack() {
  const selectedTrack = $('trackSelect')?.value || 'oval';
  trackType = selectedTrack;

  const source = [];
  const samples = TRACK_SAMPLES;

  let vertices;

  if (trackType === 'triangle') {
    vertices = [
      { x: 500, y: 100 },
      { x: 830, y: 550 },
      { x: 170, y: 550 },
    ];
  } else if (trackType === 'square') {
    vertices = [
      { x: 200, y: 100 },
      { x: 800, y: 100 },
      { x: 800, y: 550 },
      { x: 200, y: 550 },
    ];
  } else if (trackType === 'trapezoid') {
    vertices = [
      { x: 350, y: 100 },
      { x: 650, y: 100 },
      { x: 850, y: 550 },
      { x: 150, y: 550 },
    ];
  }

  if (vertices) {
    const count = vertices.length;

    for (let i = 0; i < samples; i++) {
      const position = (i / samples) * count;
      const segment = Math.floor(position);
      const t = position - segment;

      const p0 = vertices[(segment - 1 + count) % count];
      const p1 = vertices[segment % count];
      const p2 = vertices[(segment + 1) % count];
      const p3 = vertices[(segment + 2) % count];

      const t2 = t * t;
      const t3 = t2 * t;

      source.push({
        x: 0.5 * (
          2 * p1.x +
          (-p0.x + p2.x) * t +
          (2*p0.x - 5*p1.x + 4*p2.x - p3.x) * t2 +
          (-p0.x + 3*p1.x - 3*p2.x + p3.x) * t3
        ),
        y: 0.5 * (
          2 * p1.y +
          (-p0.y + p2.y) * t +
          (2*p0.y - 5*p1.y + 4*p2.y - p3.y) * t2 +
          (-p0.y + 3*p1.y - 3*p2.y + p3.y) * t3
        )
      });
    }
  } else {
    for (let i = 0; i < samples; i++) {
      const angle = (i / samples) * Math.PI * 2;
      source.push({
        x: 500 + Math.cos(angle) * 315,
        y: 325 + Math.sin(angle) * 205,
      });
    }
  }

  let startIndex = 0;
  let best = Infinity;

  source.forEach((point, index) => {
    const score =
      Math.abs(point.x - 500) +
      Math.abs(point.y - 130) * 2;

    if (score < best) {
      best = score;
      startIndex = index;
    }
  });

  const forward = source.slice(startIndex)
    .concat(source.slice(0, startIndex));

  if (forward[1].x >= forward[0].x) {
    trackPath = forward;
  } else {
    trackPath = [source[startIndex]]
      .concat(source.slice(0, startIndex).reverse())
      .concat(source.slice(startIndex + 1).reverse());
  }

  trackLength = 0;

  for (let i = 0; i < samples; i++) {
    const a = trackPath[i];
    const b = trackPath[(i + 1) % samples];
    trackLength += Math.hypot(b.x - a.x, b.y - a.y);
  }
}

function trackPoint(progress, lane = 0) {
  const t = ((progress % 1) + 1) % 1;
  const scaled = t * TRACK_SAMPLES;
  const index = Math.floor(scaled) % TRACK_SAMPLES;
  const next = (index + 1) % TRACK_SAMPLES;
  const fraction = scaled - Math.floor(scaled);

  const a = trackPath[index];
  const b = trackPath[next];

  const x = a.x + (b.x - a.x) * fraction;
  const y = a.y + (b.y - a.y) * fraction;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;

  const nx = -dy / length;
  const ny = dx / length;

  return {
    x: x + nx * lane,
    y: y + ny * lane,
    nx,
    ny,
  };
}

function trackAngle(progress) {
  const a = trackPoint(progress);
  const b = trackPoint(progress + 0.002);
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function nearestTrackPosition(x, y) {
  let bestIndex = 0;
  let bestDistance = Infinity;

  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const point = trackPath[i];
    const distance = (point.x - x) ** 2 + (point.y - y) ** 2;

    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }

  const point = trackPath[bestIndex];
  const next = trackPath[(bestIndex + 1) % TRACK_SAMPLES];

  const dx = next.x - point.x;
  const dy = next.y - point.y;
  const length = Math.hypot(dx, dy) || 1;

  const nx = -dy / length;
  const ny = dx / length;
  const offset = (x - point.x) * nx + (y - point.y) * ny;

  return {
    progress: bestIndex / TRACK_SAMPLES,
    offset,
    x: point.x,
    y: point.y,
    nx,
    ny,
  };
}// =====================================================
// FLOWERS AND TRACK DRAWING
// =====================================================

function drawFlower(x, y, size, seed) {
  if (!ctx) return;

  ctx.save();
  ctx.translate(x, y);

  const colors = [
    '#ff72a5',
    '#fff07a',
    '#b88aff',
    '#ffffff',
    '#ff9b58',
  ];

  const color = colors[seed % colors.length];

  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(
      Math.cos(angle) * size,
      Math.sin(angle) * size,
      size * 0.55,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.fillStyle = '#ffe05b';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function strokeTrack(color, width) {
  if (!ctx || !trackPath.length) return;

  ctx.beginPath();

  trackPath.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });

  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawTrack() {
  if (!ctx) return;

  const backgroundSelect = $('backgroundSelect');
  const background = backgroundSelect ? backgroundSelect.value : 'normal';

  if (background === 'city') ctx.fillStyle = '#606a80';
  else if (background === 'desert') ctx.fillStyle = '#c8a66c';
  else ctx.fillStyle = '#659d64';

  ctx.fillRect(0, 0, 1000, 650);

  if (background === 'city') {
    ctx.fillStyle = '#737f91';

    for (let i = 0; i < 18; i++) {
      ctx.fillRect((i * 83) % 1000, (i * 113) % 650, 30, 22);
    }
  }

  if (background === 'desert') {
    ctx.fillStyle = 'rgba(255,240,170,.25)';

    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(i * 91, (i * 73) % 650, 35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  strokeTrack('#283f37', ROAD_WIDTH + 34);
  strokeTrack('#d6dce4', ROAD_WIDTH + 22);
  strokeTrack('#ed554f', ROAD_WIDTH + 14);
  strokeTrack('#ffffff', ROAD_WIDTH + 7);
  strokeTrack('#414957', ROAD_WIDTH);

  ctx.setLineDash([14, 17]);
  strokeTrack('rgba(255,255,255,.3)', 2);
  ctx.setLineDash([]);

  const start = trackPoint(0);
  const angle = trackAngle(0);

  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(angle);

  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 ? '#20232b' : '#ffffff';
    ctx.fillRect(-5, -ROAD_HALF + i * 10, 10, 10);
  }

  ctx.restore();

  for (let i = 0; i < 90; i++) {
    const point = trackPoint(i / 90, ROAD_HALF + 45);

    ctx.fillStyle = ['#ffcb55', '#fa668f', '#ffffff', '#65c5ff'][i % 4];
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 150; i++) {
    const progress = i / 150;
    const outside = trackPoint(progress, ROAD_HALF + 40);
    const inside = trackPoint(progress, -ROAD_HALF - 40);

    drawFlower(outside.x, outside.y, 5, i);
    drawFlower(inside.x, inside.y, 5, i + 2);
  }
}

// =====================================================
// RACE STATE AND CAR CREATION
// =====================================================

let cars = [];
let raceRunning = false;
let animationId = null;
let lastFrame = 0;
let raceStartTime = 0;
let raceMode = 'normal';
let raceFinished = false;

let raceCountdown = 3;
let raceCountdownActive = false;
let raceGoTimer = 0;
const RACE_COUNTDOWN_SECONDS = 3;
const RACE_GO_DISPLAY_SECONDS = 0.5;

const keys = {};

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();

  if ([
    'arrowup',
    'arrowdown',
    'arrowleft',
    'arrowright',
    ' ',
  ].includes(key)) {
    event.preventDefault();
  }

  keys[key] = true;
});

window.addEventListener('keyup', (event) => {
  keys[event.key.toLowerCase()] = false;
});

function createCar(options) {
  const point = trackPoint(options.progress, options.lane);

  return {
    name: options.name,
    color: options.color,
    isPlayer: !!options.isPlayer,
    playerNumber: options.playerNumber || 0,
    isBoss: !!options.isBoss,

    preferredLane: options.lane,
    lane: options.lane,
    targetLane: options.lane,
    passingTimer: 0,
    passingCooldown: 0,
    blockingTimer: 0,
    blockingCooldown: 0,

    boostTimer: 0,
    boostCooldown: 1 + Math.random() * 2,
    boostMultiplier: 1,

    progress: options.progress,
    previousProgress: options.progress,

    x: point.x,
    y: point.y,
    angle: trackAngle(options.progress),

    speed: 0,
    maxSpeed: options.maxSpeed,
    acceleration: options.acceleration || 90,
    grip: options.grip || 1,

    laps: 0,
    finished: false,
    finishTime: 0,

    trail: [],

    spinTimer: 0,
    spinAngle: 0,
    spinDirection: 1,

    collisionCooldown: 1.5,
  };
}

// =====================================================
// RACE START
// =====================================================

function startRace(isBossRace = false) {
  if (raceRunning) return;

  if (isBossRace && !selectedBoss) {
    console.warn('No boss selected.');
    return;
  }

  raceMode = isBossRace ? 'boss' : 'normal';
  buildTrack();
  cars = [];
  resetTouchArrows();

  const playerSpeed = playerMaxSpeed();
  const playerCount = $('playerCount');

  cars.push(createCar({
    name: 'Player 1',
    isPlayer: true,
    playerNumber: 1,
    color: '#ffe13b',
    progress: 0.965,
    lane: -34,
    maxSpeed: playerSpeed,
    grip: getUpgrade('wheels').grip,
  }));

  if (!isBossRace && playerCount && playerCount.value === '2') {
    cars.push(createCar({
      name: 'Player 2',
      isPlayer: true,
      playerNumber: 2,
      color: '#39d8ff',
      progress: 0.965,
      lane: 34,
      maxSpeed: playerSpeed,
      grip: getUpgrade('wheels').grip,
    }));
  }

  if (isBossRace && selectedBoss) {
    cars.push(createCar({
      name: selectedBoss.name,
      color: selectedBoss.color,
      isBoss: true,
      progress: 0.965,
      lane: 35,
      maxSpeed: selectedBoss.speed,
      grip: selectedBoss.grip,
      acceleration: 100,
    }));
  } else {
    const difficultySelect = $('difficultySelect');
    const difficulty = difficultySelect ? difficultySelect.value : 'easy';
    const speeds = botSpeedSettings[difficulty] || botSpeedSettings.easy;
    const botLanes = [-65, -20, 25, 65];

    for (let i = 0; i < 4; i++) {
      cars.push(createCar({
        name: `Bot ${i + 1}`,
        color: botColors[i],
        progress: 0.965,
        lane: botLanes[i],
        maxSpeed: speeds[i],
        grip: 0.9,
        acceleration: 90 + i * 4,
      }));
    }
  }

  raceFinished = false;
  raceRunning = true;

  raceCountdown = 3;
  raceCountdownActive = true;
  raceGoTimer = 0;

  raceStartTime = 0;
  lastFrame = performance.now();

  const winnerModal = $('winnerModal');
  if (winnerModal) winnerModal.classList.add('hidden');

  const raceTitle = $('raceTitle');

  if (raceTitle) {
    raceTitle.textContent = isBossRace
      ? '👑 Boss Challenge: ' + selectedBoss.name
      : '🏁 Rocket Wheels';
  }

  const raceStatus = $('raceStatus');
  if (raceStatus) raceStatus.textContent = 'Get ready!';

  showScreen('race');

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
  }

  animationId = requestAnimationFrame(gameLoop);
}

// =====================================================
// COUNTDOWN DISPLAY
// =====================================================

function drawRaceCountdown() {
  if (!ctx || !raceCountdownActive) return;

  ctx.save();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(0, 0, 1000, 650);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const showingGo = raceGoTimer >= RACE_COUNTDOWN_SECONDS;
  const message = showingGo ? 'GO!' : String(raceCountdown);

  ctx.font = showingGo ? 'bold 105px Arial' : 'bold 120px Arial';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#20212b';
  ctx.strokeText(message, 500, 325);

  ctx.fillStyle = showingGo ? '#45ff83' : '#ffe13b';
  ctx.fillText(message, 500, 325);

  ctx.restore();
}

// =====================================================
// LAP COUNTING
// =====================================================

function checkLapCrossing(car, oldProgress, newProgress) {
  if (!car.finished && oldProgress > 0.9 && newProgress < 0.1) {
    car.laps++;

    if (car.laps >= LAP_COUNT - 1) {
      car.boostTimer = 0;
      car.boostMultiplier = 1;
      car.passingTimer = 0;
      car.targetLane = car.preferredLane;
    }

    if (car.laps >= LAP_COUNT) {
      car.finished = true;
      car.finishTime = performance.now() - raceStartTime;
      car.speed = 0;
    }
  }
}

function updateProgressFromPosition(car) {
  const oldProgress = car.progress;
  const nearest = nearestTrackPosition(car.x, car.y);

  car.previousProgress = oldProgress;
  car.progress = nearest.progress;

  checkLapCrossing(car, oldProgress, car.progress);
}

// =====================================================
// PLAYER MOVEMENT - KEYBOARD + MOBILE TOUCH ARROWS
// =====================================================

function updatePlayer(car, dt) {
  const p1 = car.playerNumber === 1;

  const accelerate = p1
    ? keys.w || keys.arrowup || touchInput.up
    : keys.i;

  const brake = p1
    ? keys.s || keys.arrowdown || touchInput.down
    : keys.k;

  const left = p1
    ? keys.a || keys.arrowleft || touchInput.left
    : keys.j;

  const right = p1
    ? keys.d || keys.arrowright || touchInput.right
    : keys.l;

  if (car.spinTimer > 0) {
    car.spinTimer = Math.max(0, car.spinTimer - dt);
    car.spinAngle += car.spinDirection * 13 * dt;
    car.speed *= Math.pow(0.985, dt * 60);

    const heading = car.angle + car.spinAngle;

    car.x += Math.cos(heading) * car.speed * dt;
    car.y += Math.sin(heading) * car.speed * dt;

    if (car.spinTimer === 0) car.spinAngle = 0;

    car.speed = Math.max(
      -car.maxSpeed * 0.45,
      Math.min(car.maxSpeed, car.speed)
    );

    handlePlayerWall(car);
    updateProgressFromPosition(car);
    updateTrail(car);
    return;
  }

  if (accelerate) {
    car.speed += car.acceleration * dt;
  } else if (brake) {
    car.speed -= car.acceleration * 0.9 * dt;
  } else {
    if (car.speed > 0) {
      car.speed = Math.max(0, car.speed - 20 * dt);
    } else if (car.speed < 0) {
      car.speed = Math.min(0, car.speed + 20 * dt);
    }
  }

  car.speed = Math.max(
    -car.maxSpeed * 0.45,
    Math.min(car.maxSpeed, car.speed)
  );

  const keyboardSteering = (right ? 1 : 0) - (left ? 1 : 0);
  const steering = keyboardSteering;

  if (Math.abs(steering) > 0.01 && Math.abs(car.speed) > 2) {
    const speedFactor = Math.min(1, Math.abs(car.speed) / 65);

    car.angle +=
      steering *
      Math.sign(car.speed) *
      2.8 *
      car.grip *
      speedFactor *
      dt;
  }

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  car.speed *= Math.pow(0.992, dt * 60);

  handlePlayerWall(car);
  updateProgressFromPosition(car);
  updateTrail(car);
}

function handlePlayerWall(car) {
  const nearest = nearestTrackPosition(car.x, car.y);

  if (Math.abs(nearest.offset) > WALL_LIMIT) {
    const clamped = Math.sign(nearest.offset) * WALL_LIMIT;

    car.x = nearest.x + nearest.nx * clamped;
    car.y = nearest.y + nearest.ny * clamped;

    car.speed *= 0.72;
  }
}// =====================================================
// BOT OVERTAKING AND SPEED BOOSTS
// =====================================================

function signedProgressDifference(a, b) {
  let difference = a - b;

  if (difference > 0.5) difference -= 1;
  if (difference < -0.5) difference += 1;

  return difference;
}

function chooseBotLane(car, dt) {
  if (car.laps >= LAP_COUNT - 1) {
    car.boostTimer = 0;
    car.boostMultiplier = 1;
    car.passingTimer = 0;
    car.targetLane = car.preferredLane;
    return;
  }

  let botAhead = null;
  let nearestGap = Infinity;
  let closeCarBehind = null;
  let nearestBehindGap = Infinity;

  for (const other of cars) {
    if (other === car || other.finished) continue;

    const gapAhead = signedProgressDifference(other.progress, car.progress);

    if (gapAhead > 0.001 && gapAhead < 0.045 && gapAhead < nearestGap) {
      nearestGap = gapAhead;
      botAhead = other;
    }

    const gapBehind = signedProgressDifference(car.progress, other.progress);

    if (gapBehind > 0.001 && gapBehind < 0.032 && gapBehind < nearestBehindGap) {
      nearestBehindGap = gapBehind;
      closeCarBehind = other;
    }
  }

  if (botAhead) {
    if (car.passingTimer <= 0 && car.passingCooldown <= 0) {
      const preferredSide = car.preferredLane >= 0 ? -1 : 1;

      car.targetLane = preferredSide * 65;
      car.passingTimer = 1.7;
      car.passingCooldown = 3.0;

      if (car.boostCooldown <= 0) {
        car.boostCooldown = 4 + Math.random() * 3;

        if (Math.random() < 0.62) {
          car.boostTimer = 1.4 + Math.random() * 0.8;
          car.boostMultiplier = 1.22 + Math.random() * 0.12;
        }
      }
    }
    return;
  }

  if (closeCarBehind && car.blockingCooldown <= 0) {
    car.targetLane = Math.max(
      -65,
      Math.min(65, closeCarBehind.lane)
    );

    car.blockingTimer = 1.2;
    car.blockingCooldown = 3.0;
    return;
  }

  if (car.blockingTimer > 0) return;

  if (car.passingTimer <= 0) {
    car.targetLane = car.preferredLane;
  }
}

// =====================================================
// BOT MOVEMENT - INCLUDING SLOWER COLLISION SPINS
// =====================================================

function updateBot(car, dt) {
  if (car.finished) return;

  car.boostCooldown = Math.max(0, car.boostCooldown - dt);
  car.passingTimer = Math.max(0, car.passingTimer - dt);
  car.passingCooldown = Math.max(0, car.passingCooldown - dt);
  car.blockingTimer = Math.max(0, car.blockingTimer - dt);
  car.blockingCooldown = Math.max(0, car.blockingCooldown - dt);

  const isSpinning = car.spinTimer > 0;

  if (car.boostTimer > 0) {
    car.boostTimer = Math.max(0, car.boostTimer - dt);

    if (car.boostTimer === 0) {
      car.boostMultiplier = 1;
    }
  }

  if (!isSpinning) {
    chooseBotLane(car, dt);
  } else {
    // Stop boosting while spinning.
    car.boostTimer = 0;
    car.boostMultiplier = 1;

    // Reduce speed during the collision spin.
    car.speed = Math.max(
      car.maxSpeed * 0.28,
      car.speed - car.acceleration * 2.2 * dt
    );

    car.spinTimer = Math.max(0, car.spinTimer - dt);
    car.spinAngle += car.spinDirection * 13 * dt;

    if (car.spinTimer === 0) {
      car.spinAngle = 0;
    }
  }

  car.lane +=
    (car.targetLane - car.lane) * Math.min(1, dt * 2.8);

  const boostAllowed = car.laps < LAP_COUNT - 1;
  const isBoosting = !isSpinning &&
    boostAllowed &&
    car.boostTimer > 0;

  const effectiveMaxSpeed = isSpinning
    ? car.maxSpeed * 0.28
    : isBoosting
      ? car.maxSpeed * car.boostMultiplier
      : car.maxSpeed;

  const effectiveAcceleration = isBoosting
    ? car.acceleration * 1.4
    : car.acceleration;

  if (!isSpinning) {
    if (car.speed < effectiveMaxSpeed) {
      car.speed = Math.min(
        effectiveMaxSpeed,
        car.speed + effectiveAcceleration * dt
      );
    } else if (car.speed > effectiveMaxSpeed) {
      car.speed = Math.max(
        effectiveMaxSpeed,
        car.speed - 55 * dt
      );
    }
  } else {
    car.speed = Math.max(
      effectiveMaxSpeed,
      Math.min(car.speed, effectiveMaxSpeed)
    );
  }

  const oldProgress = car.progress;
  const advance = (car.speed * dt) / trackLength;
  const newProgress = (oldProgress + advance) % 1;

  const target = trackPoint(newProgress, car.lane);
  const next = trackPoint(newProgress + 0.002, car.lane);

  car.x = target.x;
  car.y = target.y;

  car.angle = Math.atan2(
    next.y - target.y,
    next.x - target.x
  );

  car.previousProgress = oldProgress;
  car.progress = newProgress;

  checkLapCrossing(car, oldProgress, newProgress);
  updateTrail(car);
}

// =====================================================
// CAR-TO-CAR COLLISIONS
// =====================================================

function resolveCarCollisions() {
  if (performance.now() - raceStartTime < 1500) return;

  const minimumDistance = 31;

  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];

      if (a.finished || b.finished) continue;

      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distance = Math.hypot(dx, dy);

      if (distance >= minimumDistance) continue;

      if (distance < 0.001) {
        dx = 1;
        dy = 0;
        distance = 1;
      }

      const nx = dx / distance;
      const ny = dy / distance;
      const overlap = minimumDistance - distance;
      const push = overlap * 0.52;

      a.x -= nx * push;
      a.y -= ny * push;

      b.x += nx * push;
      b.y += ny * push;

      if (a.collisionCooldown <= 0 && b.collisionCooldown <= 0) {
        a.spinTimer = 0.5;
        b.spinTimer = 0.5;

        a.spinDirection = (i + j) % 2 === 0 ? 1 : -1;
        b.spinDirection = -a.spinDirection;

        a.collisionCooldown = 0.68;
        b.collisionCooldown = 0.68;

        a.speed *= 0.72;
        b.speed *= 0.72;

        if (!a.isPlayer) {
          a.targetLane = Math.max(
            -68,
            Math.min(68, a.lane - nx * 12)
          );
        }

        if (!b.isPlayer) {
          b.targetLane = Math.max(
            -68,
            Math.min(68, b.lane + nx * 12)
          );
        }
      }
    }
  }

  cars.filter((car) => car.isPlayer).forEach((car) => {
    const nearest = nearestTrackPosition(car.x, car.y);

    if (Math.abs(nearest.offset) > WALL_LIMIT) {
      const clamped = Math.sign(nearest.offset) * WALL_LIMIT;

      car.x = nearest.x + nearest.nx * clamped;
      car.y = nearest.y + nearest.ny * clamped;

      car.speed *= 0.8;
    }
  });
}

// =====================================================
// TRAILS
// =====================================================

function updateTrail(car) {
  if (car.speed > 10) {
    const color = car.isPlayer
      ? getUpgrade('trail').color
      : car.color;

    car.trail.push({
      x: car.x - Math.cos(car.angle) * 18,
      y: car.y - Math.sin(car.angle) * 18,
      color,
    });
  }

  if (car.trail.length > 22) {
    car.trail.shift();
  }
}

function drawTrails() {
  if (!ctx) return;

  cars.forEach((car) => {
    car.trail.forEach((point, index) => {
      const alpha = ((index + 1) / car.trail.length) * 0.55;

      if (point.color === 'rainbow') {
        ctx.fillStyle = `hsla(${index * 18},100%,60%,${alpha})`;
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = point.color;
      }

      ctx.beginPath();
      ctx.arc(
        point.x,
        point.y,
        3 + index * 0.1,
        0,
        Math.PI * 2
      );

      ctx.fill();
      ctx.globalAlpha = 1;
    });
  });
}

// =====================================================
// DRAW RACE
// =====================================================

function drawRace() {
  if (!ctx) return;

  drawTrack();
  drawTrails();

  cars.forEach((car) => {
    drawCar(
      ctx,
      car.x,
      car.y,
      car.angle + car.spinAngle,
      car.isPlayer ? 'player' : car.color,
      1
    );

    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(car.name, car.x, car.y - 20);

    if (!car.isPlayer && car.boostTimer > 0 && car.laps < LAP_COUNT - 1) {
      ctx.fillStyle = '#ffe45c';
      ctx.font = 'bold 15px Arial';
      ctx.fillText('⚡', car.x, car.y - 34);
    }
  });
}

// =====================================================
// POSITIONS AND HUD
// =====================================================

function ordinal(number) {
  if (number === 1) return '1st';
  if (number === 2) return '2nd';
  if (number === 3) return '3rd';
  return number + 'th';
}

function getRanking() {
  const finishedRacers = cars
    .filter((car) => car.finished)
    .sort((a, b) => a.finishTime - b.finishTime);

  const unfinishedRacers = cars
    .filter((car) => !car.finished)
    .sort((a, b) => {
      const progressA = a.laps + a.progress;
      const progressB = b.laps + b.progress;
      return progressB - progressA;
    });

  return [...finishedRacers, ...unfinishedRacers];
}

function getPosition(car) {
  if (!car) return cars.length;

  const ranking = getRanking();
  const index = ranking.indexOf(car);

  return index === -1 ? cars.length : index + 1;
}

function updateHud() {
  const player = cars.find(
    (car) => car.isPlayer && car.playerNumber === 1
  );

  if (!player) return;

  const lapDisplay = $('lapDisplay');
  const speedDisplay = $('speedDisplay');
  const positionDisplay = $('positionDisplay');

  if (lapDisplay) {
    lapDisplay.textContent =
      `Lap: ${Math.min(player.laps + 1, LAP_COUNT)} / ${LAP_COUNT}`;
  }

  if (speedDisplay) {
    speedDisplay.textContent = `Speed: ${Math.round(player.speed)}`;
  }

  if (positionDisplay) {
    positionDisplay.textContent =
      `Position: ${ordinal(getPosition(player))}`;
  }
}

// =====================================================
// FINISHING - RESULTS AND REWARDS
// =====================================================

function getMedal(position) {
  if (position === 1) return '🥇 GOLD MEDAL';
  if (position === 2) return '🥈 SILVER MEDAL';
  if (position === 3) return '🥉 BRONZE MEDAL';
  return '🏅 PARTICIPATION MEDAL';
}

function getRaceReward(position) {
  if (raceMode === 'boss') {
    if (position === 1) return 40;
    if (position === 2) return 10;
    return 0;
  }

  const rewards = {
    1: 25,
    2: 20,
    3: 15,
    4: 10,
    5: 5,
  };

  return rewards[position] || 0;
}

function finishRace() {
  if (raceFinished) return;

  raceFinished = true;
  raceRunning = false;
  raceCountdownActive = false;

  resetTouchArrows();
  updateRocketMusic('results');

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  const players = cars.filter((car) => car.isPlayer);
  if (!players.length) return;

  const ranking = getRanking();
  const rewardMultiplier = multiplier();
  let totalReward = 0;

  const results = players.map((player) => {
    const position = ranking.indexOf(player) + 1;
    const baseReward = getRaceReward(position);
    const reward = Math.round(baseReward * rewardMultiplier);

    totalReward += reward;

    return {
      name: player.name,
      position,
      medal: getMedal(position),
      reward,
    };
  });

  save.cash += totalReward;

  if (raceMode === 'boss') {
    const playerOne = players.find(
      (player) => player.playerNumber === 1
    );

    if (
      playerOne &&
      ranking.indexOf(playerOne) === 0 &&
      selectedBoss &&
      !save.bossesDefeated.includes(selectedBoss.id)
    ) {
      save.bossesDefeated.push(selectedBoss.id);
    }
  }

  saveGame();
  drawBosses();

  const winnerTitle = $('winnerTitle');
  const winnerMessage = $('winnerMessage');
  const winnerModal = $('winnerModal');

  const bestPosition = Math.min(
    ...results.map((result) => result.position)
  );

  if (winnerTitle) {
    winnerTitle.textContent =
      bestPosition === 1
        ? '🏆 RACE COMPLETE!'
        : '🏁 RACE FINISHED!';
  }

  if (winnerMessage) {
    const resultLines = results.map((result) => {
      return (
        `${result.name}: ${result.medal}\n` +
        `${ordinal(result.position)} Place — Earned $${result.reward}`
      );
    });

    winnerMessage.textContent =
      resultLines.join('\n\n') +
      `\n\nBoss Money Multiplier: x${rewardMultiplier.toFixed(2)}` +
      `\n\nTOTAL EARNINGS: $${totalReward}`;
  }

  const replayButton = $('replayButton');
  const exitButton = $('winnerExitButton');

  if (replayButton) replayButton.textContent = '🔄 PLAY AGAIN';
  if (exitButton) exitButton.textContent = '🚪 EXIT TO MENU';

  const raceStatus = $('raceStatus');
  if (raceStatus) raceStatus.textContent = 'Race finished!';

  if (winnerModal) winnerModal.classList.remove('hidden');
}// =====================================================
// GAME LOOP - COUNTDOWN AND RACING
// =====================================================

function gameLoop(now) {
  if (!raceRunning) return;

  const dt = Math.min((now - lastFrame) / 1000, 0.035);
  lastFrame = now;

  if (raceCountdownActive) {
    raceGoTimer += dt;

    if (raceGoTimer < RACE_COUNTDOWN_SECONDS) {
      raceCountdown = 3 - Math.floor(raceGoTimer);

      const raceStatus = $('raceStatus');
      if (raceStatus) {
        raceStatus.textContent = `Get ready! ${raceCountdown}`;
      }
    } else {
      raceCountdown = 0;

      const raceStatus = $('raceStatus');
      if (raceStatus) {
        raceStatus.textContent = 'GO!';
      }
    }

    drawRace();
    drawRaceCountdown();

    if (
      raceGoTimer >=
      RACE_COUNTDOWN_SECONDS + RACE_GO_DISPLAY_SECONDS
    ) {
      raceCountdownActive = false;
      raceStartTime = performance.now();

      const raceStatus = $('raceStatus');
      if (raceStatus) {
        raceStatus.textContent = 'Race started!';
      }
    }

    animationId = requestAnimationFrame(gameLoop);
    return;
  }

  const playerOne = cars.find(
    (car) => car.isPlayer && car.playerNumber === 1
  );

  cars.forEach((car) => {
    // End the race immediately when Player 1 finishes.
    if (playerOne && playerOne.finished) return;

    car.collisionCooldown = Math.max(
      0,
      car.collisionCooldown - dt
    );

    if (car.finished) return;

    if (car.isPlayer) {
      updatePlayer(car, dt);
    } else {
      updateBot(car, dt);
    }
  });

  if (!playerOne || !playerOne.finished) {
    resolveCarCollisions();
  }

  drawRace();
  updateHud();

  if (playerOne && playerOne.finished) {
    finishRace();
    return;
  }

  const everyoneFinished =
    cars.length > 0 && cars.every((car) => car.finished);

  if (everyoneFinished) {
    finishRace();
    return;
  }

  animationId = requestAnimationFrame(gameLoop);
}

// =====================================================
// AFK CHAMBER
// =====================================================

let afkTimer = null;
let afkSeconds = 60;
let afkEarned = 0;

function updateAfkDisplay() {
  const countdown = $('afkCountdown');
  const earned = $('afkEarned');

  if (countdown) countdown.textContent = afkSeconds;
  if (earned) earned.textContent = afkEarned;
}

function enterAfk() {
  if (afkTimer) return;

  afkSeconds = 60;
  afkEarned = 0;

  updateAfkDisplay();

  afkTimer = setInterval(() => {
    afkSeconds--;

    if (afkSeconds <= 0) {
      save.afkTotal += 5;
      afkEarned += 5;

      addCash(5);
      afkSeconds = 60;
    }

    updateAfkDisplay();
  }, 1000);
}

function stopAfk() {
  if (afkTimer) {
    clearInterval(afkTimer);
    afkTimer = null;
  }
}

// =====================================================
// BUTTONS
// =====================================================

function addButtonListener(id, callback) {
  const element = $(id);

  if (element) {
    element.addEventListener('click', callback);
  } else {
    console.warn('Button not found:', id);
  }
}

addButtonListener('startRaceButton', () => {
  selectedBoss = null;
  startRace(false);
});

addButtonListener('exitRaceButton', () => {
  raceRunning = false;
  raceCountdownActive = false;

  resetTouchArrows();

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  showScreen('home');
});

addButtonListener('leaveAfkButton', () => {
  stopAfk();
  showScreen('home');
});

addButtonListener('replayButton', () => {
  const winnerModal = $('winnerModal');

  if (winnerModal) {
    winnerModal.classList.add('hidden');
  }

  if (raceMode === 'boss' && selectedBoss) {
    startRace(true);
  } else {
    startRace(false);
  }
});

addButtonListener('winnerExitButton', () => {
  const winnerModal = $('winnerModal');

  if (winnerModal) {
    winnerModal.classList.add('hidden');
  }

  showScreen('home');
});

// =====================================================
// INITIALIZE ROCKET WHEELS
// =====================================================

const trackMenu = $('trackSelect');

if (trackMenu) {
  const tracks = [
    { value: 'oval', label: 'Oval Circuit' },
    { value: 'trapezoid', label: 'Trapezoid Circuit' },
    { value: 'triangle', label: 'Triangle Circuit' },
    { value: 'square', label: 'Square Circuit' },
  ];

  tracks.forEach((track) => {
    if (!Array.from(trackMenu.options).some(
      (option) => option.value === track.value
    )) {
      const option = document.createElement('option');
      option.value = track.value;
      option.textContent = track.label;
      trackMenu.appendChild(option);
    }
  });

  if (!tracks.some((track) => track.value === trackMenu.value)) {
    trackMenu.value = 'oval';
  }
}

updateCash();
drawGarage();
drawShop();
drawBosses();
updateBotSpeedDisplay();
showScreen('home');
saveGame();

console.log('🚀 Rocket Wheels loaded successfully!');
console.log('ROCKET WHEELS JAVASCRIPT IS RUNNING!');

// =====================================================
// MOBILE BUTTON TRANSPARENCY SLIDER
// =====================================================

function setupTouchTransparency() {
  const slider = $('touchTransparencySlider');
  const valueLabel = $('touchTransparencyValue');

  if (!slider) return;

  function updateTransparency() {
    const transparency = Math.max(
      0,
      Math.min(90, Number(slider.value) || 0)
    );

    const opacity = 1 - transparency / 100;

    document.documentElement.style.setProperty(
      '--touch-opacity',
      String(opacity)
    );

    if (valueLabel) {
      valueLabel.textContent = `${transparency}%`;
    }
  }

  slider.addEventListener('input', updateTransparency);
  updateTransparency();
}

// =====================================================
// ROCKET WHEELS - LANDSCAPE MOBILE CONTROLS
// Left side: LEFT / RIGHT
// Right side: ACCELERATE / BRAKE
// =====================================================

function setupLandscapeTouchLayout() {
  const controls = document.querySelector('.mobile-controls');

  const leftButton = $('touchLeft');
  const rightButton = $('touchRight');
  const accelerateButton = $('touchUp');
  const brakeButton = $('touchDown');

  if (
    !controls ||
    !leftButton ||
    !rightButton ||
    !accelerateButton ||
    !brakeButton
  ) {
    console.warn('Could not find all four touch buttons.');
    return;
  }

  if (!$('rocketWheelsTouchLayoutStyles')) {
    const style = document.createElement('style');
    style.id = 'rocketWheelsTouchLayoutStyles';

    style.textContent = `
      .mobile-controls {
        position: fixed !important;
        left: 0 !important;
        right: 0 !important;
        bottom: max(12px, env(safe-area-inset-bottom)) !important;
        width: 100% !important;
        box-sizing: border-box !important;
        padding: 0 16px !important;
        display: none;
        flex-direction: row !important;
        align-items: flex-end !important;
        justify-content: space-between !important;
        gap: 12px !important;
        z-index: 10000 !important;
        pointer-events: none !important;
      }

      .rw-touch-side {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 10px !important;
        pointer-events: auto !important;
      }

      .rw-touch-side button {
        min-width: clamp(58px, 10vw, 92px) !important;
        min-height: clamp(52px, 11vh, 82px) !important;
        padding: 8px 10px !important;
        border: 2px solid white !important;
        border-radius: 14px !important;
        background: rgba(31, 35, 58, var(--touch-opacity, .72)) !important;
        color: white !important;
        font: 900 clamp(11px, 1.7vw, 15px) Arial, sans-serif !important;
        touch-action: none !important;
        user-select: none !important;
        -webkit-user-select: none !important;
        -webkit-tap-highlight-color: transparent !important;
        box-shadow: 0 3px 9px rgba(0,0,0,.28) !important;
      }

      .rw-touch-side button.pressed {
        transform: scale(.94) !important;
        background: rgba(255, 225, 59, var(--touch-opacity, .82)) !important;
        color: #191725 !important;
        border-color: #ffe13b !important;
      }

      .rw-touch-pedals button {
        min-width: clamp(70px, 12vw, 112px) !important;
      }

      @media (orientation: portrait) {
        .mobile-controls {
          padding-left: 8px !important;
          padding-right: 8px !important;
        }

        .rw-touch-side {
          gap: 6px !important;
        }

        .rw-touch-side button {
          min-width: 54px !important;
          min-height: 50px !important;
          padding: 6px !important;
          font-size: 10px !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  let steering = $('rwTouchSteering');
  let pedals = $('rwTouchPedals');

  if (!steering) {
    steering = document.createElement('div');
    steering.id = 'rwTouchSteering';
    steering.className = 'rw-touch-side rw-touch-steering';
  }

  if (!pedals) {
    pedals = document.createElement('div');
    pedals.id = 'rwTouchPedals';
    pedals.className = 'rw-touch-side rw-touch-pedals';
  }

  steering.append(leftButton, rightButton);
  pedals.append(accelerateButton, brakeButton);

  controls.append(steering, pedals);

  leftButton.textContent = '◀ LEFT';
  rightButton.textContent = 'RIGHT ▶';
  accelerateButton.textContent = 'ACCELERATE';
  brakeButton.textContent = 'BRAKE';

  leftButton.setAttribute('aria-label', 'Steer left');
  rightButton.setAttribute('aria-label', 'Steer right');
  accelerateButton.setAttribute('aria-label', 'Accelerate');
  brakeButton.setAttribute('aria-label', 'Brake');

  // Use the same screen-size check as the visibility function.
  updateTouchArrowVisibility(currentScreen);
}

setupLandscapeTouchLayout();
