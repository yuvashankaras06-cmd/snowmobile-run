(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const gameShell = document.querySelector(".game-shell");
  const ui = {
    position: document.getElementById("position"),
    fieldCount: document.getElementById("fieldCount"),
    score: document.getElementById("score"),
    speed: document.getElementById("speed"),
    timer: document.getElementById("timer"),
    bestTime: document.getElementById("bestTime"),
    lapProgress: document.getElementById("lapProgress"),
    lapPercent: document.getElementById("lapPercent"),
    speedProgress: document.getElementById("speedProgress"),
    boostProgress: document.getElementById("boostProgress"),
    traction: document.getElementById("traction"),
    tractionProgress: document.getElementById("tractionProgress"),
    surfaceLabel: document.getElementById("surfaceLabel"),
    checkpointStatus: document.getElementById("checkpointStatus"),
    checkpointMarkers: Array.from(document.querySelectorAll("[data-checkpoint-marker]")),
    targetCount: document.getElementById("targetCount"),
    targetIndicators: Array.from(document.querySelectorAll("[data-target-indicator]")),
    collisionCount: document.getElementById("collisionCount"),
    levelNumber: document.getElementById("levelNumber"),
    levelName: document.getElementById("levelName"),
    message: document.getElementById("courseMessage"),
    startPanel: document.getElementById("startPanel"),
    levelCompletePanel: document.getElementById("levelCompletePanel"),
    levelCompleteKicker: document.getElementById("levelCompleteKicker"),
    levelCompleteScore: document.getElementById("levelCompleteScore"),
    levelCompleteCopy: document.getElementById("levelCompleteCopy"),
    finishPanel: document.getElementById("finishPanel"),
    finishKicker: document.getElementById("finishKicker"),
    finishTitle: document.getElementById("finishTitle"),
    finishCopy: document.getElementById("finishCopy"),
    pauseButton: document.getElementById("pauseButton"),
    resumeButton: document.getElementById("resumeButton"),
    restartRaceButton: document.getElementById("restartRaceButton"),
    pauseOverlay: document.getElementById("pauseOverlay"),
    soundButton: document.getElementById("soundButton"),
  };

  const keys = new Set();
  const levels = [
    {
      name: "2-STEP S-TURN",
      courseLength: 5200,
      timeLimit: 60,
      checkpoints: [{ progress: 1550 }, { progress: 3150 }],
      iceSpacing: 460,
      iceOffset: 210,
      iceLaneSpread: .48,
      iceDepth: 18,
      iceWidth: 1,
      iceHeight: 1,
      iceTraction: 38,
      iceMinimumTraction: 38,
      iceSteerPenalty: 0,
      obstacleSpacing: 215,
      movingHazardAmplitude: .27,
      movingHazardFrequency: 1.25,
      turns: [
        { start: 650, end: 1300, amount: .34 },
        { start: 2200, end: 2850, amount: -.34 },
      ],
      obstacles: [
        ["rock", -.68], ["ice", .53], ["barrier", 0], ["tree", -.4],
        ["rock", .68], ["ice", -.5], ["barrier", .42], ["tree", .35],
        ["ice", -.62], ["rock", .48], ["tree", -.3], ["barrier", -.38],
        ["rock", .62], ["ice", -.42], ["barrier", .35], ["tree", .52],
        ["ice", .58], ["rock", -.55], ["tree", .28], ["barrier", -.42],
        ["rock", -.62], ["ice", .46],
      ],
      targets: [{ progress: 950, x: 0 }, { progress: 3900, x: -.22 }],
      starCount: 21,
    },
    {
      name: "GLACIER CHICANE",
      courseLength: 6200,
      timeLimit: 70,
      checkpoints: [{ progress: 1750 }, { progress: 4050 }],
      iceSpacing: 250,
      iceOffset: 125,
      iceLaneSpread: .66,
      iceDepth: 42,
      iceWidth: 1.5,
      iceHeight: 1.8,
      iceTraction: 14,
      iceMinimumTraction: 6,
      iceSteerPenalty: 12,
      obstacleSpacing: 180,
      movingHazardAmplitude: .34,
      movingHazardFrequency: 1.45,
      turns: [
        { start: 300, end: 580, amount: .58 },
        { start: 1150, end: 1450, amount: -1.16 },
        { start: 2200, end: 2500, amount: 1.16 },
        { start: 3250, end: 3550, amount: -1.16 },
        { start: 4300, end: 4600, amount: .58 },
      ],
      obstacles: [
        ["ice", -.55], ["rock", .48], ["barrier", .2], ["snowball", -.35],
        ["rock", .68], ["ice", -.18], ["snowball", .52], ["barrier", -.5],
        ["ice", .62], ["rock", -.45], ["barrier", .4], ["snowball", -.12],
        ["rock", .3], ["ice", -.62], ["snowball", .48], ["barrier", -.35],
        ["ice", .16], ["rock", -.5], ["barrier", .55], ["snowball", .25],
        ["rock", -.62], ["ice", .45], ["barrier", -.2], ["snowball", .6],
        ["ice", -.4], ["rock", .58],
        ["barrier", .12], ["ice", -.62], ["snowball", .18], ["rock", -.28],
        ["barrier", -.58], ["ice", .56], ["rock", -.08], ["snowball", .42],
      ],
      targets: [{ progress: 1000, x: .08 }, { progress: 4750, x: -.3 }],
      starCount: 25,
    },
  ];
  const totalTargetsRequired = levels.reduce((total, level) => total + level.targets.length, 0);
  let levelIndex = 0;
  let courseLength = levels[0].courseLength;
  let raceTimeLimit = levels[0].timeLimit;
  let checkpoints = levels[0].checkpoints;
  const collisionPenalty = 50;
  const collisionLimit = 3;
  const maxSpeed = 360;
  const riders = [
    { name: "YOU", color: "#ff7651", player: true, x: 0, progress: 0, speed: 0, boost: 100, steering: 0, yawRate: 0, heading: 0, lateralVelocity: 0, slide: 0, traction: 100 },
    { name: "NOVA", color: "#f6d34a", x: -.22, progress: 0, speed: 0, boost: 0 },
    { name: "FROST", color: "#59bfff", x: .21, progress: 0, speed: 0, boost: 0 },
    { name: "ACE", color: "#bb8bff", x: .43, progress: 0, speed: 0, boost: 0 },
  ];
  const obstacles = [];
  const stars = [];
  const targets = [];
  const flakes = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastFrame = 0;
  let elapsed = 0;
  let timeRemaining = raceTimeLimit;
  let gameState = "ready";
  let cameraProgress = 0;
  let roadOffset = 0;
  let soundOn = false;
  let audioContext = null;
  let hitFlash = 0;
  let messageTimer = 0;
  let score = 0;
  let checkpointsReached = 0;
  let targetsCollected = 0;
  let targetsCollectedTotal = 0;
  let collisions = 0;

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  function configureLevel() {
    const level = levels[levelIndex];
    courseLength = level.courseLength;
    raceTimeLimit = level.timeLimit;
    checkpoints = level.checkpoints;
    ui.levelNumber.textContent = String(levelIndex + 1).padStart(2, "0");
    ui.levelName.textContent = level.name;
    ui.checkpointMarkers.forEach((marker, index) => {
      const checkpoint = checkpoints[index];
      marker.style.display = checkpoint ? "" : "none";
      if (checkpoint) marker.style.left = `${(checkpoint.progress / courseLength) * 100}%`;
    });
  }

  function setTargetIndicator(index, state) {
    const indicator = ui.targetIndicators[index];
    if (!indicator) return;
    indicator.classList.toggle("is-collected", state === "collected");
    indicator.classList.toggle("is-missed", state === "missed");
    const status = state === "collected" ? "collected" : state === "missed" ? "missed" : "not collected";
    indicator.setAttribute("aria-label", `Target ${index + 1} ${status}`);
  }

  function updateRaceControls() {
    ui.pauseButton.hidden = gameState !== "racing";
    ui.resumeButton.hidden = gameState !== "paused";
    ui.restartRaceButton.hidden = gameState === "ready";
    ui.pauseOverlay.hidden = gameState !== "paused";
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes.length = 0;
    const flakeCount = clamp(Math.round(width * height / 6200), 70, 280);
    for (let i = 0; i < flakeCount; i++) {
      flakes.push({
        x: rand(0, width),
        y: rand(0, height),
        r: rand(.65, 2.5),
        drift: rand(-14, 14),
        fall: rand(20, 78),
        depth: rand(.35, 1),
        alpha: rand(.2, .72),
        phase: rand(0, Math.PI * 2),
      });
    }
  }

  function reset(preserveCampaign = false) {
    keys.clear();
    elapsed = 0;
    timeRemaining = raceTimeLimit;
    ui.timer.textContent = formatTime(timeRemaining);
    ui.timer.classList.remove("is-low");
    cameraProgress = 0;
    roadOffset = 0;
    hitFlash = 0;
    messageTimer = 0;
    checkpointsReached = 0;
    ui.checkpointStatus.textContent = `CP 0/${checkpoints.length} · SECTION 1`;
    ui.checkpointMarkers.forEach((marker) => marker.classList.remove("is-reached"));
    ui.lapProgress.parentElement.setAttribute("aria-valuenow", "0");
    ui.lapProgress.style.width = "0%";
    ui.lapPercent.textContent = "0%";
    ui.position.innerHTML = "1<small>ST</small>";
    ui.speed.textContent = "00";
    ui.speedProgress.style.width = "0%";
    ui.boostProgress.style.width = "100%";
    ui.traction.textContent = "100%";
    ui.tractionProgress.style.width = "100%";
    ui.tractionProgress.classList.remove("is-low");
    ui.surfaceLabel.textContent = "POWDER · HIGH GRIP";
    stars.length = 0;
    targets.length = 0;
    targetsCollected = 0;
    ui.targetCount.textContent = `0/${levels[levelIndex].targets.length}`;
    ui.targetIndicators.forEach((_, index) => setTargetIndicator(index, "pending"));
    levels[levelIndex].targets.forEach((target) => {
      targets.push({ ...target, points: 250, collected: false, missed: false });
    });
    if (!preserveCampaign) {
      score = 0;
      targetsCollectedTotal = 0;
      collisions = 0;
      ui.collisionCount.textContent = `0/${collisionLimit}`;
      ui.collisionCount.classList.remove("is-critical");
    }
    ui.score.textContent = String(score).padStart(5, "0");
    obstacles.length = 0;
    riders.forEach((rider, index) => {
      rider.progress = 0;
      rider.speed = 0;
      rider.x = [0, -.22, .21, .43][index];
      rider.boost = index === 0 ? 100 : 0;
      rider.steering = 0;
      rider.yawRate = 0;
      rider.heading = 0;
      rider.lateralVelocity = 0;
      rider.slide = 0;
      rider.traction = 100;
    });
    const obstacleLayout = levels[levelIndex].obstacles;
    for (let i = 0; i < obstacleLayout.length; i++) {
      const [kind, lane] = obstacleLayout[i];
      obstacles.push({
        progress: playerLookAhead() + 140 + i * levels[levelIndex].obstacleSpacing,
        x: lane,
        kind,
        radius: [.88, 1.02, .94, 1.08][i % 4],
        hitWidth: kind === "barrier" ? .055 : kind === "tree" ? .04 : kind === "snowball" ? .03 : .025,
        moving: kind === "snowball",
        moveAmplitude: kind === "snowball" ? levels[levelIndex].movingHazardAmplitude : 0,
        moveFrequency: kind === "snowball" ? levels[levelIndex].movingHazardFrequency : 0,
        movePhase: i * 1.73,
        passed: false,
      });
    }
    const starLanes = [0, -.5, .25, .62, -.16, -.62, .42, .12];
    for (let i = 0; i < levels[levelIndex].starCount; i++) {
      stars.push({
        progress: playerLookAhead() + 135 + i * 230 + rand(-16, 16),
        x: starLanes[i % starLanes.length] + rand(-.07, .07),
        points: 100,
        collected: false,
      });
    }
    ui.startPanel.classList.add("is-hidden");
    ui.levelCompletePanel.hidden = true;
    ui.finishPanel.hidden = true;
    ui.finishPanel.classList.remove("is-victory");
    ui.finishPanel.classList.remove("is-loss");
    ui.finishKicker.textContent = "RUN COMPLETE";
    gameShell.classList.remove("is-ready");
    gameState = "racing";
    ui.message.textContent = "FIND YOUR LINE";
    updateRaceControls();
  }

  function trackCurve(progress) {
    return levels[levelIndex].turns.reduce(
      (curve, turn) => curve + turn.amount * smoothStep(turn.start, turn.end, progress),
      0
    );
  }

  function smoothStep(start, end, value) {
    const t = clamp((value - start) / (end - start), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function playerLookAhead() {
    const horizon = height * .29;
    const bottom = height + 55;
    const perspective = clamp((height * .79 - horizon) / (bottom - horizon), 0, 1.25);
    return perspective * 1100 - 250;
  }

  function icePatchAt(index) {
    const level = levels[levelIndex];
    return {
      progress: index * level.iceSpacing + level.iceOffset,
      lane: Math.sin(index * 12.9898) * level.iceLaneSpread,
    };
  }

  function surfaceAt(progress, riderX) {
    const level = levels[levelIndex];
    const sampleProgress = progress + playerLookAhead();
    const road = roadAt(sampleProgress);
    const riderOffset = riderX * Math.min(width * .26, road.width * .45);
    const firstPatch = Math.floor((sampleProgress - level.iceOffset) / level.iceSpacing) - 1;
    const scale = clamp(road.t, .12, 1);

    for (let index = firstPatch; index <= firstPatch + 2; index++) {
      if (index < 0) continue;
      const patch = icePatchAt(index);
      const patchOffset = patch.lane * road.width * .31;
      const patchWidth = road.width * (.055 + scale * .08) * level.iceWidth;
      if (Math.abs(sampleProgress - patch.progress) < level.iceDepth + scale * 12 && Math.abs(riderOffset - patchOffset) < patchWidth) {
        return "ICE";
      }
    }
    return "POWDER";
  }

  function roadAt(progress) {
    const horizon = height * .29;
    const bottom = height + 55;
    const t = clamp((progress - cameraProgress + 250) / 1100, 0, 1.25);
    const perspective = Math.max(0, t);
    const widthAt = Math.min(width * .76, width * (.055 + perspective * .36));
    const center = width * .5 + trackCurve(progress) * width * .57 * Math.min(1, perspective + .15);
    const y = horizon + (bottom - horizon) * perspective;
    return { center, width: widthAt, y, horizon, bottom, t: perspective };
  }

  function drawAurora() {
    ctx.save();
    ctx.globalAlpha = .2;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(24, height * .075);
    const aurora = ctx.createLinearGradient(width * .12, 0, width * .84, height * .42);
    aurora.addColorStop(0, "rgba(73,219,205,0)");
    aurora.addColorStop(.35, "rgba(110,238,222,.72)");
    aurora.addColorStop(.68, "rgba(137,216,255,.7)");
    aurora.addColorStop(1, "rgba(110,219,211,0)");
    ctx.strokeStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(width * .08, height * .2);
    ctx.bezierCurveTo(width * .28, height * .04, width * .42, height * .36, width * .63, height * .18);
    ctx.bezierCurveTo(width * .78, height * .06, width * .88, height * .2, width * 1.05, height * .1);
    ctx.stroke();
    ctx.globalAlpha = .12;
    ctx.lineWidth = Math.max(10, height * .025);
    ctx.beginPath();
    ctx.moveTo(width * -.04, height * .29);
    ctx.bezierCurveTo(width * .22, height * .12, width * .5, height * .36, width * .77, height * .2);
    ctx.stroke();
    ctx.restore();
  }

  function paintBackground(dt) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#94c5dc");
    sky.addColorStop(.29, "#d9eff8");
    sky.addColorStop(.3, "#effaff");
    sky.addColorStop(1, "#c5e3ef");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const sun = ctx.createRadialGradient(width * .78, height * .18, 5, width * .78, height * .18, width * .25);
    sun.addColorStop(0, "rgba(255,255,255,.76)");
    sun.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(width * .5, 0, width * .5, height * .5);

    drawAurora();
    drawMountain(width * .13, height * .29, width * .35, height * .31, "#abcbd9", "#e7f6fb");
    drawMountain(width * .56, height * .30, width * .42, height * .39, "#a9c9d7", "#e8f7fc");
    drawMountain(width * .78, height * .32, width * .3, height * .25, "#c0dce6", "#f0fbff");

    ctx.fillStyle = "#719c9a";
    ctx.beginPath();
    ctx.moveTo(0, height * .3);
    for (let x = 0; x <= width + 20; x += 16) {
      const y = height * .32 + Math.sin(x * .016) * height * .025 + Math.sin(x * .04 + 2) * height * .012;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height * .58);
    ctx.lineTo(0, height * .58);
    ctx.closePath();
    ctx.fill();

    const snowfield = ctx.createLinearGradient(0, height * .32, 0, height);
    snowfield.addColorStop(0, "#f7fdff");
    snowfield.addColorStop(.48, "#e6f4f9");
    snowfield.addColorStop(1, "#c5e2ed");
    ctx.fillStyle = snowfield;
    ctx.fillRect(0, height * .32, width, height);
    drawSnowDrifts();
    drawForest();
    drawRoad();
    drawFences();
    const speedFactor = gameState === "racing" ? riders[0].speed / maxSpeed : 0;
    const gust = Math.sin(elapsed * .42) * 8;
    flakes.forEach((flake) => {
      flake.x += (flake.drift + gust + speedFactor * 18) * flake.depth * dt;
      flake.y += flake.fall * dt * (.7 + flake.depth * (gameState === "racing" ? 1.35 + speedFactor * .9 : .75));
      if (flake.y > height + 4) { flake.y = -4; flake.x = rand(0, width); }
      if (flake.x < 0) flake.x = width;
      if (flake.x > width) flake.x = 0;
      const shimmer = .72 + Math.sin(elapsed * (1.4 + flake.depth) + flake.phase) * .28;
      ctx.globalAlpha = flake.alpha * shimmer;
      ctx.fillStyle = "#fff";
      if (flake.r > 1.8) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = .65;
        ctx.beginPath();
        ctx.moveTo(flake.x - flake.r, flake.y);
        ctx.lineTo(flake.x + flake.r, flake.y);
        ctx.moveTo(flake.x, flake.y - flake.r);
        ctx.lineTo(flake.x, flake.y + flake.r);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  }

  function drawSnowDrifts() {
    ctx.fillStyle = "rgba(109,177,199,.12)";
    ctx.beginPath();
    ctx.moveTo(0, height * .63);
    ctx.bezierCurveTo(width * .2, height * .57, width * .32, height * .7, width * .52, height * .64);
    ctx.bezierCurveTo(width * .72, height * .58, width * .83, height * .69, width, height * .61);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.48)";
    ctx.beginPath();
    ctx.moveTo(0, height * .72);
    ctx.bezierCurveTo(width * .22, height * .66, width * .34, height * .78, width * .55, height * .71);
    ctx.bezierCurveTo(width * .78, height * .65, width * .87, height * .75, width, height * .68);
    ctx.lineTo(width, height * .79);
    ctx.bezierCurveTo(width * .8, height * .85, width * .23, height * .83, 0, height * .89);
    ctx.closePath();
    ctx.fill();
  }

  function drawMountain(cx, base, peakWidth, peakHeight, color, snowColor) {
    const peakX = cx + Math.sin(cx * .017) * peakWidth * .08;
    const mountain = ctx.createLinearGradient(cx - peakWidth * .6, base - peakHeight * .35, cx + peakWidth * .5, base);
    mountain.addColorStop(0, color);
    mountain.addColorStop(1, "rgba(63,112,132,.58)");
    ctx.fillStyle = mountain;
    ctx.beginPath();
    ctx.moveTo(cx - peakWidth * .62, base);
    ctx.lineTo(peakX, base - peakHeight);
    ctx.lineTo(cx + peakWidth * .61, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(58,105,124,.12)";
    ctx.beginPath();
    ctx.moveTo(peakX, base - peakHeight);
    ctx.lineTo(cx + peakWidth * .61, base);
    ctx.lineTo(cx + peakWidth * .12, base - peakHeight * .04);
    ctx.closePath();
    ctx.fill();
    const cap = ctx.createLinearGradient(peakX, base - peakHeight, cx + peakWidth * .1, base - peakHeight * .42);
    cap.addColorStop(0, "#ffffff");
    cap.addColorStop(1, snowColor);
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.moveTo(peakX, base - peakHeight);
    ctx.lineTo(peakX - peakWidth * .17, base - peakHeight * .57);
    ctx.lineTo(peakX - peakWidth * .02, base - peakHeight * .64);
    ctx.lineTo(peakX + peakWidth * .08, base - peakHeight * .44);
    ctx.lineTo(peakX + peakWidth * .23, base - peakHeight * .56);
    ctx.closePath();
    ctx.fill();
  }

  function drawPine(x, y, size, tint, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#624d42";
    ctx.fillRect(x - size * .055, y - size * .22, size * .11, size * .3);
    ctx.fillStyle = tint;
    for (let i = 0; i < 3; i++) {
      const top = y - size * (.95 - i * .25);
      const half = size * (.31 + i * .055);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x - half, y - size * (.34 - i * .02));
      ctx.lineTo(x + half, y - size * (.34 - i * .02));
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(244,252,255,.94)";
      ctx.beginPath();
      ctx.moveTo(x, top + size * .1);
      ctx.lineTo(x - half * .43, top + size * .29);
      ctx.lineTo(x - half * .24, top + size * .27);
      ctx.lineTo(x, top + size * .38);
      ctx.lineTo(x + half * .34, top + size * .25);
      ctx.lineTo(x + half * .45, top + size * .28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = tint;
    }
    ctx.restore();
  }

  function drawForest() {
    const spacing = 105;
    const base = height * .34;
    for (let i = 0; i < Math.ceil(height / spacing) + 4; i++) {
      const distance = i * spacing + ((roadOffset * .48) % spacing);
      const y = base + distance;
      const progress = cameraProgress + (distance / Math.max(1, height)) * 1100 - 80;
      const road = roadAt(progress);
      const scale = .38 + (distance / height) * .95;
      const offset = 28 + scale * 18;
      drawPine(road.center - road.width / 2 - offset - scale * 22, y, 55 * scale, "#294e4b", .95);
      drawPine(road.center + road.width / 2 + offset + scale * 22, y, 61 * scale, "#315653", .92);
      if (i % 2 === 0) {
        drawPine(road.center - road.width / 2 - offset - scale * 70, y + 18, 45 * scale, "#66857a", .8);
        drawPine(road.center + road.width / 2 + offset + scale * 77, y + 22, 47 * scale, "#66857a", .8);
      }
    }
  }

  function drawRoad() {
    const points = [];
    const count = 36;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const progress = cameraProgress - 250 + t * 1100;
      const road = roadAt(progress);
      points.push(road);
    }
    const drawShoulder = (side) => {
      const shoulder = ctx.createLinearGradient(0, points[0].y, 0, points[points.length - 1].y);
      shoulder.addColorStop(0, "#e6f6fb");
      shoulder.addColorStop(1, "#a9d1df");
      ctx.fillStyle = shoulder;
      ctx.beginPath();
      points.forEach((p, index) => {
        const x = p.center + side * p.width / 2;
        if (index === 0) ctx.moveTo(x, p.y);
        else ctx.lineTo(x, p.y);
      });
      for (let index = points.length - 1; index >= 0; index--) {
        const p = points[index];
        const bank = 10 + p.t * 18;
        ctx.lineTo(p.center + side * (p.width / 2 + bank), p.y);
      }
      ctx.closePath();
      ctx.fill();
    };
    drawShoulder(-1);
    drawShoulder(1);
    const track = ctx.createLinearGradient(0, points[0].y, 0, points[points.length - 1].y);
    track.addColorStop(0, "#f8fdff");
    track.addColorStop(.52, "#ffffff");
    track.addColorStop(1, "#eaf7fb");
    ctx.fillStyle = track;
    ctx.beginPath();
    points.forEach((p, index) => {
      if (index === 0) ctx.moveTo(p.center - p.width / 2, p.y);
      else ctx.lineTo(p.center - p.width / 2, p.y);
    });
    points.slice().reverse().forEach((p) => ctx.lineTo(p.center + p.width / 2, p.y));
    ctx.closePath();
    ctx.fill();

    [-1, 1].forEach((side) => {
      ctx.beginPath();
      points.forEach((p, index) => {
        const x = p.center + side * p.width * .5;
        if (index === 0) ctx.moveTo(x, p.y);
        else ctx.lineTo(x, p.y);
      });
      ctx.strokeStyle = "rgba(63,137,161,.78)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      points.forEach((p, index) => {
        const x = p.center + side * (p.width / 2 + 2 + p.t * 3);
        if (index === 0) ctx.moveTo(x, p.y);
        else ctx.lineTo(x, p.y);
      });
      ctx.strokeStyle = "rgba(255,255,255,.96)";
      ctx.lineWidth = 2 + points[points.length - 1].t * 2;
      ctx.stroke();
    });

    drawIcePatches();

    for (let i = 0; i < 18; i++) {
      const progress = cameraProgress - 230 + i * 72 + ((roadOffset * .7) % 72);
      const road = roadAt(progress);
      if (road.t < .12) continue;
      const markerHeight = 2 + road.t * 8;
      ctx.fillStyle = "rgba(116,162,177,.23)";
      ctx.fillRect(road.center - markerHeight * 6, road.y, markerHeight * 12, markerHeight);
    }
  }

  function drawIcePatches() {
    const level = levels[levelIndex];
    const first = Math.max(0, Math.floor((cameraProgress - 100 - level.iceOffset) / level.iceSpacing));
    const last = Math.ceil((cameraProgress + 1050 - level.iceOffset) / level.iceSpacing);
    for (let index = first; index <= last; index++) {
      const patch = icePatchAt(index);
      const progress = patch.progress;
      const road = roadAt(progress);
      if (road.t < .12 || road.t > 1.12) continue;
      const x = road.center + patch.lane * road.width * .31;
      const scale = clamp(road.t, .12, 1);
      const patchWidth = road.width * (.055 + scale * .08) * level.iceWidth;
      const patchHeight = (2 + scale * 13) * level.iceHeight;
      ctx.save();
      const ice = ctx.createLinearGradient(x - patchWidth, road.y, x + patchWidth, road.y);
      ice.addColorStop(0, "rgba(131,207,229,.24)");
      ice.addColorStop(.5, "rgba(112,197,222,.78)");
      ice.addColorStop(1, "rgba(167,224,239,.3)");
      ctx.fillStyle = ice;
      ctx.shadowColor = "rgba(106,221,245,.72)";
      ctx.shadowBlur = 10 * scale;
      ctx.beginPath();
      ctx.ellipse(x, road.y - patchHeight * .12, patchWidth, patchHeight, Math.sin(index) * .08, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,.78)";
      ctx.lineWidth = Math.max(.7, scale * 1.3);
      ctx.beginPath();
      ctx.ellipse(x - patchWidth * .12, road.y - patchHeight * .4, patchWidth * .56, patchHeight * .28, 0, Math.PI * 1.08, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = "rgba(226,252,255,.72)";
      ctx.lineWidth = Math.max(.55, scale * .8);
      ctx.beginPath();
      ctx.moveTo(x - patchWidth * .28, road.y - patchHeight * .12);
      ctx.lineTo(x - patchWidth * .08, road.y + patchHeight * .14);
      ctx.lineTo(x + patchWidth * .02, road.y - patchHeight * .05);
      ctx.lineTo(x + patchWidth * .24, road.y + patchHeight * .16);
      ctx.stroke();
      const glint = elapsed * 1.8 + index * 2.1;
      const glintX = x + Math.sin(glint) * patchWidth * .46;
      const glintY = road.y + Math.cos(glint * .8) * patchHeight * .25;
      ctx.globalAlpha = .58 + Math.sin(glint * 1.7) * .32;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(glintX - 2 * scale, glintY - .6 * scale, 4 * scale, 1.2 * scale);
      ctx.fillRect(glintX - .6 * scale, glintY - 2 * scale, 1.2 * scale, 4 * scale);
      ctx.restore();
    }
  }

  function drawStar(star) {
    if (star.collected) return;
    const distance = star.progress - cameraProgress;
    if (distance < -35 || distance > 1120) return;
    const road = roadAt(star.progress);
    const scale = clamp(road.t, .12, 1.1);
    const x = road.center + star.x * road.width * .43;
    const y = road.y - 4 * scale;
    const pulse = 1 + Math.sin(elapsed * 5 + star.progress) * .1;
    const outer = 9 * scale * pulse;
    const inner = outer * .46;

    ctx.save();
    ctx.shadowColor = "#ffcb38";
    ctx.shadowBlur = 18 * scale;
    ctx.fillStyle = "#ffd54d";
    ctx.strokeStyle = "#fff4be";
    ctx.lineWidth = Math.max(.7, scale * 1.5);
    ctx.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = -Math.PI / 2 + point * Math.PI / 5;
      const radius = point % 2 === 0 ? outer : inner;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTarget(target, index) {
    if (target.collected || target.missed) return;
    const distance = target.progress - cameraProgress;
    if (distance < -35 || distance > 1120) return;
    const road = roadAt(target.progress);
    const scale = clamp(road.t, .16, 1.1);
    const x = road.center + target.x * road.width * .43;
    const y = road.y - 5 * scale;
    const radius = Math.max(4, 12 * scale) * (1 + Math.sin(elapsed * 4 + index) * .08);

    ctx.save();
    ctx.shadowColor = "#56e5ff";
    ctx.shadowBlur = 16 * scale;
    ctx.lineWidth = Math.max(1.2, 2.5 * scale);
    ctx.strokeStyle = "#06394c";
    ctx.beginPath();
    ctx.arc(x, y, radius + 2 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#65eaff";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffd45e";
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, radius * .28), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - radius * 1.45, y);
    ctx.lineTo(x - radius * .65, y);
    ctx.moveTo(x + radius * .65, y);
    ctx.lineTo(x + radius * 1.45, y);
    ctx.moveTo(x, y - radius * 1.45);
    ctx.lineTo(x, y - radius * .65);
    ctx.moveTo(x, y + radius * .65);
    ctx.lineTo(x, y + radius * 1.45);
    ctx.stroke();
    ctx.fillStyle = "#073449";
    ctx.fillRect(x - 9 * scale, y - radius - 13 * scale, 18 * scale, 9 * scale);
    ctx.fillStyle = "#f4fbff";
    ctx.font = `700 ${Math.max(5, 7 * scale)}px "DM Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`T${index + 1}`, x, y - radius - 8.5 * scale);
    ctx.restore();
  }

  function drawFences() {
    for (const side of [-1, 1]) {
      const posts = [];
      for (let distance = -120; distance <= 960; distance += 88) {
        const road = roadAt(cameraProgress + distance);
        if (road.y < height * .31 || road.y > height + 20) continue;
        const scale = clamp(.18 + road.t * .72, .18, 1);
        posts.push({
          x: road.center + side * (road.width / 2 + 12 + scale * 8),
          y: road.y - 2 * scale,
          scale,
        });
      }
      if (posts.length < 2) continue;

      for (const railHeight of [.52, .88]) {
        ctx.beginPath();
        posts.forEach((post, index) => {
          const y = post.y - railHeight * 18 * post.scale;
          if (index === 0) ctx.moveTo(post.x, y);
          else ctx.lineTo(post.x, y);
        });
        ctx.strokeStyle = "#76513a";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.beginPath();
        posts.forEach((post, index) => {
          const y = post.y - railHeight * 18 * post.scale - 1.2 * post.scale;
          if (index === 0) ctx.moveTo(post.x, y);
          else ctx.lineTo(post.x, y);
        });
        ctx.strokeStyle = "rgba(227,190,146,.75)";
        ctx.lineWidth = .8;
        ctx.stroke();
      }

      posts.forEach((post) => {
        const postHeight = 23 * post.scale;
        ctx.fillStyle = "#68472f";
        ctx.fillRect(post.x - 1.7 * post.scale, post.y - postHeight, 3.4 * post.scale, postHeight);
        ctx.fillStyle = "#a77950";
        ctx.fillRect(post.x - 1.7 * post.scale, post.y - postHeight, .9 * post.scale, postHeight);
        ctx.fillStyle = "#f4fbff";
        ctx.fillRect(post.x - 2 * post.scale, post.y - postHeight, 4 * post.scale, 2.5 * post.scale);
      });
    }
  }

  function drawCheckpoint(checkpoint, index) {
    const distance = checkpoint.progress - cameraProgress;
    if (distance < -40 || distance > 1120) return;
    const road = roadAt(checkpoint.progress);
    const scale = clamp(road.t, .2, 1);
    const halfWidth = road.width * .43;
    const postHeight = 58 * scale;
    const top = road.y - postHeight;

    ctx.save();
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(59,211,243,.9)";
    ctx.shadowBlur = 12 * scale;
    ctx.strokeStyle = "rgba(7,57,77,.9)";
    ctx.lineWidth = Math.max(4, 10 * scale);
    ctx.beginPath();
    ctx.moveTo(road.center - halfWidth, road.y);
    ctx.lineTo(road.center - halfWidth, top);
    ctx.moveTo(road.center + halfWidth, road.y);
    ctx.lineTo(road.center + halfWidth, top);
    ctx.moveTo(road.center - halfWidth, top);
    ctx.lineTo(road.center + halfWidth, top);
    ctx.stroke();
    ctx.strokeStyle = "#63e5ff";
    ctx.lineWidth = Math.max(2, 4 * scale);
    ctx.stroke();
    ctx.restore();

    const bannerWidth = Math.max(50 * scale, halfWidth * 1.25);
    const bannerHeight = Math.max(12 * scale, 15 * scale);
    ctx.fillStyle = "rgba(7,35,51,.94)";
    roundedRect(road.center - bannerWidth / 2, top - bannerHeight, bannerWidth, bannerHeight, 3 * scale);
    ctx.fill();
    ctx.strokeStyle = "#75eaff";
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.stroke();
    ctx.fillStyle = "#ffd45e";
    ctx.fillRect(road.center - bannerWidth / 2 + 4 * scale, top - bannerHeight + 4 * scale, 4 * scale, 4 * scale);
    ctx.fillStyle = "#f1fbff";
    ctx.font = `700 ${Math.max(6, 9 * scale)}px "DM Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`CHECKPOINT ${String(index + 1).padStart(2, "0")}`, road.center, top - bannerHeight / 2);
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = "rgba(80,220,247,.9)";
    ctx.fillRect(road.center - halfWidth, road.y - 3 * scale, road.width * .86, Math.max(2, 4 * scale));
  }

  function drawSnowmobile(x, y, scale, color, heading, isPlayer, slide, slideDirection, steering, speed) {
    const speedRatio = isPlayer ? clamp(speed / maxSpeed, 0, 1) : 0;
    const bob = isPlayer
      ? Math.sin(elapsed * (6 + speedRatio * 12)) * (.25 + speedRatio * 1.1)
      : Math.sin(elapsed * 5 + x * .02) * .45;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(heading);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(24,48,59,.3)";
    ctx.beginPath();
    ctx.ellipse(1, 14, 22, 37, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isPlayer && speedRatio > .08) {
      for (let i = 0; i < 5; i++) {
        const phase = elapsed * 9 + i * 1.8;
        const wakeX = Math.sin(phase) * (3 + speedRatio * 10) - slideDirection * slide * 8;
        const wakeY = 30 + i * 5 + (elapsed * 14 % 5);
        ctx.globalAlpha = (.34 + speedRatio * .22) * (1 - i / 6);
        ctx.fillStyle = "#f5fdff";
        ctx.beginPath();
        ctx.ellipse(wakeX, wakeY, 2 + i * .8, 1.4 + i * .45, Math.sin(phase) * .2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (isPlayer && slide > .1) {
      ctx.globalAlpha = Math.min(.55, slide * .75);
      ctx.fillStyle = "#f8fdff";
      ctx.beginPath();
      ctx.ellipse(-slideDirection * 15, 28, 4 + slide * 5, 3 + slide * 2, 0, 0, Math.PI * 2);
      ctx.ellipse(-slideDirection * 21, 34, 3 + slide * 4, 2 + slide * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Twin front skis and suspension.
    const skiSteer = isPlayer ? steering * .22 : Math.sin(elapsed * 1.4 + x * .01) * .035;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 15, -37);
      ctx.rotate(skiSteer);
      ctx.fillStyle = "#17242c";
      roundedRect(-2.6, -6, 5.2, 53, 2.5);
      ctx.fill();
      ctx.strokeStyle = "#a7c2cd";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 42);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = "#394c54";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 5, -18);
      ctx.lineTo(side * 14, -27);
      ctx.lineTo(side * 15, -7);
      ctx.stroke();
    });

    // Rear rubber track with visible transverse tread.
    ctx.fillStyle = "#233f4b";
    roundedRect(-11, 10, 22, 27, 6);
    ctx.fill();
    ctx.fillStyle = "#101b21";
    roundedRect(-8, 12, 16, 23, 4);
    ctx.fill();
    ctx.strokeStyle = "#82969c";
    ctx.lineWidth = 1.4;
    const treadOffset = isPlayer ? (roadOffset * .08) % 4 : 0;
    for (let treadY = 15 + treadOffset; treadY <= 32; treadY += 4) {
      ctx.beginPath();
      ctx.moveTo(-7, treadY);
      ctx.lineTo(7, treadY);
      ctx.stroke();
    }

    // Red hood and black side panels.
    const bodyColor = isPlayer ? "#e63f36" : color;
    const bodyHighlight = isPlayer ? "#ff6655" : "#ffffff";
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, -45);
    ctx.quadraticCurveTo(3, -43, 5, -36);
    ctx.lineTo(12, -16);
    ctx.lineTo(13, 4);
    ctx.lineTo(9, 19);
    ctx.lineTo(0, 23);
    ctx.lineTo(-9, 19);
    ctx.lineTo(-13, 4);
    ctx.lineTo(-12, -16);
    ctx.lineTo(-5, -36);
    ctx.quadraticCurveTo(-3, -43, 0, -45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#9f2527";
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.lineTo(-7, -4);
    ctx.lineTo(-7, 15);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -8);
    ctx.lineTo(7, -4);
    ctx.lineTo(7, 15);
    ctx.lineTo(10, 12);
    ctx.closePath();
    ctx.fill();

    // Hood stripe and front headlight.
    ctx.fillStyle = "#202b31";
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(4, -31);
    ctx.lineTo(6, -17);
    ctx.lineTo(0, -12);
    ctx.lineTo(-6, -17);
    ctx.lineTo(-4, -31);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = bodyHighlight;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(2.5, -35);
    ctx.lineTo(0, -32);
    ctx.lineTo(-2.5, -35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f5f6d8";
    ctx.shadowColor = "#fff7c7";
    ctx.shadowBlur = isPlayer ? 3 + speedRatio * 7 : 0;
    ctx.beginPath();
    ctx.ellipse(0, -41, 2.4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Seat and seated rider.
    ctx.fillStyle = "#111b20";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(-6, -3, -3, -5);
    ctx.lineTo(3, -5);
    ctx.quadraticCurveTo(6, -3, 5, 0);
    ctx.lineTo(6, 10);
    ctx.quadraticCurveTo(0, 14, -6, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#151f26";
    ctx.beginPath();
    ctx.ellipse(0, 6, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isPlayer ? "#d83230" : color;
    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.quadraticCurveTo(-8, -7, -4, -9);
    ctx.lineTo(4, -9);
    ctx.quadraticCurveTo(8, -7, 7, -2);
    ctx.lineTo(5, 7);
    ctx.lineTo(-5, 7);
    ctx.closePath();
    ctx.fill();

    // Arms reach forward to the handlebars.
    ctx.strokeStyle = "#182329";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.lineTo(-13, -14);
    ctx.moveTo(5, -6);
    ctx.lineTo(13, -14);
    ctx.stroke();
    ctx.strokeStyle = "#e9f4f6";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13, -14);
    ctx.lineTo(13, -14);
    ctx.stroke();
    ctx.fillStyle = "#111a1f";
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.arc(side * 13, -14, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Helmet with a dark visor makes the rider legible from above.
    ctx.fillStyle = "#101b22";
    ctx.beginPath();
    ctx.ellipse(0, -14, 7.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isPlayer ? "#f5f8f5" : "#eaf4f6";
    ctx.beginPath();
    ctx.ellipse(0, -15.5, 5.7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#24353d";
    roundedRect(-5.4, -17, 10.8, 3.5, 1.7);
    ctx.fill();
    ctx.fillStyle = isPlayer ? "#d83230" : color;
    ctx.fillRect(-1.2, -21, 2.4, 3);

    ctx.strokeStyle = "#182f3a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, -21);
    ctx.lineTo(-11, -17);
    ctx.moveTo(15, -21);
    ctx.lineTo(11, -17);
    ctx.stroke();
    ctx.restore();
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function obstacleLaneAt(obstacle) {
    if (!obstacle.moving) return obstacle.x;
    return clamp(
      obstacle.x + Math.sin(elapsed * obstacle.moveFrequency + obstacle.movePhase) * obstacle.moveAmplitude,
      -.82,
      .82
    );
  }

  function obstacleVelocityAt(obstacle) {
    if (!obstacle.moving) return 0;
    return Math.cos(elapsed * obstacle.moveFrequency + obstacle.movePhase) * obstacle.moveAmplitude * obstacle.moveFrequency;
  }

  function drawObstacle(obstacle) {
    const distance = obstacle.progress - cameraProgress;
    if (distance < -40 || distance > 1120) return;
    const road = roadAt(obstacle.progress);
    const scale = clamp(road.t, .12, 1.15);
    const lane = obstacleLaneAt(obstacle);
    const x = road.center + lane * road.width * .43;
    const y = road.y;
    if (obstacle.kind === "tree") {
      drawPine(x, y, 27 * scale * obstacle.radius, "#2c5651", 1);
    } else if (obstacle.kind === "rock") {
      drawSnowRock(x, y, scale * obstacle.radius);
    } else if (obstacle.kind === "ice") {
      drawIceBlock(x, y, scale * obstacle.radius);
    } else if (obstacle.kind === "snowball") {
      drawSnowball(x, y, scale * obstacle.radius, elapsed * 5 + obstacle.movePhase, obstacleVelocityAt(obstacle));
    } else {
      drawWoodBarrier(x, y, scale * obstacle.radius);
    }
  }

  function drawSnowball(x, y, scale, rotation, velocity) {
    const radius = Math.max(5, 15 * scale);
    const centerY = y - radius * .58;
    const direction = Math.sign(velocity) || 1;

    ctx.save();
    for (let i = 0; i < 3; i++) {
      const offset = radius * (1.15 + i * .55);
      const yOffset = (i - 1) * radius * .42 + Math.sin(rotation + i * 2) * radius * .12;
      ctx.strokeStyle = `rgba(227,250,255,${.62 - i * .14})`;
      ctx.lineWidth = Math.max(1, 2 * scale);
      ctx.beginPath();
      ctx.moveTo(x - direction * offset, centerY + yOffset);
      ctx.lineTo(x - direction * (offset + radius * .55), centerY + yOffset);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(37,67,77,.25)";
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * scale, radius * 1.2, radius * .36, 0, 0, Math.PI * 2);
    ctx.fill();
    const snow = ctx.createRadialGradient(x - radius * .38, centerY - radius * .42, radius * .12, x, centerY, radius);
    snow.addColorStop(0, "#ffffff");
    snow.addColorStop(.55, "#c9eff9");
    snow.addColorStop(1, "#67adca");
    ctx.fillStyle = snow;
    ctx.strokeStyle = "#f4fdff";
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.shadowColor = "#80eaff";
    ctx.shadowBlur = 9 * scale;
    ctx.beginPath();
    ctx.arc(x, centerY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(x, centerY);
    ctx.rotate(rotation);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(54,133,163,.72)";
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * .43, radius * .9, 0, -.9, .9);
    ctx.ellipse(0, 0, radius * .43, radius * .9, 0, Math.PI - .9, Math.PI + .9);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "rgba(235,251,255,.88)";
    for (let i = 0; i < 3; i++) {
      const offset = radius * (1.05 + i * .42);
      const fleckY = centerY + Math.sin(rotation * .7 + i * 2.1) * radius * .55;
      ctx.beginPath();
      ctx.arc(x - direction * offset, fleckY, Math.max(.7, scale * 1.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSnowRock(x, y, scale) {
    ctx.fillStyle = "rgba(37,67,77,.24)";
    ctx.beginPath();
    ctx.ellipse(x, y + 3 * scale, 13 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#788f98";
    ctx.beginPath();
    ctx.moveTo(x - 12 * scale, y - 1 * scale);
    ctx.lineTo(x - 8 * scale, y - 8 * scale);
    ctx.lineTo(x - 2 * scale, y - 10 * scale);
    ctx.lineTo(x + 7 * scale, y - 8 * scale);
    ctx.lineTo(x + 12 * scale, y - 2 * scale);
    ctx.lineTo(x + 8 * scale, y + 5 * scale);
    ctx.lineTo(x - 5 * scale, y + 6 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f1faff";
    ctx.beginPath();
    ctx.moveTo(x - 8 * scale, y - 7 * scale);
    ctx.lineTo(x - 2 * scale, y - 10 * scale);
    ctx.lineTo(x + 7 * scale, y - 8 * scale);
    ctx.lineTo(x + 3 * scale, y - 4 * scale);
    ctx.lineTo(x - 2 * scale, y - 5 * scale);
    ctx.lineTo(x - 6 * scale, y - 3 * scale);
    ctx.closePath();
    ctx.fill();
  }

  function drawIceBlock(x, y, scale) {
    ctx.fillStyle = "rgba(37,67,77,.2)";
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * scale, 13 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    const ice = ctx.createLinearGradient(x - 11 * scale, y - 12 * scale, x + 11 * scale, y + 11 * scale);
    ice.addColorStop(0, "#e6fbff");
    ice.addColorStop(.45, "#88d2e7");
    ice.addColorStop(1, "#4c9fbd");
    ctx.fillStyle = ice;
    roundedRect(x - 11 * scale, y - 12 * scale, 22 * scale, 22 * scale, 3 * scale);
    ctx.fill();
    ctx.strokeStyle = "rgba(239,253,255,.9)";
    ctx.lineWidth = Math.max(.7, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(x - 7 * scale, y - 8 * scale);
    ctx.lineTo(x + 2 * scale, y - 8 * scale);
    ctx.lineTo(x + 7 * scale, y - 2 * scale);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.62)";
    ctx.beginPath();
    ctx.moveTo(x - 6 * scale, y + 4 * scale);
    ctx.lineTo(x - 1 * scale, y - 2 * scale);
    ctx.lineTo(x + 3 * scale, y + 4 * scale);
    ctx.closePath();
    ctx.fill();
  }

  function drawWoodBarrier(x, y, scale) {
    ctx.fillStyle = "rgba(37,67,77,.24)";
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * scale, 24 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#68472f";
    ctx.fillRect(x - 28 * scale, y - 9 * scale, 56 * scale, 5 * scale);
    ctx.fillStyle = "#956b46";
    ctx.fillRect(x - 28 * scale, y - 10 * scale, 56 * scale, 2 * scale);
    ctx.fillStyle = "#5a3d2b";
    ctx.fillRect(x - 23 * scale, y - 4 * scale, 46 * scale, 4 * scale);
    [-26, 26].forEach((postX) => {
      ctx.fillStyle = "#68472f";
      ctx.fillRect(x + postX * scale - 2 * scale, y - 14 * scale, 4 * scale, 20 * scale);
      ctx.fillStyle = "#f3fbff";
      ctx.fillRect(x + postX * scale - 2.5 * scale, y - 14 * scale, 5 * scale, 2.5 * scale);
    });
    ctx.strokeStyle = "rgba(239,213,175,.7)";
    ctx.lineWidth = Math.max(.6, scale);
    ctx.beginPath();
    ctx.moveTo(x - 22 * scale, y - 7 * scale);
    ctx.lineTo(x + 22 * scale, y - 7 * scale);
    ctx.stroke();
  }

  function drawRiders() {
    const sorted = riders.slice().sort((a, b) => a.progress - b.progress);
    sorted.forEach((rider) => {
      const distance = rider.progress - cameraProgress;
      if (!rider.player && (distance < -130 || distance > 1050)) return;
      const road = roadAt(rider.progress);
      const playerRoad = rider.player ? roadAt(rider.progress + playerLookAhead()) : road;
      const x = rider.player
        ? playerRoad.center + rider.x * Math.min(width * .26, playerRoad.width * .45)
        : road.center + rider.x * road.width * .43;
      const y = rider.player ? height * .79 : road.y - 9 * road.t;
      const scale = rider.player ? clamp(width / 1000, .72, 1.12) : clamp(.22 + road.t * .75, .24, .86);
      const heading = rider.player ? rider.heading : 0;
      const slide = rider.player ? rider.slide : 0;
      const slideDirection = rider.player ? Math.sign(rider.lateralVelocity) : 0;
      drawSnowmobile(
        x,
        y,
        scale,
        rider.color,
        heading,
        rider.player,
        slide,
        slideDirection,
        rider.steering || 0,
        rider.speed
      );
      if (!rider.player && road.t > .23) {
        ctx.fillStyle = "rgba(17,45,56,.7)";
        ctx.font = `600 ${Math.max(8, 9 * road.t)}px "DM Mono", monospace`;
        ctx.textAlign = "center";
        ctx.fillText(rider.name, x, y - 28 * scale);
      }
    });
  }

  function update(dt) {
    if (gameState !== "racing") return;
    elapsed += dt;
    timeRemaining = Math.max(0, timeRemaining - dt);
    if (timeRemaining <= 0) {
      timeOutRace();
      return;
    }
    messageTimer = Math.max(0, messageTimer - dt);
    const player = riders[0];
    const left = keys.has("ArrowLeft") || keys.has("a") || keys.has("A");
    const right = keys.has("ArrowRight") || keys.has("d") || keys.has("D");
    const accelerating = keys.has("ArrowUp") || keys.has("w") || keys.has("W");
    const braking = keys.has("ArrowDown") || keys.has("s") || keys.has("S");
    const boosting = keys.has(" ") && player.boost > 0;
    const steeringInput = (right ? 1 : 0) - (left ? 1 : 0);
    const level = levels[levelIndex];
    const surface = surfaceAt(player.progress, player.x);
    const turnStress = Math.abs(steeringInput) * Math.min(1, player.speed / maxSpeed);
    const targetTraction = surface === "ICE"
      ? Math.max(level.iceMinimumTraction, level.iceTraction - level.iceSteerPenalty * turnStress)
      : 100;
    player.traction += (targetTraction - player.traction) * Math.min(1, dt * (targetTraction < player.traction ? 7 : 3));
    const grip = player.traction / 100;

    const throttleRatio = player.speed / maxSpeed;
    const throttleForce = accelerating ? 205 * (1 - throttleRatio * .28) : 0;
    const rollingFriction = 12 + player.speed * .045;
    const airDrag = throttleRatio * throttleRatio * 22;
    player.speed += (throttleForce - rollingFriction - airDrag) * dt;
    if (braking) player.speed -= (190 + player.speed * .14) * (.45 + grip * .55) * dt;
    if (boosting) {
      player.speed += 155 * dt;
      player.boost = Math.max(0, player.boost - 35 * dt);
    } else {
      player.boost = Math.min(100, player.boost + 7 * dt);
    }
    player.speed = clamp(player.speed, 0, maxSpeed + (boosting ? 90 : 0));
    const speedRatio = player.speed / maxSpeed;
    player.steering += (steeringInput - player.steering) * Math.min(1, dt * (steeringInput ? 3 + grip * 5 : 1 + grip * 4));
    const steeringAuthority = .25 + grip * .75;
    const targetYawRate = player.steering * (.1 + speedRatio * .48) * steeringAuthority;
    player.yawRate += (targetYawRate - player.yawRate) * Math.min(1, dt * (2 + grip * 5));
    player.heading = clamp(
      (player.heading + player.yawRate * dt) * Math.exp(-(.45 + grip * 2) * dt),
      -.65,
      .65
    );
    const targetLateralVelocity = Math.sin(player.heading) * (.4 + speedRatio * 1.5);
    player.lateralVelocity += (targetLateralVelocity - player.lateralVelocity) * Math.min(1, dt * (.5 + grip * 7.5));
    player.x += player.lateralVelocity * dt;
    player.x = clamp(player.x, -.95, .95);
    player.slide = clamp(Math.abs(player.lateralVelocity) * (1 - grip * .6), 0, 1);
    player.progress += player.speed * dt;
    cameraProgress = player.progress;
    roadOffset += player.speed * dt;
    hitFlash = Math.max(0, hitFlash - dt);

    riders.slice(1).forEach((rider, index) => {
      const target = [235, 258, 225][index] + Math.sin(elapsed * .8 + index * 2) * 18;
      rider.speed += (target - rider.speed) * dt * .45;
      const currentCurve = trackCurve(rider.progress);
      rider.x += (Math.sin(elapsed * .63 + index * 2.2) * .34 + currentCurve * .4 - rider.x) * dt * .22;
      rider.progress += rider.speed * dt;
    });

    const playerWorldProgress = player.progress + playerLookAhead();
    while (
      checkpointsReached < checkpoints.length
      && playerWorldProgress >= checkpoints[checkpointsReached].progress
    ) {
      checkpointsReached++;
      const nextSection = checkpointsReached < checkpoints.length
        ? `SECTION ${checkpointsReached + 1}`
        : "FINISH UNLOCKED";
      ui.checkpointStatus.textContent = `CP ${checkpointsReached}/${checkpoints.length} · ${nextSection}`;
      const marker = ui.checkpointMarkers[checkpointsReached - 1];
      if (marker) marker.classList.add("is-reached");
      announce(`CHECKPOINT ${checkpointsReached}/${checkpoints.length}`);
      playSound("checkpoint");
    }

    obstacles.forEach((obstacle) => {
      if (gameState !== "racing") return;
      const diff = obstacle.progress - playerWorldProgress;
      const obstacleRoad = roadAt(obstacle.progress);
      const playerRoad = roadAt(playerWorldProgress);
      const scale = clamp(obstacleRoad.t, .12, 1.15);
      const playerOffset = player.x * Math.min(width * .26, playerRoad.width * .45);
      const obstacleLane = obstacleLaneAt(obstacle);
      const obstacleOffset = obstacleLane * obstacleRoad.width * .43;
      const hitDepth = obstacle.kind === "snowball" ? 18 + scale * 14 : 12 + scale * 10;
      const hitWidth = obstacle.hitWidth * obstacle.radius * obstacleRoad.width + 16 * clamp(width / 1000, .72, 1.12);

      if (!obstacle.passed && Math.abs(diff) < hitDepth && Math.abs(playerOffset - obstacleOffset) < hitWidth) {
        obstacle.passed = true;
        collisions++;
        ui.collisionCount.textContent = `${collisions}/${collisionLimit}`;
        ui.collisionCount.classList.toggle("is-critical", collisions >= collisionLimit - 1);
        const pointsLost = Math.min(score, collisionPenalty);
        score -= pointsLost;
        ui.score.textContent = String(score).padStart(5, "0");
        player.speed *= obstacle.kind === "barrier" ? .4 : obstacle.kind === "ice" ? .62 : obstacle.kind === "snowball" ? .48 : .52;
        if (obstacle.kind === "ice") {
          player.traction = Math.min(player.traction, 24);
          player.lateralVelocity += player.x < obstacleLane ? -.22 : .22;
        } else if (obstacle.kind === "snowball") {
          player.lateralVelocity += player.x < obstacleLane ? -.34 : .34;
        }
        hitFlash = .32;
        const obstacleName = obstacle.kind === "barrier"
          ? "WOODEN BARRIER!"
          : obstacle.kind === "ice" ? "ICE BLOCK HIT!"
            : obstacle.kind === "snowball" ? "ROLLING SNOWBALL!" : "ROCK COLLISION!";
        announce(`${obstacleName} ${pointsLost ? `-${pointsLost} PTS` : "SCORE AT ZERO"}`);
        playSound("collision");
        if (collisions >= collisionLimit) {
          loseRace("TOO MANY COLLISIONS.", `Collision limit reached (${collisions}/${collisionLimit}).`);
        }
      }
      if (diff < -hitDepth) obstacle.passed = true;
    });
    if (gameState !== "racing") return;

    const playerRoad = roadAt(playerWorldProgress);
    const playerOffset = player.x * Math.min(width * .26, playerRoad.width * .45);
    stars.forEach((star) => {
      if (star.collected) return;
      const diff = star.progress - playerWorldProgress;
      const starRoad = roadAt(star.progress);
      const scale = clamp(starRoad.t, .12, 1.1);
      const starOffset = star.x * starRoad.width * .43;
      const catchDepth = 12 + scale * 12;
      const catchWidth = 7 * scale + 16 * clamp(width / 1000, .72, 1.12);
      if (Math.abs(diff) < catchDepth && Math.abs(playerOffset - starOffset) < catchWidth) {
        star.collected = true;
        score += star.points;
        ui.score.textContent = String(score).padStart(5, "0");
        announce(`STAR +${star.points}`);
        playSound("pickup");
      } else if (diff < -catchDepth) {
        star.collected = true;
      }
    });

    targets.forEach((target, index) => {
      if (gameState !== "racing") return;
      if (target.collected || target.missed) return;
      const diff = target.progress - playerWorldProgress;
      const targetRoad = roadAt(target.progress);
      const scale = clamp(targetRoad.t, .12, 1.1);
      const targetOffset = target.x * targetRoad.width * .43;
      const catchDepth = 16 + scale * 16;
      const catchWidth = 14 * scale + 16 * clamp(width / 1000, .72, 1.12);
      if (Math.abs(diff) < catchDepth && Math.abs(playerOffset - targetOffset) < catchWidth) {
        target.collected = true;
        targetsCollected++;
        targetsCollectedTotal++;
        setTargetIndicator(index, "collected");
        score += target.points;
        ui.score.textContent = String(score).padStart(5, "0");
        ui.targetCount.textContent = `${targetsCollected}/${targets.length}`;
        announce(`TARGET ${targetsCollected}/${targets.length} · +${target.points}`);
        playSound("target");
      } else if (diff < -catchDepth) {
        target.missed = true;
        setTargetIndicator(index, "missed");
        loseRace("OBJECTIVE FAILED.", `Target ${index + 1} in Level ${String(levelIndex + 1).padStart(2, "0")} was missed.`);
      }
    });
    if (gameState !== "racing") return;

    const position = 1 + riders.slice(1).filter((rider) => rider.progress > player.progress).length;
    ui.position.innerHTML = `${position}<small>${position === 1 ? "ST" : position === 2 ? "ND" : position === 3 ? "RD" : "TH"}</small>`;
    ui.speed.textContent = String(Math.round(player.speed * .58)).padStart(2, "0");
    ui.timer.textContent = formatTime(timeRemaining);
    ui.timer.classList.toggle("is-low", timeRemaining <= 10);
    const progressPercent = clamp((player.progress / courseLength) * 100, 0, 100);
    ui.lapProgress.style.width = `${progressPercent}%`;
    ui.lapProgress.parentElement.setAttribute("aria-valuenow", String(Math.floor(progressPercent)));
    ui.lapPercent.textContent = `${Math.floor(progressPercent)}%`;
    ui.speedProgress.style.width = `${clamp((player.speed / (maxSpeed + 90)) * 100, 0, 100)}%`;
    ui.boostProgress.style.width = `${player.boost}%`;
    ui.traction.textContent = `${Math.round(player.traction)}%`;
    ui.tractionProgress.style.width = `${player.traction}%`;
    ui.tractionProgress.classList.toggle("is-low", surface === "ICE");
    ui.surfaceLabel.textContent = surface === "ICE"
      ? steeringInput && player.speed > maxSpeed * .4 ? "ICE · EASE OFF STEER" : "ICE · LOW GRIP"
      : player.traction < 94 ? "POWDER · GRIP RETURNING" : "POWDER · HIGH GRIP";
    if (messageTimer <= 0 && elapsed > 4 && elapsed % 8 < dt) ui.message.textContent = boosting ? "TURBO CHARGED" : "FRESH TRACKS. FAST LINES.";
    if (player.progress >= courseLength && checkpointsReached === checkpoints.length) {
      finishRace(position);
    }
  }

  function announce(message) {
    ui.message.textContent = message;
    messageTimer = 1.4;
  }

  function formatTime(seconds) {
    const tenths = Math.max(0, Math.round(seconds * 10));
    const minutes = Math.floor(tenths / 600);
    const secs = ((tenths % 600) / 10).toFixed(1).padStart(4, "0");
    return `${String(minutes).padStart(2, "0")}:${secs}`;
  }

  function finishRace(position) {
    try {
      const best = Number(localStorage.getItem("powderRunBest"));
      if (!best || elapsed < best) {
        localStorage.setItem("powderRunBest", String(elapsed));
        ui.bestTime.textContent = formatTime(elapsed);
      }
    } catch (error) {
      ui.bestTime.textContent = "—";
    }
    if (levelIndex < levels.length - 1) {
      gameState = "levelComplete";
      ui.levelCompleteKicker.textContent = `LEVEL ${String(levelIndex + 1).padStart(2, "0")} COMPLETE`;
      ui.levelCompleteScore.textContent = String(score).padStart(5, "0");
      ui.levelCompleteCopy.textContent = `Course cleared in ${formatTime(elapsed)} with ${formatTime(timeRemaining)} left. Targets: ${targetsCollected}/${targets.length} this level (${targetsCollectedTotal}/${totalTargetsRequired} overall); score: ${score}. The glacier awaits.`;
      ui.levelCompletePanel.hidden = false;
      ui.message.textContent = "LEVEL COMPLETE";
      playSound("checkpoint");
      updateRaceControls();
      return;
    }

    gameState = "finished";
    const allObjectivesComplete = targetsCollectedTotal === totalTargetsRequired;
    ui.finishPanel.classList.remove("is-loss");
    ui.finishPanel.classList.toggle("is-victory", allObjectivesComplete);
    ui.finishKicker.textContent = allObjectivesComplete ? "CAMPAIGN COMPLETE" : "OBJECTIVES INCOMPLETE";
    ui.finishTitle.textContent = allObjectivesComplete
      ? "VICTORY!"
      : position === 1
        ? "OBJECTIVES INCOMPLETE."
        : `${position}${position === 2 ? "ND" : position === 3 ? "RD" : "TH"} PLACE.`;
    const progressPercent = Math.floor(clamp((riders[0].progress / courseLength) * 100, 0, 100));
    ui.finishCopy.textContent = `Campaign targets: ${targetsCollectedTotal}/${totalTargetsRequired}. Final course progress: ${progressPercent}%. Score: ${score}. Time remaining: ${formatTime(timeRemaining)}.${allObjectivesComplete ? " The mountain knows your name." : " Race again to complete every objective."}`;
    ui.finishPanel.hidden = false;
    ui.message.textContent = "FINISH LINE";
    playSound(allObjectivesComplete ? "victory" : "loss");
    updateRaceControls();
  }

  function loseRace(title, reason) {
    gameState = "finished";
    ui.finishPanel.classList.remove("is-victory");
    ui.finishPanel.classList.add("is-loss");
    ui.finishKicker.textContent = "RACE LOST";
    ui.finishTitle.textContent = title;
    ui.timer.textContent = formatTime(timeRemaining);
    const progressPercent = Math.floor(clamp((riders[0].progress / courseLength) * 100, 0, 100));
    ui.finishCopy.textContent = `${reason} Progress: ${progressPercent}%. Campaign targets: ${targetsCollectedTotal}/${totalTargetsRequired}. Score: ${score}. Time remaining: ${formatTime(timeRemaining)}. Impacts: ${collisions}/${collisionLimit}.`;
    ui.finishPanel.hidden = false;
    ui.message.textContent = "RACE LOST";
    playSound("loss");
    updateRaceControls();
  }

  function timeOutRace() {
    loseRace("TIME EXPIRED.", "The countdown reached zero.");
  }

  function draw(dt) {
    paintBackground(dt);
    checkpoints.forEach((checkpoint, index) => {
      if (index >= checkpointsReached) drawCheckpoint(checkpoint, index);
    });
    obstacles.forEach(drawObstacle);
    stars.forEach(drawStar);
    targets.forEach(drawTarget);
    drawRiders();
    if (hitFlash > 0) {
      ctx.fillStyle = `rgba(255,118,81,${hitFlash * .45})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function frame(timestamp) {
    const dt = Math.min((timestamp - lastFrame) / 1000 || 0, .045);
    lastFrame = timestamp;
    update(dt);
    draw(dt);
    requestAnimationFrame(frame);
  }

  function disableSound(error) {
    soundOn = false;
    ui.soundButton.classList.add("is-muted");
    ui.soundButton.setAttribute("aria-pressed", "false");
    ui.message.textContent = "AUDIO UNAVAILABLE";
    if (error) console.error("Powder Run audio could not be started.", error);
  }

  function playSound(effect) {
    if (!soundOn) return;
    try {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        disableSound();
        return;
      }
      audioContext = audioContext || new AudioContextConstructor();
      if (audioContext.state === "suspended") {
        audioContext.resume().catch((error) => disableSound(error));
      }

      const effects = {
        confirm: [{ from: 520, to: 760, duration: .12, delay: 0, wave: "sine", volume: .035 }],
        engine: [{ from: 95, to: 190, duration: .22, delay: 0, wave: "sawtooth", volume: .025 }],
        boost: [{ from: 110, to: 520, duration: .3, delay: 0, wave: "sawtooth", volume: .04 }],
        pickup: [
          { from: 620, to: 920, duration: .1, delay: 0, wave: "sine", volume: .04 },
          { from: 880, to: 1240, duration: .14, delay: .07, wave: "sine", volume: .035 },
        ],
        target: [
          { from: 520, to: 780, duration: .14, delay: 0, wave: "triangle", volume: .045 },
          { from: 780, to: 1180, duration: .2, delay: .1, wave: "sine", volume: .04 },
        ],
        checkpoint: [
          { from: 440, to: 660, duration: .12, delay: 0, wave: "sine", volume: .035 },
          { from: 660, to: 880, duration: .16, delay: .09, wave: "sine", volume: .04 },
        ],
        collision: [{ from: 150, to: 58, duration: .24, delay: 0, wave: "triangle", volume: .07 }],
        pause: [{ from: 480, to: 320, duration: .12, delay: 0, wave: "sine", volume: .03 }],
        victory: [
          { from: 523, to: 784, duration: .2, delay: 0, wave: "sine", volume: .04 },
          { from: 659, to: 988, duration: .2, delay: .12, wave: "sine", volume: .04 },
          { from: 784, to: 1175, duration: .32, delay: .24, wave: "sine", volume: .045 },
        ],
        loss: [
          { from: 330, to: 165, duration: .22, delay: 0, wave: "triangle", volume: .045 },
          { from: 196, to: 82, duration: .34, delay: .18, wave: "sine", volume: .04 },
        ],
      };
      const notes = effects[effect];
      if (!notes) return;

      const now = audioContext.currentTime;
      notes.forEach((note) => {
        const startAt = now + note.delay;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = note.wave;
        oscillator.frequency.setValueAtTime(note.from, startAt);
        oscillator.frequency.exponentialRampToValueAtTime(note.to, startAt + note.duration);
        gain.gain.setValueAtTime(.0001, startAt);
        gain.gain.linearRampToValueAtTime(note.volume, startAt + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, startAt + note.duration);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + note.duration + .02);
      });
    } catch (error) {
      disableSound(error);
    }
  }

  function start() {
    playSound("confirm");
    levelIndex = 0;
    configureLevel();
    reset();
  }

  function continueToNextLevel() {
    if (gameState !== "levelComplete" || levelIndex >= levels.length - 1) return;
    playSound("confirm");
    levelIndex++;
    configureLevel();
    reset(true);
  }

  function pauseRace() {
    if (gameState !== "racing") return;
    keys.clear();
    gameState = "paused";
    playSound("pause");
    updateRaceControls();
  }

  function resumeRace() {
    if (gameState !== "paused") return;
    gameState = "racing";
    playSound("confirm");
    updateRaceControls();
  }

  configureLevel();
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) event.preventDefault();
    if (key === "Escape" || key === "p") {
      if (gameState === "racing") pauseRace();
      else if (gameState === "paused") resumeRace();
      return;
    }
    if (key === "Enter" || key === " ") {
      if (gameState === "levelComplete") continueToNextLevel();
      else if (gameState === "paused") resumeRace();
      else if (gameState !== "racing") start();
      else {
        if (!keys.has(key)) playSound("boost");
        keys.add(key);
      }
      return;
    }
    if (gameState === "racing") {
      const isFirstPress = !keys.has(key);
      keys.add(key);
      if (isFirstPress && (key === "ArrowUp" || key === "w")) playSound("engine");
    }
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener("blur", () => keys.clear());
  document.getElementById("startButton").addEventListener("click", start);
  document.getElementById("restartButton").addEventListener("click", start);
  document.getElementById("continueButton").addEventListener("click", continueToNextLevel);
  ui.pauseButton.addEventListener("click", pauseRace);
  ui.resumeButton.addEventListener("click", resumeRace);
  ui.restartRaceButton.addEventListener("click", start);
  document.getElementById("soundButton").addEventListener("click", (event) => {
    soundOn = !soundOn;
    event.currentTarget.classList.toggle("is-muted", !soundOn);
    event.currentTarget.setAttribute("aria-pressed", String(soundOn));
    event.currentTarget.setAttribute("aria-label", soundOn ? "Turn sound off" : "Turn sound on");
    event.currentTarget.title = soundOn ? "Turn sound off" : "Turn sound on";
    if (soundOn) playSound("confirm");
  });

  document.querySelectorAll("[data-control]").forEach((button) => {
    const control = button.dataset.control;
    const controlKeys = {
      left: "ArrowLeft",
      right: "ArrowRight",
      accelerate: "ArrowUp",
      brake: "ArrowDown",
      boost: " ",
    };
    const key = controlKeys[control];
    const press = (event) => {
      event.preventDefault();
      if (control === "boost" && gameState === "paused") {
        resumeRace();
        return;
      }
      if (control === "boost" && gameState === "levelComplete") continueToNextLevel();
      else if (gameState !== "racing" && control === "boost") start();
      if (gameState !== "racing") return;
      const isFirstPress = !keys.has(key);
      keys.add(key);
      if (isFirstPress && control === "boost") playSound("boost");
      else if (isFirstPress && control === "accelerate") playSound("engine");
      button.classList.add("is-pressed");
    };
    const release = (event) => {
      event.preventDefault();
      keys.delete(key);
      button.classList.remove("is-pressed");
    };
    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("pointerleave", release);
  });

  try {
    const best = Number(localStorage.getItem("powderRunBest"));
    if (best > 0) ui.bestTime.textContent = formatTime(best);
  } catch (error) {
    ui.bestTime.textContent = "—";
  }
  resize();
  requestAnimationFrame(frame);
})();
