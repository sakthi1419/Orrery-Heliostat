import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { OrreryEngine } from './engine.js';

const canvas = document.getElementById('game-canvas');

const hudLevel = document.getElementById('hud-level');
const hudCollectors = document.getElementById('hud-collectors');
const hudIllum = document.getElementById('hud-illum');
const hudNodes = document.getElementById('hud-nodes');
const hudScore = document.getElementById('hud-score');
const hudTimer = document.getElementById('hud-timer');
const hudBrake = document.getElementById('hud-brake');

const overlays = {
  menu: document.getElementById('overlay-menu'),
  paused: document.getElementById('overlay-pause'),
  level_complete: document.getElementById('overlay-level-complete'),
  game_over: document.getElementById('overlay-gameover'),
  victory: document.getElementById('overlay-victory'),
};

const completeTitle = document.getElementById('complete-title');
const completeScore = document.getElementById('complete-score');
const completeBonus = document.getElementById('complete-bonus');
const completeNodes = document.getElementById('complete-nodes');

const gameoverScore = document.getElementById('gameover-score');
const gameoverCollectors = document.getElementById('gameover-collectors');

const victoryScore = document.getElementById('victory-score');
const victoryNodes = document.getElementById('victory-nodes');

function showOverlay(mode) {
  Object.entries(overlays).forEach(([key, el]) => {
    el.classList.toggle('hidden', key !== mode);
  });
}

function updateHud(snap) {
  hudLevel.textContent = snap.levelRoman;
  hudCollectors.textContent = `${snap.collectorsDone}/${snap.collectorsTotal}`;
  if (hudIllum) hudIllum.textContent = `${snap.illuminationPct}%`;
  if (hudNodes) hudNodes.textContent = `${snap.nodesChargedLevel}/${snap.nodesTotal}`;
  hudScore.textContent = String(snap.score);
  hudTimer.textContent = snap.timeLeft.toFixed(1);
  hudTimer.classList.toggle('low-time', snap.timeLeft <= 15);

  if (snap.brakeActive) {
    hudBrake.textContent = 'BRAKE ENGAGED';
    hudBrake.classList.remove('cooling');
  } else if (snap.brakeCooldown > 0) {
    hudBrake.textContent = `BRAKE ${snap.brakeCooldown.toFixed(1)}s`;
    hudBrake.classList.add('cooling');
  } else {
    hudBrake.textContent = 'BRAKE READY';
    hudBrake.classList.remove('cooling');
  }
}

const PROGRESS_KEY = 'orrery_unlocked_level';

function getUnlockedLevel() {
  try {
    const raw = Number(localStorage.getItem(PROGRESS_KEY));
    return Number.isFinite(raw) && raw >= 1 ? raw : 1;
  } catch {
    return 1;
  }
}

function setUnlockedLevel(levelNum) {
  try {
    if (levelNum > getUnlockedLevel()) {
      localStorage.setItem(PROGRESS_KEY, String(levelNum));
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  refreshLevelButtons();
}

function refreshLevelButtons() {
  const unlocked = getUnlockedLevel();
  const lvl2Btn = document.querySelector('[data-start-level="1"]');
  if (lvl2Btn) {
    const isLocked = unlocked < 2;
    lvl2Btn.disabled = isLocked;
    lvl2Btn.style.opacity = isLocked ? '0.55' : '1';
    lvl2Btn.textContent = isLocked
      ? 'Level II: Advanced Celestial Chamber (Locked)'
      : 'Level II: Advanced Celestial Chamber';
  }
}

const engine = new OrreryEngine(canvas, {
  onHudUpdate: updateHud,
  onModeChange: (mode, snap) => {
    showOverlay(mode);
    if (mode === 'menu') {
      refreshLevelButtons();
    } else if (mode === 'level_complete') {
      setUnlockedLevel(snap.levelIndex + 2);
      completeTitle.textContent = `Level ${snap.levelRoman} Complete`;
      completeScore.textContent = String(snap.score);
      completeBonus.textContent = `+${snap.timeBonus}`;
      completeNodes.textContent = String(snap.nodesChargedLevel);
    } else if (mode === 'game_over') {
      gameoverScore.textContent = String(snap.score);
      gameoverCollectors.textContent = `${snap.collectorsDone}/${snap.collectorsTotal}`;
    } else if (mode === 'victory') {
      setUnlockedLevel(2);
      victoryScore.textContent = String(snap.score);
      victoryNodes.textContent = String(snap.totalNodesCharged);
    }
  },
});

// Buttons
document.getElementById('btn-play').addEventListener('click', () => {
  engine.startLevel(0, true);
});

document.querySelectorAll('[data-start-level]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.getAttribute('data-start-level'));
    if (idx + 1 > getUnlockedLevel()) return;
    engine.startLevel(idx, true);
  });
});

document.getElementById('btn-resume').addEventListener('click', () => engine.togglePause());
document.getElementById('btn-restart-pause').addEventListener('click', () => engine.restartLevel());
document.getElementById('btn-menu-pause').addEventListener('click', () => engine.returnToMenu());

document.getElementById('btn-next-level').addEventListener('click', () => engine.nextLevel());
document.getElementById('btn-replay-level').addEventListener('click', () => engine.restartLevel());

document.getElementById('btn-retry').addEventListener('click', () => engine.restartLevel());
document.getElementById('btn-menu-gameover').addEventListener('click', () => engine.returnToMenu());

document.getElementById('btn-play-again').addEventListener('click', () => engine.startLevel(0, true));
document.getElementById('btn-menu-victory').addEventListener('click', () => engine.returnToMenu());

const btnMusic = document.getElementById('btn-music');
if (btnMusic) {
  btnMusic.addEventListener('click', () => {
    engine.sound.unlock();
    const muted = engine.sound.toggleMusic();
    btnMusic.textContent = muted ? 'Music: Off' : 'Music: On';
  });
}

const btnMute = document.getElementById('btn-mute');
const btnSettingsMusic = document.getElementById('btn-settings-music');
const btnSettingsSfx = document.getElementById('btn-settings-sfx');

function syncAudioLabels() {
  if (btnMusic) btnMusic.textContent = engine.sound.musicMuted ? 'Music: Off' : 'Music: On';
  if (btnSettingsMusic) btnSettingsMusic.textContent = engine.sound.musicMuted ? 'Music: Off' : 'Music: On';
  if (btnMute) btnMute.textContent = engine.sound.muted ? 'Sound: Off' : 'Sound: On';
  if (btnSettingsSfx) btnSettingsSfx.textContent = engine.sound.muted ? 'Sound FX: Off' : 'Sound FX: On';
}

if (btnSettingsMusic) {
  btnSettingsMusic.addEventListener('click', () => {
    engine.sound.unlock();
    engine.sound.toggleMusic();
    syncAudioLabels();
  });
}

if (btnSettingsSfx) {
  btnSettingsSfx.addEventListener('click', () => {
    engine.toggleMute();
    syncAudioLabels();
  });
}

btnMute.addEventListener('click', () => {
  engine.toggleMute();
  syncAudioLabels();
});

// How to Play & Settings overlay navigation
const overlayHowto = document.getElementById('overlay-howto');
const overlaySettings = document.getElementById('overlay-settings');

document.getElementById('btn-open-howto')?.addEventListener('click', () => {
  overlays.menu.classList.add('hidden');
  overlayHowto?.classList.remove('hidden');
});
document.getElementById('btn-close-howto')?.addEventListener('click', () => {
  overlayHowto?.classList.add('hidden');
  overlays.menu.classList.remove('hidden');
});
document.getElementById('btn-open-settings')?.addEventListener('click', () => {
  overlays.menu.classList.add('hidden');
  syncAudioLabels();
  overlaySettings?.classList.remove('hidden');
});
document.getElementById('btn-close-settings')?.addEventListener('click', () => {
  overlaySettings?.classList.add('hidden');
  overlays.menu.classList.remove('hidden');
});

document.getElementById('btn-pause').addEventListener('click', () => engine.togglePause());

// Keyboard input
window.addEventListener('keydown', (e) => {
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  engine.handleKeyDown(e.code);
});

window.addEventListener('keyup', (e) => {
  engine.handleKeyUp(e.code);
});

// Pointer / Touch aim mapped to logical 800x500 canvas coordinates
function mapPointerToCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

canvas.addEventListener('pointermove', (e) => {
  const pt = mapPointerToCanvas(e.clientX, e.clientY);
  if (pt) engine.handlePointerMove(pt.x, pt.y);
});

canvas.addEventListener('pointerdown', (e) => {
  const pt = mapPointerToCanvas(e.clientX, e.clientY);
  if (pt) {
    engine.handlePointerDown(pt.x, pt.y);
    engine.handlePointerMove(pt.x, pt.y);
  }
});

refreshLevelButtons();
engine.start();
