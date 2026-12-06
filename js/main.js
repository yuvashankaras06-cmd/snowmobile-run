import { Game } from "./game.js";
import { AudioEngine } from "./audio.js";

const canvas = document.querySelector("#game-canvas");
const shell = document.querySelector("#game-shell");
const menuScreen = document.querySelector("#menu-screen");
const gameHud = document.querySelector("#game-hud");
const gameOverScreen = document.querySelector("#game-over-screen");
const countdownScreen = document.querySelector("#countdown-screen");
const countdownNumber = document.querySelector("#countdown-number");
const pauseScreen = document.querySelector("#pause-screen");
const levelStatus = document.querySelector("#level-status");
const dialog = document.querySelector("#panel-dialog");
const dialogContent = document.querySelector("#dialog-content");
const audioToggle = document.querySelector("#audio-toggle");
const playButton = document.querySelector("#play-button");
const levelTwoButton = document.querySelector("#level-two-button");
const levelTwoLabel = document.querySelector("#level-two-label");
const circuitName = document.querySelector("#circuit-name");
const circuitNumber = document.querySelector("#circuit-number");
const retryButton = document.querySelector("#retry-button");
const retryLabel = document.querySelector("#retry-label");
const nextLevelButton = document.querySelector("#next-level-button");
const pauseButton = document.querySelector("#pause-button");
const resumeButton = document.querySelector("#resume-button");
const restartButton = document.querySelector("#restart-button");
const pauseMenuButton = document.querySelector("#pause-menu-button");
const pauseHowToPlayButton = document.querySelector("#pause-how-to-play-button");
const pauseSettingsButton = document.querySelector("#pause-settings-button");
const gameOverMenuButton = document.querySelector("#game-over-menu-button");
const scoreElement = document.querySelector("#score");
const bestElement = document.querySelector("#best-score");
const menuBestElement = document.querySelector("#menu-best");
const finalScoreElement = document.querySelector("#final-score");
const speedElement = document.querySelector("#speed");
const tractionMeter = document.querySelector("#traction-meter");
const tractionFill = document.querySelector("#traction-fill");
const tractionLabel = document.querySelector("#traction-label");
const tutorialStep = document.querySelector("#tutorial-step");
const tutorialCopy = document.querySelector("#tutorial-copy");
const levelName = document.querySelector("#level-name");
const levelProgress = document.querySelector("#level-progress");
const levelProgressFill = document.querySelector("#level-progress-fill");
const resultTitle = document.querySelector("#result-title");
const resultEyebrow = document.querySelector("#result-eyebrow");
const resultSuffix = document.querySelector("#result-suffix");
const runTimeElement = document.querySelector("#run-time");
const coinCountElement = document.querySelector("#coin-count");
const coinBonusElement = document.querySelector("#coin-bonus");
const finalCoinsElement = document.querySelector("#final-coins");
const finalBonusElement = document.querySelector("#final-bonus");
let resumeAfterDialogClose = false;
let previousGameState = "ready";
const directLevelTwo = new URLSearchParams(window.location.search).get("level") === "2";

if (!(canvas instanceof HTMLCanvasElement) || !(dialog instanceof HTMLDialogElement)) {
  throw new Error("The game canvas or menu dialog could not be found.");
}

function readSetting(key, fallback) {
  try {
    const saved = window.localStorage.getItem(key);
    return saved === null ? fallback : saved === "true";
  } catch (error) {
    console.warn(`Could not read the ${key} setting.`, error);
    return fallback;
  }
}

function saveSetting(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch (error) {
    console.warn(`Could not save the ${key} setting.`, error);
  }
}

function readVolumeSetting(key, fallback) {
  try {
    const saved = window.localStorage.getItem(key);
    if (saved === null) return fallback;
    const volume = Number(saved);
    return Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : fallback;
  } catch (error) {
    console.warn(`Could not read the ${key} setting.`, error);
    return fallback;
  }
}

const preferences = {
  reduceMotion: readSetting("snowmobile-run-reduce-motion", false),
  hideTouchControls: readSetting("snowmobile-run-hide-touch-controls", false),
  musicEnabled: readSetting("snowmobile-run-music-enabled", true),
  soundEffectsEnabled: readSetting("snowmobile-run-sound-effects-enabled", true),
  musicVolume: readVolumeSetting("snowmobile-run-music-volume", 0.78),
  soundEffectsVolume: readVolumeSetting("snowmobile-run-sound-effects-volume", 0.86),
  audioMuted: readSetting("snowmobile-run-audio-muted", false),
};
const audio = new AudioEngine({
  musicEnabled: preferences.musicEnabled,
  effectsEnabled: preferences.soundEffectsEnabled,
  musicVolume: preferences.musicVolume,
  effectsVolume: preferences.soundEffectsVolume,
  muted: preferences.audioMuted,
});

function updateAudioToggle() {
  audioToggle.textContent = audio.muted ? "♪" : "♫";
  audioToggle.setAttribute("aria-label", audio.muted ? "Unmute game audio" : "Mute game audio");
  audioToggle.setAttribute("aria-pressed", String(!audio.muted));
  audioToggle.title = audio.muted ? "Audio off" : "Audio on";
}

function applyPreferences() {
  shell.classList.toggle("reduce-effects", preferences.reduceMotion);
  document.querySelector(".touch-controls").classList.toggle("controls-hidden", preferences.hideTouchControls);
}

function updateLevelTwoButton(unlocked) {
  levelTwoButton.disabled = !unlocked && !directLevelTwo;
  levelTwoLabel.textContent = directLevelTwo
    ? "TEST FROZEN LAKE"
    : unlocked
      ? "LEVEL 2 · FROZEN LAKE"
      : "LEVEL 2 · LOCKED";
  levelTwoButton.setAttribute(
    "aria-label",
    directLevelTwo
      ? "Test Level 2 Frozen Lake"
      : unlocked
        ? "Play Level 2 Frozen Lake"
        : "Level 2 locked. Complete Level 1 to unlock the Frozen Lake.",
  );
}

applyPreferences();
updateAudioToggle();

function renderLeaderboard(scores) {
  if (!scores.length) {
    return '<p class="empty-scores">Your first ride is waiting. Finish a run and your best distances will be saved here.</p>';
  }

  return `<ol class="leaderboard-list">${scores.map((score, index) => `
    <li><span class="leader-rank">0${index + 1}</span><span class="leader-name">${index === 0 ? "Trailblazer" : "Arctic rider"}</span><strong class="leader-score">${String(score).padStart(4, "0")} m</strong></li>
  `).join("")}</ol>`;
}

function openPanel(panel, scores = [], shouldResumeOnClose = false) {
  const views = {
    "how-to-play": `
      <p class="eyebrow">KNOW BEFORE YOU GO</p>
      <h2 id="dialog-title">Read the trail.</h2>
      <p class="dialog-intro">Read the Snow Forest ahead. The trail shifts from single hazards to staggered rows.</p>
      <ol class="instruction-list">
        <li><span class="instruction-number">01</span><span>Steer with <kbd class="keycap">←</kbd> <kbd class="keycap">→</kbd> or <kbd class="keycap">A</kbd> <kbd class="keycap">D</kbd>.</span></li>
        <li><span class="instruction-number">02</span><span>Accelerate with <kbd class="keycap">↑</kbd> / <kbd class="keycap">W</kbd>; brake with <kbd class="keycap">↓</kbd> / <kbd class="keycap">S</kbd>.</span></li>
        <li><span class="instruction-number">03</span><span>Ice and powder reduce grip. Ease off the throttle and brake before slick patches.</span></li>
        <li><span class="instruction-number">04</span><span>On touchscreens, press and hold the steering, GO, and BRAKE controls.</span></li>
        <li><span class="instruction-number">05</span><span>Dodge the crates, rocks, snow piles, barriers, and fences. One collision ends your run.</span></li>
        <li><span class="instruction-number">06</span><span>Reach the Level 1 finish line. Your score and best distance are saved on this device.</span></li>
        <li><span class="instruction-number">07</span><span>In the Frozen Lake, paired hazards slide across low-grip ice. Steer early and keep a clear lane.</span></li>
        <li><span class="instruction-number">08</span><span>Collect gold trail coins for a +25 point bonus each. Every fifth coin earns a reward fanfare.</span></li>
      </ol>
    `,
    settings: `
      <p class="eyebrow">MAKE IT YOUR RIDE</p>
      <h2 id="dialog-title">Settings.</h2>
      <p class="dialog-intro">Tune the experience for your screen and the way you ride.</p>
      <div class="settings-list">
        <label class="setting-row"><span>Reduced motion<small>Limit animated effects and transitions</small></span><span class="switch"><input type="checkbox" id="reduce-motion-setting" ${preferences.reduceMotion ? "checked" : ""}><span class="switch-track"></span></span></label>
        <label class="setting-row"><span>Touch controls<small>Show steering buttons while riding</small></span><span class="switch"><input type="checkbox" id="touch-controls-setting" ${!preferences.hideTouchControls ? "checked" : ""}><span class="switch-track"></span></span></label>
        <label class="setting-row"><span>Background music<small>Original high-energy Arctic race soundtrack</small></span><span class="switch"><input type="checkbox" id="music-setting" ${preferences.musicEnabled ? "checked" : ""}><span class="switch-track"></span></span></label>
        <div class="setting-row volume-setting-row"><label for="music-volume-setting">Music volume<small>Set the soundtrack level</small></label><div class="volume-control"><input id="music-volume-setting" type="range" min="0" max="100" step="1" value="${Math.round(preferences.musicVolume * 100)}"><output for="music-volume-setting" id="music-volume-value">${Math.round(preferences.musicVolume * 100)}%</output></div></div>
        <label class="setting-row"><span>Sound effects<small>Engine, throttle, brakes, coins, impacts and results</small></span><span class="switch"><input type="checkbox" id="sound-effects-setting" ${preferences.soundEffectsEnabled ? "checked" : ""}><span class="switch-track"></span></span></label>
        <div class="setting-row volume-setting-row"><label for="effects-volume-setting">Effects volume<small>Set the engine and effect level</small></label><div class="volume-control"><input id="effects-volume-setting" type="range" min="0" max="100" step="1" value="${Math.round(preferences.soundEffectsVolume * 100)}"><output for="effects-volume-setting" id="effects-volume-value">${Math.round(preferences.soundEffectsVolume * 100)}%</output></div></div>
      </div>
    `,
    leaderboard: `
      <p class="eyebrow">DISTANCE IS EVERYTHING</p>
      <h2 id="dialog-title">Leaderboard.</h2>
      <p class="dialog-intro">Your top five runs, saved right here on this device.</p>
      ${renderLeaderboard(scores)}
    `,
    quit: `
      <p class="eyebrow">BACK TO THE TRAILHEAD</p>
      <h2 id="dialog-title">Call it a day?</h2>
      <p class="dialog-intro">Your best run is saved. You can close this tab to leave the game.</p>
      <div class="dialog-actions"><button class="dialog-action" type="button" data-dialog-action="close">KEEP RIDING</button><button class="dialog-action primary" type="button" data-dialog-action="quit">QUIT GAME</button></div>
    `,
  };

  dialogContent.innerHTML = views[panel];
  resumeAfterDialogClose = shouldResumeOnClose;
  if (!dialog.open) dialog.showModal();
  bindDialogActions();
}

function bindDialogActions() {
  const reduceMotion = document.querySelector("#reduce-motion-setting");
  const touchControls = document.querySelector("#touch-controls-setting");
  const music = document.querySelector("#music-setting");
  const soundEffects = document.querySelector("#sound-effects-setting");
  const musicVolume = document.querySelector("#music-volume-setting");
  const musicVolumeValue = document.querySelector("#music-volume-value");
  const effectsVolume = document.querySelector("#effects-volume-setting");
  const effectsVolumeValue = document.querySelector("#effects-volume-value");
  reduceMotion?.addEventListener("change", () => {
    preferences.reduceMotion = reduceMotion.checked;
    saveSetting("snowmobile-run-reduce-motion", preferences.reduceMotion);
    applyPreferences();
  });
  touchControls?.addEventListener("change", () => {
    preferences.hideTouchControls = !touchControls.checked;
    saveSetting("snowmobile-run-hide-touch-controls", preferences.hideTouchControls);
    applyPreferences();
  });
  music?.addEventListener("change", () => {
    preferences.musicEnabled = music.checked;
    audio.setMusicEnabled(preferences.musicEnabled);
    saveSetting("snowmobile-run-music-enabled", preferences.musicEnabled);
  });
  soundEffects?.addEventListener("change", () => {
    preferences.soundEffectsEnabled = soundEffects.checked;
    audio.setEffectsEnabled(preferences.soundEffectsEnabled);
    saveSetting("snowmobile-run-sound-effects-enabled", preferences.soundEffectsEnabled);
  });
  musicVolume?.addEventListener("input", () => {
    preferences.musicVolume = Number(musicVolume.value) / 100;
    audio.setMusicVolume(preferences.musicVolume);
    musicVolumeValue.value = `${musicVolume.value}%`;
    saveSetting("snowmobile-run-music-volume", preferences.musicVolume);
  });
  effectsVolume?.addEventListener("input", () => {
    preferences.soundEffectsVolume = Number(effectsVolume.value) / 100;
    audio.setEffectsVolume(preferences.soundEffectsVolume);
    effectsVolumeValue.value = `${effectsVolume.value}%`;
    saveSetting("snowmobile-run-sound-effects-volume", preferences.soundEffectsVolume);
  });

  dialogContent.querySelector('[data-dialog-action="close"]')?.addEventListener("click", () => dialog.close());
  dialogContent.querySelector('[data-dialog-action="quit"]')?.addEventListener("click", () => {
    window.close();
    if (!window.closed) {
      dialogContent.innerHTML = `
        <p class="eyebrow">RIDE SAFE OUT THERE</p>
        <h2 id="dialog-title">Thanks for riding.</h2>
        <p class="dialog-intro">Chrome keeps regular tabs open for your safety. You can close this tab whenever you're ready.</p>
        <div class="dialog-actions"><button class="dialog-action primary" type="button" data-dialog-action="close">BACK TO THE TRAIL</button></div>
      `;
      dialogContent.querySelector('[data-dialog-action="close"]').addEventListener("click", () => dialog.close());
    }
  });
}

const game = new Game(canvas, {
  onCountdownChange(count) {
    countdownNumber.textContent = String(count);
    audio.playCountdown(count);
  },
  onEngineUpdate(speed, accelerating, braking) {
    audio.updateEngine(speed, accelerating, braking);
  },
  onScoreChange(score) {
    scoreElement.textContent = String(score).padStart(4, "0");
  },
  onRunTimeChange(seconds) {
    const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
    const remainder = String(seconds % 60).padStart(2, "0");
    runTimeElement.textContent = `${minutes}:${remainder}`;
  },
  onCoinCountChange(count, bonus) {
    coinCountElement.textContent = String(count).padStart(2, "0");
    coinBonusElement.textContent = String(bonus).padStart(3, "0");
  },
  onCoinCollect(count) {
    audio.playCoin();
    if (count % 5 === 0) audio.playReward();
  },
  onSpeedChange(speed) {
    speedElement.textContent = String(speed).padStart(3, "0");
  },
  onTractionChange(grip, surface) {
    const labels = { snow: "PACKED SNOW", ice: "BLACK ICE", powder: "LOOSE SNOW" };
    tractionFill.style.width = `${grip}%`;
    tractionMeter.setAttribute("aria-valuenow", String(grip));
    tractionMeter.setAttribute("aria-label", `${labels[surface]} traction`);
    tractionMeter.setAttribute("aria-valuetext", `${grip}% ${labels[surface]}`);
    tractionMeter.classList.toggle("is-slippery", surface === "ice");
    tractionMeter.classList.toggle("is-powder", surface === "powder");
    tractionLabel.textContent = labels[surface];
  },
  onTutorialChange(level, step) {
    if (level === 2) {
      levelName.textContent = "LEVEL 2 · FROZEN LAKE";
      if (step === 1) {
        tutorialStep.textContent = "PAIRED HAZARDS · LOW GRIP";
        tutorialCopy.textContent = "The whole lake is slick. Read both moving hazards and steer early toward the open lane.";
      } else {
        tutorialStep.textContent = "PRECISION · CROSSING LINES";
        tutorialCopy.textContent = "Sliding barriers can drift across your line. Make small corrections and avoid sudden turns on ice.";
      }
    } else if (step === 1) {
      levelName.textContent = "LEVEL 1 · SNOW FOREST";
      tutorialStep.textContent = "STEP 1 · SINGLE OBSTACLES";
      tutorialCopy.textContent = "Wide lanes, one obstacle at a time. Ease off and steer smoothly when the ice lowers traction.";
    } else {
      levelName.textContent = "LEVEL 1 · SNOW FOREST";
      tutorialStep.textContent = "STEP 2 · STAGGERED LINES";
      tutorialCopy.textContent = "Two blockers per row leave an open lane. Look ahead, shift early, and brake gently on slick snow.";
    }
  },
  onLevelProgressChange(progress, distance, length, level) {
    levelProgressFill.style.width = `${progress}%`;
    levelProgress.setAttribute("aria-label", `Level ${level} progress`);
    levelProgress.setAttribute("aria-valuenow", String(progress));
    levelProgress.setAttribute("aria-valuetext", `${distance} of ${length} meters`);
  },
  onLevelUnlockChange(unlocked) {
    updateLevelTwoButton(unlocked);
  },
  onBestChange(score) {
    const formatted = String(score).padStart(4, "0");
    bestElement.textContent = formatted;
    menuBestElement.textContent = formatted;
  },
  onLeaderboardChange(scores) {
    if (dialog.open && dialogContent.querySelector(".leaderboard-list, .empty-scores")) {
      openPanel("leaderboard", scores);
    }
  },
  onStateChange(state, finalScore, level = 1, coinCount = 0, coinBonus = 0) {
    const isMenu = state === "ready";
    const isCountdown = state === "countdown";
    const isRunning = state === "running";
    const isActive = isCountdown || isRunning;
    const isPaused = state === "paused";
    const isFinished = state === "finished";
    const isComplete = isFinished || state === "gameover";
    menuScreen.hidden = !isMenu;
    gameHud.hidden = isMenu;
    countdownScreen.hidden = !isCountdown;
    pauseScreen.hidden = !isPaused;
    levelStatus.hidden = !isActive;
    gameOverScreen.hidden = !isComplete;
    nextLevelButton.hidden = !(isFinished && level === 1);
    circuitName.textContent = level === 2 ? "FROZEN LAKE" : "ARCTIC CIRCUIT";
    circuitNumber.textContent = `0${level}`;
    shell.classList.toggle("is-playing", isActive);
    shell.classList.toggle("is-paused", isPaused);
    gameOverScreen.classList.toggle("is-finished", isFinished);
    if (state !== "running") audio.stopEngine();
    if (state === "running" && previousGameState === "countdown") audio.playRaceStart();
    if (state === "gameover") {
      audio.playCollision();
      audio.playGameOver();
    }
    if (isFinished) audio.playVictory();

    if (isComplete) {
      finalScoreElement.textContent = String(finalScore).padStart(4, "0");
      finalCoinsElement.textContent = String(coinCount);
      finalBonusElement.textContent = String(coinBonus);
      resultTitle.textContent = isFinished ? "LEVEL COMPLETE" : "RUN COMPLETE";
      resultEyebrow.textContent = isFinished
        ? `LEVEL ${level} · ${level === 1 ? "SNOW FOREST" : "FROZEN LAKE"}`
        : "THE WILD ALWAYS WINS";
      resultSuffix.textContent = isFinished
        ? `You crossed the ${level === 1 ? "Snow Forest" : "Frozen Lake"} finish line.`
        : "One collision ended the run.";
      retryLabel.textContent = isFinished ? "REPLAY LEVEL" : "RIDE AGAIN";
    }
    previousGameState = state;
  },
});

function startLevel(level, allowLockedLevelTwo = false) {
  audio.unlock();
  game.start(level, allowLockedLevelTwo);
}

audioToggle.addEventListener("click", () => {
  const muted = audio.toggleMuted();
  saveSetting("snowmobile-run-audio-muted", muted);
  updateAudioToggle();
});

playButton.addEventListener("click", () => startLevel(1));
levelTwoButton.addEventListener("click", () => startLevel(2, directLevelTwo));
retryButton.addEventListener("click", () => startLevel(game.level, directLevelTwo));
nextLevelButton.addEventListener("click", () => startLevel(2));
pauseButton.addEventListener("click", () => game.pause());
resumeButton.addEventListener("click", () => {
  audio.unlock();
  game.resume();
});
restartButton.addEventListener("click", () => startLevel(game.level, directLevelTwo));
pauseMenuButton.addEventListener("click", () => game.showMenu());
gameOverMenuButton.addEventListener("click", () => game.showMenu());
pauseHowToPlayButton.addEventListener("click", () => openPanel("how-to-play", game.leaderboard));
pauseSettingsButton.addEventListener("click", () => openPanel("settings", game.leaderboard));

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    const panel = button.getAttribute("data-panel");
    if (panel === "how-to-play" || panel === "settings" || panel === "leaderboard" || panel === "quit") {
      const resumeOnClose = game.state === "running" || game.state === "countdown";
      if (resumeOnClose) game.pause();
      openPanel(panel, game.leaderboard, resumeOnClose);
    }
  });
});

dialog.addEventListener("close", () => {
  if (!resumeAfterDialogClose) return;
  resumeAfterDialogClose = false;
  game.resume();
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.addEventListener("keydown", (event) => {
  if (dialog.open) return;
  if ((event.code === "Escape" || event.code === "KeyP") && (game.state === "running" || game.state === "countdown")) {
    event.preventDefault();
    game.pause();
    return;
  }
  if (event.code === "Escape" && game.state === "paused") {
    event.preventDefault();
    audio.unlock();
    game.resume();
    return;
  }
  if ((event.code === "Space" || event.code === "Enter") && (game.state === "ready" || game.state === "finished" || game.state === "gameover")) {
    event.preventDefault();
    startLevel(game.level, directLevelTwo);
  }
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  audio.stopEngine();
  audio.stopMusic();
  if (game.state === "running" || game.state === "countdown") game.pause();
});

document.querySelectorAll("[data-steer]").forEach((button) => {
  const direction = button.getAttribute("data-steer");
  if (direction === "left" || direction === "right") game.input.bindTouchButton(button, direction);
});

document.querySelectorAll("[data-drive]").forEach((button) => {
  const control = button.getAttribute("data-drive");
  if (control === "accelerate" || control === "brake") game.input.bindTouchButton(button, control);
});

game.startLoop();
