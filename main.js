import { LOGICAL_WIDTH, LOGICAL_HEIGHT, LEVELS } from "./track.js";
import { createPlayer, updatePlayer } from "./player.js";
import { createInputController } from "./input.js";
import { renderScene } from "./renderer.js";
import { createMechanicsState, rotateNearbyWheel, updateMechanics } from "./mechanics.js";
import { createAudio } from "./audio.js";

const SAVE_KEY = "obsidian_planisphere_save_v1";

function loadCampaign() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Number.isInteger(parsed.highestUnlocked) && parsed.highestUnlocked >= 0 && parsed.highestUnlocked < LEVELS.length) {
        return {
          highestUnlocked: parsed.highestUnlocked,
          completed: Array.isArray(parsed.completed) ? parsed.completed : [],
          bestTimes: parsed.bestTimes && typeof parsed.bestTimes === "object" ? parsed.bestTimes : {},
        };
      }
    }
  } catch (_) {}
  return { highestUnlocked: 0, completed: [], bestTimes: {} };
}

function saveCampaign(camp) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(camp));
  } catch (_) {}
}

const STATES = Object.freeze({
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  WON: "WON",
  LOST: "LOST",
});

const ALLOWED_TRANSITIONS = Object.freeze({
  [STATES.MENU]: [STATES.PLAYING],
  [STATES.PLAYING]: [STATES.PAUSED, STATES.WON, STATES.LOST, STATES.MENU],
  [STATES.PAUSED]: [STATES.PLAYING, STATES.MENU],
  [STATES.WON]: [STATES.PLAYING, STATES.MENU],
  [STATES.LOST]: [STATES.PLAYING, STATES.MENU],
});

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("state-overlay");
const overlayKicker = document.getElementById("overlay-kicker");
const overlayTitle = document.getElementById("overlay-title");
const overlayDesc = document.getElementById("overlay-desc");
const menuGuide = document.getElementById("menu-guide");
const levelSelectGrid = document.getElementById("level-select-grid");
const btnPrimary = document.getElementById("btn-primary");
const btnSecondary = document.getElementById("btn-secondary");
const hudLevel = document.getElementById("hud-level");
const hudSpeed = document.getElementById("hud-speed");
const hudProgress = document.getElementById("hud-progress");
const hudObjective = document.getElementById("hud-objective");
const btnMute = document.getElementById("btn-mute");

const audio = createAudio();
const campaign = loadCampaign();

const state = {
  mode: STATES.MENU,
  levelIndex: 0,
  track: LEVELS[0],
  player: createPlayer(LEVELS[0]),
  mechanics: createMechanicsState(LEVELS[0]),
  elapsed: 0,
  lastTimestamp: 0,
  dpr: 1,
  confirmReset: false,
};

const input = createInputController({
  onPauseToggle: () => {
    if (state.mode === STATES.PLAYING) {
      audio.playPause(true);
      transitionTo(STATES.PAUSED);
    } else if (state.mode === STATES.PAUSED) {
      audio.playPause(false);
      transitionTo(STATES.PLAYING);
    }
  },
  onRestart: () => {
    if (state.mode !== STATES.MENU) restartSession();
  },
  onMenu: () => {
    if (state.mode !== STATES.MENU) transitionTo(STATES.MENU);
  },
  onInteractCW: () => {
    if (state.mode === STATES.PLAYING && rotateNearbyWheel(state.mechanics, state.player.x, state.player.y, 1)) {
      audio.unlock();
      audio.playWheelRotate();
    }
  },
  onInteractCCW: () => {
    if (state.mode === STATES.PLAYING && rotateNearbyWheel(state.mechanics, state.player.x, state.player.y, -1)) {
      audio.unlock();
      audio.playWheelRotate();
    }
  },
});

function resetSession() {
  state.track = LEVELS[state.levelIndex] || LEVELS[0];
  state.player = createPlayer(state.track);
  state.mechanics = createMechanicsState(state.track);
  state.elapsed = 0;
  input.clearKeys();
}

function restartSession() {
  resetSession();
  state.mode = STATES.PLAYING;
  syncOverlay();
  syncHud();
}

function transitionTo(next) {
  const allowed = ALLOWED_TRANSITIONS[state.mode];
  if (!allowed || !allowed.includes(next)) return false;
  if (next === STATES.PLAYING && state.mode !== STATES.PAUSED) {
    resetSession();
  }
  if (next !== STATES.PLAYING) {
    input.clearKeys();
  }
  state.mode = next;
  syncOverlay();
  syncHud();
  return true;
}

function syncHud() {
  if (hudLevel) hudLevel.textContent = `L${state.track.id}: ${state.track.name.toUpperCase()}`;
  if (hudSpeed) hudSpeed.textContent = `${Math.round(state.player.speed)}`;
  if (hudProgress) {
    const timeLeft = state.track.timeLimit ? Math.max(0, state.track.timeLimit - state.elapsed) : null;
    const timeStr = timeLeft !== null ? ` • ${timeLeft.toFixed(0)}s` : "";
    hudProgress.textContent = `${Math.round(state.player.progress * 100)}%${timeStr}`;
    hudProgress.classList.toggle("is-urgent", timeLeft !== null && timeLeft <= 10);
  }
  if (hudObjective) {
    const activeBridges = state.mechanics.bridges.filter((b) => b.state === "active").length;
    const totalBridges = state.mechanics.bridges.length;
    if (state.mode === STATES.WON) {
      hudObjective.textContent = "Course Complete";
    } else if (activeBridges === totalBridges) {
      hudObjective.textContent = "Reach Finish Gate";
    } else {
      hudObjective.textContent = `Align Wheels (${activeBridges}/${totalBridges} Bridges)`;
    }
  }
}

function renderLevelGrid() {
  if (!levelSelectGrid) return;
  levelSelectGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lvl-btn";
    if (idx === state.levelIndex) btn.classList.add("is-selected");
    if (campaign.completed.includes(idx)) btn.classList.add("is-completed");
    const unlocked = idx <= campaign.highestUnlocked;
    const best = campaign.bestTimes ? campaign.bestTimes[idx] : undefined;
    btn.disabled = !unlocked;
    btn.textContent = unlocked
      ? best !== undefined
        ? `L${lvl.id} • ${best}s`
        : `L${lvl.id}`
      : `L${lvl.id} 🔒`;
    btn.title = `Level ${lvl.id}: ${lvl.name}`;
    if (unlocked) {
      btn.addEventListener("click", () => {
        state.levelIndex = idx;
        transitionTo(STATES.PLAYING);
      });
    }
    levelSelectGrid.appendChild(btn);
  });
}

function syncOverlay() {
  if (state.mode === STATES.PLAYING) {
    overlay.hidden = true;
    return;
  }
  overlay.hidden = false;
  menuGuide.hidden = state.mode !== STATES.MENU;
  if (levelSelectGrid) levelSelectGrid.hidden = state.mode !== STATES.MENU;

  if (state.mode === STATES.MENU) {
    overlayKicker.textContent = `CELESTIAL RACING • ${campaign.completed.length}/${LEVELS.length} CLEARED`;
    overlayTitle.textContent = "OBSIDIAN PLANISPHERE";
    overlayDesc.textContent = "Select an unlocked level and pilot the astrolabe craft to the finish gate.";
    renderLevelGrid();
    btnPrimary.textContent = "PLAY";
    btnSecondary.hidden = true;
  } else if (state.mode === STATES.PAUSED) {
    overlayKicker.textContent = "RACE SUSPENDED";
    overlayTitle.textContent = "PAUSED";
    overlayDesc.textContent = "Press Space or click Resume to continue.";
    btnPrimary.textContent = "RESUME";
    btnSecondary.textContent = "MAIN MENU";
    btnSecondary.hidden = false;
  } else if (state.mode === STATES.WON) {
    const isFinal = state.levelIndex === LEVELS.length - 1;
    overlayKicker.textContent = isFinal ? "ALL 5 LEVELS CLEARED" : `LEVEL ${state.track.id} COMPLETE`;
    overlayTitle.textContent = isFinal ? "CAMPAIGN COMPLETE" : `${state.track.name.toUpperCase()} CLEARED`;
    overlayDesc.textContent = `Completed in ${state.elapsed.toFixed(1)}s.`;
    btnPrimary.textContent = isFinal ? (state.confirmReset ? "CONFIRM NEW CAMPAIGN?" : "NEW CAMPAIGN") : "NEXT LEVEL";
    btnSecondary.textContent = "MAIN MENU";
    btnSecondary.hidden = false;
  } else if (state.mode === STATES.LOST) {
    overlayKicker.textContent = "COURSE FAILED";
    overlayTitle.textContent = "CRAFT DISABLED";
    overlayDesc.textContent = "Restart to try the course again.";
    btnPrimary.textContent = "RESTART";
    btnSecondary.textContent = "MAIN MENU";
    btnSecondary.hidden = false;
  }
}

function resizeCanvas() {
  const stage = canvas.parentElement;
  const availW = stage ? stage.clientWidth - 20 : window.innerWidth;
  const availH = stage ? stage.clientHeight - 20 : window.innerHeight;
  const aspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;
  let cssW = Math.max(320, availW);
  let cssH = cssW / aspect;
  if (cssH > availH) {
    cssH = Math.max(180, availH);
    cssW = cssH * aspect;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.dpr = dpr;
  canvas.style.width = `${Math.floor(cssW)}px`;
  canvas.style.height = `${Math.floor(cssH)}px`;
  canvas.width = Math.floor(LOGICAL_WIDTH * dpr);
  canvas.height = Math.floor(LOGICAL_HEIGHT * dpr);
}

function frame(ts) {
  if (!state.lastTimestamp) state.lastTimestamp = ts;
  const dt = Math.min((ts - state.lastTimestamp) / 1000, 0.1);
  state.lastTimestamp = ts;

  if (state.mode === STATES.PLAYING) {
    state.elapsed += dt;
    const prevAligned = state.mechanics.wheels.filter((w) => w.aligned).length;
    const prevActive = state.mechanics.bridges.filter((b) => b.state === "active").length;
    updateMechanics(state.mechanics, state.player, dt);
    if (state.mechanics.wheels.filter((w) => w.aligned).length > prevAligned) audio.playWheelAligned();
    if (state.mechanics.bridges.filter((b) => b.state === "active").length > prevActive) audio.playBridgeActive();
    updatePlayer(state.player, input.getState(), dt, state.track, state.mechanics.bridges);
    syncHud();
    const timeLeft = state.track.timeLimit ? Math.max(0, state.track.timeLimit - state.elapsed) : null;
    if (timeLeft !== null && timeLeft <= 10 && timeLeft > 0) audio.playLowTime();
    if (state.mechanics.bridges.some((b) => b.mismatch)) audio.playMismatch();
    if (state.mechanics.hazardHit || (state.track.timeLimit && state.elapsed >= state.track.timeLimit)) {
      audio.playHazardHit();
      transitionTo(STATES.LOST);
    } else if (state.player.finished) {
      audio.playVictory(state.levelIndex === LEVELS.length - 1);
      if (!campaign.completed.includes(state.levelIndex)) {
        campaign.completed.push(state.levelIndex);
      }
      const prevBest = campaign.bestTimes[state.levelIndex];
      if (typeof prevBest !== "number" || state.elapsed < prevBest) {
        campaign.bestTimes[state.levelIndex] = Number(state.elapsed.toFixed(1));
      }
      if (state.levelIndex + 1 < LEVELS.length && state.levelIndex + 1 > campaign.highestUnlocked) {
        campaign.highestUnlocked = state.levelIndex + 1;
      }
      saveCampaign(campaign);
      transitionTo(STATES.WON);
    }
  }

  ctx.save();
  ctx.scale(state.dpr, state.dpr);
  renderScene(ctx, { player: state.player, track: state.track, mechanics: state.mechanics, elapsed: state.elapsed });
  ctx.restore();

  window.requestAnimationFrame(frame);
}

btnPrimary.addEventListener("click", () => {
  audio.unlock();
  if (state.mode === STATES.MENU || state.mode === STATES.PAUSED) {
    transitionTo(STATES.PLAYING);
  } else if (state.mode === STATES.WON) {
    if (state.levelIndex < LEVELS.length - 1) {
      state.levelIndex += 1;
      restartSession();
    } else if (!state.confirmReset) {
      state.confirmReset = true;
      syncOverlay();
    } else {
      state.confirmReset = false;
      campaign.highestUnlocked = 0;
      campaign.completed = [];
      saveCampaign(campaign);
      state.levelIndex = 0;
      transitionTo(STATES.MENU);
    }
  } else {
    restartSession();
  }
});
btnSecondary.addEventListener("click", () => transitionTo(STATES.MENU));
if (btnMute) {
  const syncMuteBtn = () => {
    const m = audio.isMuted();
    btnMute.textContent = m ? "MUTED" : "SOUND: ON";
    btnMute.setAttribute("aria-pressed", String(m));
  };
  syncMuteBtn();
  btnMute.addEventListener("click", () => {
    audio.unlock();
    audio.toggleMute();
    syncMuteBtn();
  });
}
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
syncOverlay();
syncHud();
window.requestAnimationFrame(frame);
