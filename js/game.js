import { Input } from "./input.js";
import {
  LEVEL_ONE_DISTANCE,
  LEVEL_ONE_COINS,
  LEVEL_ONE_OBSTACLES,
  LEVEL_ONE_STEP_TWO_START,
  LEVEL_ONE_SURFACES,
  SCORE_PER_SPEED_UNIT,
} from "./level-one.js";
import {
  LEVEL_TWO_DISTANCE,
  LEVEL_TWO_COINS,
  LEVEL_TWO_OBSTACLES,
  LEVEL_TWO_STEP_TWO_START,
  LEVEL_TWO_SURFACES,
} from "./level-two.js";
import { getObstacleVertices } from "./obstacle-shapes.js";
import { Player } from "./player.js";
import { Renderer } from "./renderer.js";
import { getSurfacePatchGeometry, getTrackBounds } from "./track.js";

const BEST_SCORE_KEY = "snowmobile-run-best";
const LEADERBOARD_KEY = "snowmobile-run-leaderboard";
const LEVEL_TWO_UNLOCK_KEY = "snowmobile-run-level-two-unlocked";

function polygonsIntersect(first, second) {
  for (const polygon of [first, second]) {
    for (let index = 0; index < polygon.length; index += 1) {
      const start = polygon[index];
      const end = polygon[(index + 1) % polygon.length];
      const axisX = -(end.y - start.y);
      const axisY = end.x - start.x;
      let firstMin = Infinity;
      let firstMax = -Infinity;
      let secondMin = Infinity;
      let secondMax = -Infinity;

      for (const point of first) {
        const projection = point.x * axisX + point.y * axisY;
        firstMin = Math.min(firstMin, projection);
        firstMax = Math.max(firstMax, projection);
      }
      for (const point of second) {
        const projection = point.x * axisX + point.y * axisY;
        secondMin = Math.min(secondMin, projection);
        secondMax = Math.max(secondMax, projection);
      }
      if (firstMax < secondMin || secondMax < firstMin) return false;
    }
  }
  return true;
}

function circleIntersectsPolygon(circle, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const start = polygon[index];
    const end = polygon[previous];
    const crosses = (start.y > circle.y) !== (end.y > circle.y)
      && circle.x < ((end.x - start.x) * (circle.y - start.y)) / (end.y - start.y) + start.x;
    if (crosses) inside = !inside;

    const edgeX = end.x - start.x;
    const edgeY = end.y - start.y;
    const lengthSquared = edgeX * edgeX + edgeY * edgeY;
    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((circle.x - start.x) * edgeX + (circle.y - start.y) * edgeY) / lengthSquared));
    const closestX = start.x + projection * edgeX;
    const closestY = start.y + projection * edgeY;
    const distanceX = circle.x - closestX;
    const distanceY = circle.y - closestY;
    if (distanceX * distanceX + distanceY * distanceY <= circle.radius * circle.radius) return true;
  }
  return inside;
}

export class Game {
  constructor(canvas, callbacks = {}) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.player = new Player();
    this.callbacks = callbacks;
    this.state = "ready";
    this.level = 1;
    this.levelDistance = LEVEL_ONE_DISTANCE;
    this.countdownRemaining = 0;
    this.lastCountdownDisplay = null;
    this.lastElapsedDisplay = -1;
    this.pausedState = null;
    this.levelTwoUnlocked = this.readLevelTwoUnlocked();
    this.obstacles = [];
    this.coins = [];
    this.coinCount = 0;
    this.coinBonus = 0;
    this.elapsed = 0;
    this.distance = 0;
    this.step = 1;
    this.surfaceSpawnIn = 7;
    this.surfacePatches = [];
    this.snowSpray = [];
    this.sprayAccumulator = 0;
    this.lastSpeedDisplay = -1;
    this.lastTractionDisplay = "";
    this.lastProgressDisplay = -1;
    this.lastTime = 0;
    this.sceneTime = 0;
    this.frameId = 0;
    this.best = this.readBestScore();
    this.leaderboard = this.readLeaderboard();
    this.onResize = () => this.handleResize();
    window.addEventListener("resize", this.onResize);
    this.handleResize();
    this.callbacks.onBestChange?.(this.best);
    this.callbacks.onLevelUnlockChange?.(this.levelTwoUnlocked);
  }

  readBestScore() {
    try {
      const saved = Number(window.localStorage.getItem(BEST_SCORE_KEY));
      return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
    } catch (error) {
      console.warn("Could not read the saved best score.", error);
      return 0;
    }
  }

  readLeaderboard() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(LEADERBOARD_KEY) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter((score) => Number.isFinite(score) && score > 0).map(Math.floor).sort((a, b) => b - a).slice(0, 5);
    } catch (error) {
      console.warn("Could not read the saved leaderboard.", error);
      return [];
    }
  }

  readLevelTwoUnlocked() {
    try {
      return window.localStorage.getItem(LEVEL_TWO_UNLOCK_KEY) === "true";
    } catch (error) {
      console.warn("Could not read the Level 2 unlock status.", error);
      return false;
    }
  }

  saveLevelTwoUnlock() {
    try {
      window.localStorage.setItem(LEVEL_TWO_UNLOCK_KEY, "true");
    } catch (error) {
      console.warn("Could not save the Level 2 unlock status.", error);
    }
  }

  saveBestScore() {
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, String(this.best));
    } catch (error) {
      console.warn("Could not save the best score.", error);
    }
  }

  saveLeaderboard(finalScore) {
    this.leaderboard = [...this.leaderboard, finalScore].sort((a, b) => b - a).slice(0, 5);
    try {
      window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(this.leaderboard));
    } catch (error) {
      console.warn("Could not save the leaderboard.", error);
    }
    this.callbacks.onLeaderboardChange?.(this.leaderboard);
  }

  handleResize() {
    this.renderer.resize();
    const { width, height } = this.renderer;
    if (this.state === "ready") {
      this.player.reset(width, height);
      this.player.x = width * 0.72;
      this.player.y = height * 0.76;
    }
    this.render();
  }

  startLoop() {
    if (this.frameId) return;
    this.lastTime = 0;
    this.frameId = window.requestAnimationFrame((time) => this.loop(time));
  }

  start(level = 1, allowLockedLevelTwo = false) {
    if (level !== 1 && level !== 2) throw new Error(`Unknown game level: ${level}`);
    if (level === 2 && !this.levelTwoUnlocked && !allowLockedLevelTwo) {
      throw new Error("Complete Level 1 to unlock the Frozen Lake.");
    }
    this.state = "countdown";
    this.level = level;
    this.levelDistance = level === 1 ? LEVEL_ONE_DISTANCE : LEVEL_TWO_DISTANCE;
    this.countdownRemaining = 3;
    this.lastCountdownDisplay = 3;
    this.pausedState = null;
    this.elapsed = 0;
    this.distance = 0;
    this.step = 1;
    this.surfaceSpawnIn = 7;
    const courseObstacles = level === 1 ? LEVEL_ONE_OBSTACLES : LEVEL_TWO_OBSTACLES;
    const courseCoins = level === 1 ? LEVEL_ONE_COINS : LEVEL_TWO_COINS;
    const courseSurfaces = level === 1 ? LEVEL_ONE_SURFACES : LEVEL_TWO_SURFACES;
    this.surfacePatches = courseSurfaces.map((patch) => ({ ...patch }));
    this.obstacles = courseObstacles.map((obstacle) => ({ ...obstacle, x: 0, y: 0, scale: 1 }));
    this.coins = courseCoins.map((coin) => ({ ...coin, value: 25, x: 0, y: 0, scale: 1 }));
    this.coinCount = 0;
    this.coinBonus = 0;
    this.snowSpray = [];
    this.sprayAccumulator = 0;
    this.lastSpeedDisplay = -1;
    this.lastTractionDisplay = "";
    this.lastProgressDisplay = -1;
    this.lastElapsedDisplay = 0;
    this.player.reset(this.renderer.width, this.renderer.height);
    this.updateCourseElements(this.renderer.width, this.renderer.height);
    this.callbacks.onCountdownChange?.(3);
    this.callbacks.onScoreChange?.(0);
    this.callbacks.onCoinCountChange?.(0, 0);
    this.callbacks.onRunTimeChange?.(0);
    this.callbacks.onLevelProgressChange?.(0, 0, this.levelDistance, this.level);
    this.callbacks.onTutorialChange?.(this.level, 1);
    this.callbacks.onStateChange?.("countdown", 0, this.level, this.coinCount, this.coinBonus);
  }

  pause() {
    if (this.state !== "running" && this.state !== "countdown") return;
    this.pausedState = this.state;
    this.state = "paused";
    this.callbacks.onStateChange?.("paused", Math.floor(this.distance), this.level, this.coinCount, this.coinBonus);
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = this.pausedState || "running";
    this.pausedState = null;
    if (this.state === "countdown") {
      const count = Math.ceil(this.countdownRemaining);
      if (count > 0) this.callbacks.onCountdownChange?.(count);
    }
    this.callbacks.onStateChange?.(this.state, Math.floor(this.distance), this.level, this.coinCount, this.coinBonus);
  }

  showMenu() {
    this.state = "ready";
    this.level = 1;
    this.levelDistance = LEVEL_ONE_DISTANCE;
    this.elapsed = 0;
    this.distance = 0;
    this.step = 1;
    this.countdownRemaining = 0;
    this.lastCountdownDisplay = null;
    this.pausedState = null;
    this.finishY = null;
    this.surfacePatches = [];
    this.obstacles = [];
    this.coins = [];
    this.coinCount = 0;
    this.coinBonus = 0;
    this.snowSpray = [];
    this.sprayAccumulator = 0;
    this.player.reset(this.renderer.width, this.renderer.height);
    this.player.x = this.renderer.width * 0.72;
    this.player.y = this.renderer.height * 0.76;
    this.callbacks.onCoinCountChange?.(0, 0);
    this.callbacks.onStateChange?.("ready", 0, 1, 0, 0);
  }

  loop(time) {
    this.frameId = 0;
    const deltaSeconds = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.05) : 0;
    this.lastTime = time;
    this.sceneTime += deltaSeconds;

    if (this.state === "countdown") {
      this.countdownRemaining = Math.max(0, this.countdownRemaining - deltaSeconds);
      const count = Math.ceil(this.countdownRemaining);
      if (count > 0 && count !== this.lastCountdownDisplay) {
        this.lastCountdownDisplay = count;
        this.callbacks.onCountdownChange?.(count);
      }
      if (this.countdownRemaining === 0) {
        this.state = "running";
        this.callbacks.onStateChange?.("running", Math.floor(this.distance), this.level, this.coinCount, this.coinBonus);
      }
    } else if (this.state === "running") {
      this.update(deltaSeconds);
    } else if (this.state === "gameover" || this.state === "finished") {
      this.updateSnowSpray(deltaSeconds, this.renderer.height, false);
    }
    this.render();
    this.frameId = window.requestAnimationFrame((nextTime) => this.loop(nextTime));
  }

  update(deltaSeconds) {
    this.elapsed += deltaSeconds;
    const elapsedDisplay = Math.floor(this.elapsed);
    if (elapsedDisplay !== this.lastElapsedDisplay) {
      this.lastElapsedDisplay = elapsedDisplay;
      this.callbacks.onRunTimeChange?.(elapsedDisplay);
    }
    const { width, height } = this.renderer;
    this.updateCourseElements(width, height);
    const surface = this.getSurfaceAtPlayer(width, height);

    this.player.update(
      this.input.horizontal,
      this.input.accelerating,
      this.input.braking,
      surface.grip,
      deltaSeconds,
      width,
      height,
    );
    this.callbacks.onEngineUpdate?.(this.player.speed, this.input.accelerating, this.input.braking);

    const speed = this.player.speed;
    const tractionPercent = Math.round(this.player.traction * 100);
    const tractionDisplay = `${surface.type}-${tractionPercent}`;
    if (tractionDisplay !== this.lastTractionDisplay) {
      this.lastTractionDisplay = tractionDisplay;
      this.callbacks.onTractionChange?.(tractionPercent, surface.type);
    }

    const speedPercent = Math.round(((speed - 110) / (650 - 110)) * 100);
    if (speedPercent !== this.lastSpeedDisplay) {
      this.lastSpeedDisplay = speedPercent;
      this.callbacks.onSpeedChange?.(speedPercent);
    }
    this.distance = Math.min(this.levelDistance, this.distance + speed * deltaSeconds * SCORE_PER_SPEED_UNIT);
    this.callbacks.onScoreChange?.(Math.floor(this.distance));
    const progress = Math.floor((this.distance / this.levelDistance) * 100);
    if (progress !== this.lastProgressDisplay) {
      this.lastProgressDisplay = progress;
      this.callbacks.onLevelProgressChange?.(progress, Math.floor(this.distance), this.levelDistance, this.level);
    }

    const stepTwoStart = this.level === 1 ? LEVEL_ONE_STEP_TWO_START : LEVEL_TWO_STEP_TWO_START;
    const nextStep = this.distance >= stepTwoStart ? 2 : 1;
    if (nextStep !== this.step) {
      this.step = nextStep;
      this.callbacks.onTutorialChange?.(this.level, this.step);
    }

    this.surfaceSpawnIn -= deltaSeconds;
    if (this.surfaceSpawnIn <= 0 && this.distance < this.levelDistance - 18) {
      this.spawnSurfacePatch();
      this.surfaceSpawnIn = 5.2 + Math.random() * 2.4;
    }
    this.updateCourseElements(width, height);
    this.collectCoins();
    this.updateSnowSpray(deltaSeconds, height);

    if (this.obstacles.some((obstacle) => this.collidesWith(obstacle))) {
      this.spawnEventParticles(["#fff1d2", "#ffbd72", "#ee6252"], 24, 105);
      this.end();
    } else if (this.distance >= this.levelDistance) {
      this.finish();
    }
  }

  projectDistance(targetDistance, width, height) {
    const gap = targetDistance - this.distance;
    const horizon = height * 0.55;
    if (gap < 0) return this.player.y + (-gap / SCORE_PER_SPEED_UNIT);
    const roadDepth = Math.max(1, this.player.y - horizon);
    const perspective = 9 / (gap + 9);
    return horizon + roadDepth * perspective;
  }

  updateCourseElements(width, height) {
    for (const patch of this.surfacePatches) {
      patch.y = this.projectDistance(patch.distance, width, height);
    }
    this.surfacePatches = this.surfacePatches.filter((patch) => patch.distance >= this.distance - 3);

    for (const obstacle of this.obstacles) {
      obstacle.y = this.projectDistance(obstacle.distance, width, height);
      const bounds = getTrackBounds(obstacle.y, width, height);
      const motion = obstacle.motionAmplitude
        ? Math.sin(this.elapsed * obstacle.motionFrequency + obstacle.motionPhase) * obstacle.motionAmplitude
        : 0;
      const lane = Math.max(-0.74, Math.min(0.74, obstacle.lane + motion));
      obstacle.x = width * 0.5 + lane * bounds.halfWidth;
      obstacle.scale = 0.42 + Math.max(0, Math.min(1, bounds.depth)) * 0.83;
    }
    this.obstacles = this.obstacles.filter((obstacle) => obstacle.distance >= this.distance - 3);

    for (const coin of this.coins) {
      coin.y = this.projectDistance(coin.distance, width, height);
      const bounds = getTrackBounds(coin.y, width, height);
      coin.x = width * 0.5 + coin.lane * bounds.halfWidth;
      coin.scale = 0.42 + Math.max(0, Math.min(1, bounds.depth)) * 0.83;
    }
    this.coins = this.coins.filter((coin) => coin.distance >= this.distance - 3);
    this.finishY = this.projectDistance(this.levelDistance, width, height);
  }

  collectCoins() {
    const polygon = this.player.getCollisionPolygon();
    const collected = [];
    this.coins = this.coins.filter((coin) => {
      const overlaps = circleIntersectsPolygon({
        x: coin.x,
        y: coin.y,
        radius: 11 * coin.scale,
      }, polygon);
      if (overlaps) collected.push(coin);
      return !overlaps;
    });

    for (const coin of collected) {
      this.coinCount += 1;
      this.coinBonus += coin.value;
      this.callbacks.onCoinCountChange?.(this.coinCount, this.coinBonus);
      this.callbacks.onCoinCollect?.(this.coinCount, coin.value);
    }
  }

  spawnSurfacePatch() {
    const type = this.level === 2 || Math.random() < 0.72 ? "ice" : "powder";
    this.surfacePatches.push({
      distance: Math.min(this.levelDistance - 6, this.distance + 21 + Math.random() * 18),
      lane: (Math.random() - 0.5) * 0.76,
      widthRatio: this.level === 2 ? 0.56 + Math.random() * 0.3 : 0.7 + Math.random() * 0.26,
      type,
      grip: type === "ice"
        ? (this.level === 2 ? 0.19 + Math.random() * 0.12 : 0.25 + Math.random() * 0.13)
        : 0.55 + Math.random() * 0.12,
    });
  }

  getSurfaceAtPlayer(width, height) {
    let activeSurface = this.level === 2
      ? { type: "ice", grip: 0.42 }
      : { type: "snow", grip: 0.88 };
    for (const patch of this.surfacePatches) {
      const bounds = getSurfacePatchGeometry(patch, width, height);
      const withinLength = Math.abs(this.player.y - bounds.y) <= bounds.height * 0.5 + this.player.hitboxHeight * 0.34;
      const withinWidth = Math.abs(this.player.x - bounds.x) <= bounds.width * 0.5 + this.player.hitboxWidth * 0.5;
      if (withinLength && withinWidth && patch.grip < activeSurface.grip) {
        activeSurface = patch;
      }
    }
    return activeSurface;
  }
  // Updates the snow spray effect during gameplay.
function updateSnowspray() {

  updateSnowSpray(deltaSeconds, height, emit = true) {
    if (emit) {
      const accelerating = this.input.accelerating;
      const sprayRate = (32 + this.player.speed * 0.075 + Math.abs(this.player.velocityX) * 0.045)
        * (accelerating ? 1.65 : 1);
      this.sprayAccumulator += sprayRate * deltaSeconds;
      while (this.sprayAccumulator >= 1) {
        this.sprayAccumulator -= 1;
        const life = 0.5 + Math.random() * 0.32;
        const side = Math.random() < 0.5 ? -1 : 1;
        this.snowSpray.push({
          x: this.player.x + side * this.player.width * 0.28 + (Math.random() - 0.5) * 10,
          y: this.player.y + this.player.height * 0.34 + Math.random() * 5,
          vx: side * (18 + this.player.speed * 0.08 + Math.random() * 65) - this.player.velocityX * 0.12,
          vy: 30 + this.player.speed * 0.16 + Math.random() * 120,
          radius: 2 + Math.random() * 3.6 + (accelerating ? 1.1 : 0),
          intensity: accelerating ? 1 : 0.68,
          life,
          maxLife: life,
        });
      }
    }

    for (const particle of this.snowSpray) {
      particle.x += particle.vx * deltaSeconds;
      particle.y += particle.vy * deltaSeconds;
      particle.vx *= Math.exp(-1.5 * deltaSeconds);
      particle.vy += 24 * deltaSeconds;
      particle.life -= deltaSeconds;
    }
    this.snowSpray = this.snowSpray.filter((particle) => particle.life > 0 && particle.y < height + 40);
  }

  spawnEventParticles(colors, count, speed) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.45 + Math.random() * 0.75);
      const life = 0.45 + Math.random() * 0.35;
      this.snowSpray.push({
        x: this.player.x + (Math.random() - 0.5) * 26,
        y: this.player.y + (Math.random() - 0.5) * 35,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        radius: 1.4 + Math.random() * 2.2,
        intensity: 1,
        spark: true,
        color: colors[index % colors.length],
        life,
        maxLife: life,
      });
    }
  }

  collidesWith(obstacle) {
    const playerPolygon = this.player.getCollisionPolygon();
    return polygonsIntersect(playerPolygon, getObstacleVertices(obstacle));
  }

  complete(outcome) {
    if (this.state !== "running") return;
    this.state = outcome;
    const finalScore = Math.floor(this.distance);
    if (finalScore > 0) this.saveLeaderboard(finalScore);
    if (finalScore > this.best) {
      this.best = finalScore;
      this.saveBestScore();
      this.callbacks.onBestChange?.(this.best);
    }
    this.callbacks.onStateChange?.(outcome, finalScore, this.level, this.coinCount, this.coinBonus);
  }

  end() {
    this.complete("gameover");
  }

  finish() {
    this.distance = this.levelDistance;
    this.spawnEventParticles(["#f6d58a", "#a9f3dc", "#f7fbef"], 38, 135);
    this.callbacks.onScoreChange?.(this.levelDistance);
    this.callbacks.onLevelProgressChange?.(100, this.levelDistance, this.levelDistance, this.level);
    if (this.level === 1 && !this.levelTwoUnlocked) {
      this.levelTwoUnlocked = true;
      this.saveLevelTwoUnlock();
      this.callbacks.onLevelUnlockChange?.(true);
    }
    this.complete("finished");
  }

  render() {
    this.renderer.draw({
      player: this.player,
      obstacles: this.obstacles.filter((obstacle) => obstacle.distance - this.distance <= 48),
      coins: this.coins.filter((coin) => coin.distance - this.distance <= 48),
      surfacePatches: this.surfacePatches,
      snowSpray: this.snowSpray,
      finishY: this.finishY,
      level: this.level,
      elapsed: this.sceneTime,
      running: this.state === "running",
      menu: this.state === "ready",
      accelerating: this.input.accelerating,
    });
  }
}
