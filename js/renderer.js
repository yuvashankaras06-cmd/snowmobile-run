import { getSurfacePatchGeometry, getTrackBounds } from "./track.js";
// Handles drawing and displaying game elements on the canvas.
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    if (!this.context) throw new Error("This browser could not create a 2D canvas context.");
    this.width = 0;
    this.height = 0;
    this.pixelRatio = 1;
    this.snow = Array.from({ length: 148 }, (_, index) => ({
      x: (index * 127.7) % 1000,
      y: (index * 83.3) % 800,
      radius: 0.7 + (index % 4) * 0.35,
      phase: index * 0.73,
      depth: 0.25 + (index % 7) * 0.11,
    }));
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
  }

  resize() {
    const bounds = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, bounds.width);
    this.height = Math.max(1, bounds.height);
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.pixelRatio);
    this.canvas.height = Math.round(this.height * this.pixelRatio);
    this.context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
  }
// Draws the main game scene on the canvas.
  draw({ player, obstacles, coins = [], surfacePatches = [], snowSpray = [], finishY = null, elapsed, running, menu = false, level = 1, accelerating = false }) {
    const context = this.context;
    const { width, height } = this;
    context.clearRect(0, 0, width, height);
    this.drawLandscape(context, width, height, elapsed, running, level);
    this.drawTrail(context, width, height, elapsed, running, level);
    this.drawSurfacePatches(context, surfacePatches, width, height, elapsed);
    if (Number.isFinite(finishY)) this.drawFinishLine(context, finishY, width, height);
    this.drawSnow(context, width, height, elapsed, running, accelerating);
    coins.forEach((coin) => this.drawCoin(context, coin, elapsed));
    this.drawSnowSpray(context, snowSpray);
    obstacles.forEach((obstacle) => this.drawObstacle(context, obstacle));
    this.drawPlayer(context, player, elapsed, running, menu, accelerating);
  }

  drawLandscape(context, width, height, elapsed, running, level) {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#071722");
    sky.addColorStop(0.48, "#153444");
    sky.addColorStop(1, "#385364");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    this.drawAurora(context, width, height, elapsed);
    this.drawMoon(context, width, height, elapsed);
    this.drawMountains(context, width, height, elapsed, running);
    if (level === 2) this.drawFrozenLake(context, width, height, elapsed);
    this.drawPineForest(context, width, height, elapsed, running);
    this.drawAtmosphere(context, width, height, elapsed);
  }

  drawFrozenLake(context, width, height, elapsed) {
    const lake = context.createLinearGradient(0, height * 0.46, 0, height);
    lake.addColorStop(0, "rgba(132, 183, 197, 0.43)");
    lake.addColorStop(0.52, "rgba(143, 197, 207, 0.53)");
    lake.addColorStop(1, "rgba(198, 222, 222, 0.69)");
    context.fillStyle = lake;
    context.fillRect(0, height * 0.46, width, height * 0.54);

    context.fillStyle = "rgba(230, 244, 241, 0.28)";
    context.beginPath();
    context.moveTo(0, height * 0.52);
    context.quadraticCurveTo(width * 0.22, height * 0.48, width * 0.5, height * 0.525);
    context.quadraticCurveTo(width * 0.79, height * 0.56, width, height * 0.505);
    context.lineTo(width, height * 0.55);
    context.lineTo(0, height * 0.56);
    context.closePath();
    context.fill();

    context.save();
    context.lineWidth = Math.max(1, width * 0.002);
    for (const side of [-1, 1]) {
      for (let index = 0; index < 4; index += 1) {
        const startX = width * (side < 0 ? 0.035 + index * 0.043 : 0.965 - index * 0.043);
        const startY = height * (0.57 + (index % 2) * 0.075);
        context.strokeStyle = `rgba(227, 249, 246, ${0.19 + index * 0.035})`;
        context.beginPath();
        context.moveTo(startX, startY);
        for (let segment = 1; segment <= 4; segment += 1) {
          const x = startX + Math.sin(index * 2.3 + segment * 1.65) * width * 0.026;
          const y = startY + segment * height * 0.061;
          context.lineTo(x, y);
          context.lineTo(x + Math.sin(segment * 3.1 + index) * width * 0.018, y + height * 0.025);
        }
        context.stroke();
      }
    }

    const sheen = Math.sin(elapsed * 0.38) * width * 0.045;
    const glint = context.createLinearGradient(width * 0.1 + sheen, 0, width * 0.5 + sheen, 0);
    glint.addColorStop(0, "rgba(235, 250, 246, 0)");
    glint.addColorStop(0.5, "rgba(234, 250, 246, 0.1)");
    glint.addColorStop(1, "rgba(235, 250, 246, 0)");
    context.fillStyle = glint;
    context.fillRect(0, height * 0.52, width, height * 0.48);
    context.restore();
  }

  drawMoon(context, width, height, elapsed) {
    const x = width * 0.79;
    const y = height * 0.17;
    const radius = Math.max(19, Math.min(width, height) * 0.033);
    const glow = context.createRadialGradient(x, y, radius * 0.5, x, y, radius * 4.5);
    glow.addColorStop(0, "rgba(204, 235, 231, 0.2)");
    glow.addColorStop(1, "rgba(145, 203, 210, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius * 4.5, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#e5eee5";
    context.globalAlpha = 0.92 + Math.sin(elapsed * 0.4) * 0.025;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = "rgba(116, 153, 157, 0.2)";
    context.beginPath();
    context.arc(x - radius * 0.28, y - radius * 0.22, radius * 0.16, 0, Math.PI * 2);
    context.arc(x + radius * 0.36, y + radius * 0.24, radius * 0.11, 0, Math.PI * 2);
    context.arc(x - radius * 0.08, y + radius * 0.49, radius * 0.08, 0, Math.PI * 2);
    context.fill();
  }
// Draws the aurora lights in the snowy game background.
  drawAurora(context, width, height, elapsed) {
    context.save();
    context.globalCompositeOperation = "screen";
    const drift = Math.sin(elapsed * 0.12) * width * 0.025;
    const ribbon = context.createLinearGradient(0, height * 0.06, 0, height * 0.46);
    ribbon.addColorStop(0, "rgba(47, 203, 147, 0)");
    ribbon.addColorStop(0.42, "rgba(73, 220, 166, 0.28)");
    ribbon.addColorStop(0.72, "rgba(77, 188, 195, 0.16)");
    ribbon.addColorStop(1, "rgba(81, 162, 202, 0)");
    context.fillStyle = ribbon;
    context.beginPath();
    context.moveTo(width * 0.05 + drift, height * 0.38);
    context.bezierCurveTo(width * 0.27 + drift, height * 0.07, width * 0.43 + drift, height * 0.29, width * 0.61 + drift, height * 0.1);
    context.bezierCurveTo(width * 0.78 + drift, height * -0.02, width * 0.89 + drift, height * 0.2, width * 1.08 + drift, height * 0.04);
    context.lineTo(width * 1.08 + drift, height * 0.34);
    context.bezierCurveTo(width * 0.87 + drift, height * 0.48, width * 0.76 + drift, height * 0.16, width * 0.58 + drift, height * 0.38);
    context.bezierCurveTo(width * 0.4 + drift, height * 0.57, width * 0.24 + drift, height * 0.24, width * 0.05 + drift, height * 0.47);
    context.closePath();
    context.fill();

    context.globalAlpha = 0.55;
    context.strokeStyle = "rgba(182, 255, 219, 0.32)";
    context.lineWidth = Math.max(2, width * 0.002);
    context.beginPath();
    context.moveTo(width * 0.12, height * 0.3);
    context.bezierCurveTo(width * 0.32, height * 0.02, width * 0.48, height * 0.32, width * 0.69, height * 0.13);
    context.bezierCurveTo(width * 0.84, height * 0.01, width * 0.92, height * 0.17, width, height * 0.06);
    context.stroke();

    const secondRibbon = context.createLinearGradient(0, height * 0.12, 0, height * 0.5);
    secondRibbon.addColorStop(0, "rgba(85, 117, 207, 0)");
    secondRibbon.addColorStop(0.52, "rgba(111, 130, 205, 0.13)");
    secondRibbon.addColorStop(1, "rgba(104, 189, 199, 0)");
    context.globalAlpha = 0.7;
    context.fillStyle = secondRibbon;
    context.beginPath();
    context.moveTo(width * -0.08, height * 0.19);
    context.bezierCurveTo(width * 0.18, height * 0.39, width * 0.31, height * 0.08, width * 0.53, height * 0.27);
    context.bezierCurveTo(width * 0.72, height * 0.44, width * 0.89, height * 0.08, width * 1.08, height * 0.22);
    context.lineTo(width * 1.08, height * 0.43);
    context.bezierCurveTo(width * 0.85, height * 0.28, width * 0.73, height * 0.53, width * 0.51, height * 0.36);
    context.bezierCurveTo(width * 0.3, height * 0.19, width * 0.18, height * 0.49, width * -0.08, height * 0.36);
    context.closePath();
    context.fill();

    context.globalAlpha = 0.18;
    context.strokeStyle = "rgba(176, 255, 220, 0.8)";
    context.lineWidth = Math.max(2, width * 0.003);
    context.lineCap = "round";
    for (let curtain = 0; curtain < 7; curtain += 1) {
      const x = width * (0.13 + curtain * 0.125) + Math.sin(elapsed * 0.18 + curtain) * width * 0.012;
      context.beginPath();
      context.moveTo(x, height * (0.11 + (curtain % 3) * 0.025));
      context.bezierCurveTo(
        x - width * 0.035,
        height * 0.19,
        x + width * 0.025,
        height * 0.29,
        x - width * 0.012,
        height * 0.43,
      );
      context.stroke();
    }
    context.restore();

    for (const flake of this.snow) {
      const x = (flake.x / 1000) * width + Math.sin(flake.phase + elapsed * 0.2) * 3;
      const y = (flake.y / 800) * height * 0.56;
      context.globalAlpha = 0.24 + (flake.phase % 4) * 0.08;
      context.fillStyle = "#e7f6f7";
      context.beginPath();
      context.arc(x, y, flake.radius * 0.8, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  drawMountains(context, width, height, elapsed, running) {
    const drift = Math.sin(elapsed * (running ? 0.075 : 0.035)) * width * (running ? 0.016 : 0.006);
    context.save();
    context.translate(drift, 0);
    context.fillStyle = "#142f40";
    context.beginPath();
    context.moveTo(0, height * 0.53);
    context.lineTo(width * 0.12, height * 0.31);
    context.lineTo(width * 0.2, height * 0.4);
    context.lineTo(width * 0.34, height * 0.2);
    context.lineTo(width * 0.46, height * 0.43);
    context.lineTo(width * 0.59, height * 0.27);
    context.lineTo(width * 0.73, height * 0.44);
    context.lineTo(width * 0.87, height * 0.24);
    context.lineTo(width, height * 0.43);
    context.lineTo(width, height * 0.72);
    context.lineTo(0, height * 0.72);
    context.closePath();
    context.fill();

    context.fillStyle = "#d7e8e7";
    context.beginPath();
    context.moveTo(width * 0.12, height * 0.31);
    context.lineTo(width * 0.165, height * 0.375);
    context.lineTo(width * 0.135, height * 0.36);
    context.lineTo(width * 0.11, height * 0.385);
    context.closePath();
    context.moveTo(width * 0.34, height * 0.2);
    context.lineTo(width * 0.395, height * 0.31);
    context.lineTo(width * 0.36, height * 0.285);
    context.lineTo(width * 0.325, height * 0.33);
    context.closePath();
    context.moveTo(width * 0.59, height * 0.27);
    context.lineTo(width * 0.64, height * 0.34);
    context.lineTo(width * 0.605, height * 0.33);
    context.closePath();
    context.moveTo(width * 0.87, height * 0.24);
    context.lineTo(width * 0.925, height * 0.33);
    context.lineTo(width * 0.89, height * 0.31);
    context.lineTo(width * 0.855, height * 0.36);
    context.closePath();
    context.fill();
    context.restore();

    context.fillStyle = "#8ea9ae";
    context.beginPath();
    context.moveTo(0, height * 0.59);
    context.quadraticCurveTo(width * 0.16, height * 0.49, width * 0.32, height * 0.59);
    context.quadraticCurveTo(width * 0.56, height * 0.47, width * 0.76, height * 0.6);
    context.quadraticCurveTo(width * 0.91, height * 0.51, width, height * 0.58);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();
    const foreground = context.createLinearGradient(0, height * 0.58, 0, height);
    foreground.addColorStop(0, "#afc4c5");
    foreground.addColorStop(1, "#dce9e7");
    context.fillStyle = foreground;
    context.fillRect(0, height * 0.66, width, height * 0.34);
    this.drawFrozenWaterfalls(context, width, height, elapsed, running);
  }

  drawFrozenWaterfalls(context, width, height, elapsed, running) {
    const flow = elapsed * (running ? 42 : 10);
    for (const side of [-1, 1]) {
      const x = width * (side < 0 ? 0.205 : 0.795);
      const top = height * (side < 0 ? 0.37 : 0.38);
      const bottom = height * 0.61;
      const fallWidth = Math.max(9, width * 0.027);
      const ice = context.createLinearGradient(x - fallWidth, 0, x + fallWidth, 0);
      ice.addColorStop(0, "rgba(112, 166, 183, 0)");
      ice.addColorStop(0.35, "rgba(157, 208, 216, 0.62)");
      ice.addColorStop(0.62, "rgba(217, 240, 236, 0.84)");
      ice.addColorStop(1, "rgba(117, 169, 185, 0.08)");

      context.fillStyle = "rgba(24, 48, 62, 0.48)";
      context.beginPath();
      context.moveTo(x - fallWidth * 1.25, top);
      context.lineTo(x + fallWidth * 1.1, top + height * 0.015);
      context.lineTo(x + fallWidth * 0.82, bottom);
      context.lineTo(x - fallWidth * 0.9, bottom + height * 0.005);
      context.closePath();
      context.fill();

      context.fillStyle = ice;
      context.beginPath();
      context.moveTo(x - fallWidth * 0.8, top);
      context.lineTo(x + fallWidth * 0.65, top + height * 0.018);
      context.lineTo(x + fallWidth * 0.5, bottom);
      context.lineTo(x - fallWidth * 0.56, bottom + height * 0.004);
      context.closePath();
      context.fill();

      context.save();
      context.beginPath();
      context.rect(x - fallWidth, top, fallWidth * 2, bottom - top);
      context.clip();
      context.globalAlpha = 0.48;
      context.strokeStyle = "#e2f5ef";
      context.lineWidth = Math.max(1, width * 0.0016);
      for (let stream = 0; stream < 4; stream += 1) {
        const streamX = x - fallWidth * 0.5 + stream * fallWidth * 0.32;
        const offset = (flow + stream * 17) % 46;
        context.beginPath();
        context.moveTo(streamX, top + offset - 30);
        context.bezierCurveTo(streamX - 2, top + offset - 10, streamX + 3, top + offset + 10, streamX + 1, top + offset + 30);
        context.stroke();
      }
      context.restore();

      context.fillStyle = "#e1efea";
      for (let icicle = 0; icicle < 5; icicle += 1) {
        const icicleX = x - fallWidth * 0.56 + icicle * fallWidth * 0.27;
        const icicleHeight = height * (0.012 + (icicle % 3) * 0.006);
        context.beginPath();
        context.moveTo(icicleX, bottom - height * 0.003);
        context.lineTo(icicleX + fallWidth * 0.12, bottom + icicleHeight);
        context.lineTo(icicleX + fallWidth * 0.23, bottom - height * 0.003);
        context.closePath();
        context.fill();
      }
    }
  }

  drawPineForest(context, width, height, elapsed, running) {
    const halfTrail = Math.min(width * 0.6, 680) * 0.56;
    const layers = [
      { scale: 0.35, speed: 34, extra: 0.022, alpha: 0.76 },
      { scale: 0.58, speed: 79, extra: 0.046, alpha: 0.88 },
      { scale: 0.88, speed: running ? 178 : 14, extra: 0.075, alpha: 1 },
    ];

    layers.forEach((layer, layerIndex) => {
      for (let index = 0; index < 7; index += 1) {
        const fall = (elapsed * layer.speed + index * height * 0.145 + layerIndex * height * 0.1) % (height * 0.9);
        const y = height * 0.43 + fall;
        if (y > height + 65) continue;
        const depth = Math.max(0, Math.min(1, (y - height * 0.43) / (height * 0.9)));
        const scale = layer.scale * (0.68 + depth * 0.48);
        const edge = halfTrail * (0.36 + depth * 0.64);
        const sideOffset = width * (layer.extra + (index % 3) * 0.014);
        const sway = Math.sin(elapsed * 0.8 + index * 1.9 + layerIndex) * width * 0.003;

        for (const side of [-1, 1]) {
          const x = width * 0.5 + side * (edge + sideOffset) + sway;
          this.drawPine(context, x, y, scale, elapsed, index + layerIndex * 3, layer.alpha);
        }
      }
    });
  }

  drawPine(context, x, baseY, scale, elapsed, phase, alpha) {
    const height = 68 * scale;
    const width = 42 * scale;
    const sway = Math.sin(elapsed * 0.75 + phase) * 0.012;
    context.save();
    context.translate(x, baseY);
    context.rotate(sway);
    context.globalAlpha = alpha;

    context.fillStyle = "rgba(8, 24, 32, 0.2)";
    context.beginPath();
    context.ellipse(3 * scale, 2 * scale, width * 0.58, 4 * scale, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#152f39";
    context.fillRect(-2.2 * scale, -height * 0.22, 4.4 * scale, height * 0.23);

    const tiers = [
      { y: -height, half: width * 0.29, down: height * 0.4 },
      { y: -height * 0.77, half: width * 0.4, down: height * 0.43 },
      { y: -height * 0.51, half: width * 0.5, down: height * 0.47 },
      { y: -height * 0.25, half: width * 0.61, down: height * 0.43 },
    ];
    tiers.forEach((tier, index) => {
      context.fillStyle = index % 2 === 0 ? "#183e43" : "#1d4b4d";
      context.beginPath();
      context.moveTo(0, tier.y);
      context.lineTo(tier.half, tier.y + tier.down);
      context.lineTo(-tier.half, tier.y + tier.down);
      context.closePath();
      context.fill();

      context.fillStyle = "rgba(224, 240, 232, 0.83)";
      context.beginPath();
      context.moveTo(0, tier.y);
      context.lineTo(tier.half * 0.56, tier.y + tier.down * 0.52);
      context.lineTo(tier.half * 0.17, tier.y + tier.down * 0.43);
      context.lineTo(-tier.half * 0.08, tier.y + tier.down * 0.61);
      context.closePath();
      context.fill();
    });
    context.restore();
  }

  drawAtmosphere(context, width, height, elapsed) {
    const drift = Math.sin(elapsed * 0.18) * width * 0.04;
    const mist = context.createLinearGradient(0, height * 0.47, 0, height * 0.78);
    mist.addColorStop(0, "rgba(201, 228, 223, 0)");
    mist.addColorStop(0.58, "rgba(190, 219, 217, 0.13)");
    mist.addColorStop(1, "rgba(185, 215, 213, 0)");
    context.fillStyle = mist;
    context.fillRect(drift - width * 0.2, height * 0.47, width * 1.4, height * 0.31);

    const coldGlow = context.createRadialGradient(width * 0.5, height * 0.72, 0, width * 0.5, height * 0.72, width * 0.48);
    coldGlow.addColorStop(0, "rgba(229, 244, 235, 0.13)");
    coldGlow.addColorStop(1, "rgba(229, 244, 235, 0)");
    context.fillStyle = coldGlow;
    context.fillRect(0, height * 0.48, width, height * 0.52);
  }

  drawTrail(context, width, height, elapsed, running, level = 1) {
    const top = height * 0.55;
    const bottom = height * 1.1;
    const topBounds = getTrackBounds(top, width, height);
    const bottomBounds = getTrackBounds(bottom, width, height);
    const trail = context.createLinearGradient(topBounds.left, 0, bottomBounds.right, 0);
    trail.addColorStop(0, "rgba(155, 190, 199, 0.6)");
    trail.addColorStop(0.18, level === 2 ? "rgba(195, 228, 234, 0.72)" : "rgba(215, 228, 226, 0.68)");
    trail.addColorStop(0.5, level === 2 ? "rgba(224, 242, 240, 0.76)" : "rgba(234, 241, 235, 0.72)");
    trail.addColorStop(0.82, level === 2 ? "rgba(195, 228, 234, 0.72)" : "rgba(215, 228, 226, 0.68)");
    trail.addColorStop(1, "rgba(155, 190, 199, 0.6)");
    context.fillStyle = trail;
    context.beginPath();
    context.moveTo(topBounds.left, top);
    context.lineTo(topBounds.right, top);
    context.lineTo(bottomBounds.right, bottom);
    context.lineTo(bottomBounds.left, bottom);
    context.closePath();
    context.fill();

    context.strokeStyle = level === 2 ? "rgba(221, 250, 248, 0.56)" : "rgba(241, 249, 246, 0.46)";
    context.lineWidth = 2;
    context.setLineDash([12, 17]);
    context.lineDashOffset = running ? elapsed * 155 : 0;
    context.beginPath();
    context.moveTo(width * 0.5, top);
    context.lineTo(width * 0.5, bottom);
    context.stroke();
    context.setLineDash([]);

    context.strokeStyle = level === 2 ? "rgba(226, 249, 247, 0.62)" : "rgba(240, 249, 247, 0.5)";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(topBounds.left, top);
    context.lineTo(bottomBounds.left, bottom);
    context.moveTo(topBounds.right, top);
    context.lineTo(bottomBounds.right, bottom);
    context.stroke();

    context.save();
    context.strokeStyle = level === 2 ? "rgba(101, 164, 184, 0.21)" : "rgba(104, 139, 149, 0.2)";
    context.lineWidth = Math.max(1, width * 0.0014);
    context.setLineDash([9, 20]);
    context.lineDashOffset = running ? elapsed * 108 : 0;
    for (const lane of [-0.34, 0.34]) {
      context.beginPath();
      context.moveTo(width * 0.5 + lane * topBounds.halfWidth, top);
      context.lineTo(width * 0.5 + lane * bottomBounds.halfWidth, bottom);
      context.stroke();
    }
    context.restore();

    const markerTravel = (elapsed * (running ? 0.22 : 0.035)) % 1;
    for (let index = 0; index < 8; index += 1) {
      const progress = (index / 8 + markerTravel) % 1;
      const y = top + (bottom - top) * progress;
      const bounds = getTrackBounds(y, width, height);
      const markerSize = 2 + progress * 5;
      context.globalAlpha = 0.28 + progress * 0.58;
      context.fillStyle = index % 2 === 0 ? "#eef8f3" : "#c85a50";
      for (const side of [-1, 1]) {
        const x = side < 0 ? bounds.left - markerSize * 0.7 : bounds.right - markerSize * 0.3;
        context.fillRect(x, y - markerSize * 0.65, markerSize, markerSize * 1.3);
      }
    }
    context.globalAlpha = 1;
  }

  drawSurfacePatches(context, patches, width, height, elapsed) {
    if (!patches.length) return;
    const topBounds = getTrackBounds(height * 0.55, width, height);
    const bottomBounds = getTrackBounds(height * 1.1, width, height);
    context.save();
    context.beginPath();
    context.moveTo(topBounds.left, height * 0.55);
    context.lineTo(topBounds.right, height * 0.55);
    context.lineTo(bottomBounds.right, height * 1.1);
    context.lineTo(bottomBounds.left, height * 1.1);
    context.closePath();
    context.clip();

    for (const patch of patches) {
      if (patch.y < height * 0.5 || patch.y > height * 1.08) continue;
      const { x, y, width: patchWidth, height: patchHeight } = getSurfacePatchGeometry(patch, width, height);
      const ice = patch.type === "ice";
      const shimmer = Math.sin(elapsed * 2.4 + patch.y * 0.025) * 0.08;
      const gradient = context.createLinearGradient(0, y - patchHeight * 0.5, 0, y + patchHeight * 0.5);
      if (ice) {
        gradient.addColorStop(0, "rgba(138, 220, 235, 0.34)");
        gradient.addColorStop(0.5, `rgba(191, 244, 246, ${0.72 + shimmer})`);
        gradient.addColorStop(1, "rgba(109, 188, 213, 0.42)");
      } else {
        gradient.addColorStop(0, "rgba(234, 243, 238, 0.68)");
        gradient.addColorStop(0.5, "rgba(248, 251, 244, 0.78)");
        gradient.addColorStop(1, "rgba(194, 215, 216, 0.5)");
      }

      context.fillStyle = gradient;
      context.beginPath();
      context.roundRect(x - patchWidth * 0.5, y - patchHeight * 0.5, patchWidth, patchHeight, patchHeight * 0.3);
      context.fill();

      if (ice) {
        context.strokeStyle = "rgba(239, 255, 250, 0.78)";
        context.lineWidth = Math.max(1, width * 0.0015);
        context.beginPath();
        context.moveTo(x - patchWidth * 0.31, y - patchHeight * 0.14);
        context.lineTo(x - patchWidth * 0.12, y + patchHeight * 0.08);
        context.lineTo(x - patchWidth * 0.2, y + patchHeight * 0.32);
        context.moveTo(x + patchWidth * 0.13, y - patchHeight * 0.42);
        context.lineTo(x + patchWidth * 0.04, y - patchHeight * 0.08);
        context.lineTo(x + patchWidth * 0.3, y + patchHeight * 0.14);
        context.stroke();
      } else {
        context.fillStyle = "rgba(151, 181, 184, 0.3)";
        for (let fleck = 0; fleck < 9; fleck += 1) {
          const fleckX = x - patchWidth * 0.42 + ((fleck * 37) % 83) / 100 * patchWidth;
          const fleckY = y - patchHeight * 0.35 + ((fleck * 19) % 67) / 100 * patchHeight;
          context.beginPath();
          context.arc(fleckX, fleckY, Math.max(0.8, patchHeight * 0.025), 0, Math.PI * 2);
          context.fill();
        }
      }
    }
    context.restore();
  }

  drawSnow(context, width, height, elapsed, running, accelerating) {
    context.save();
    for (const flake of this.snow) {
      const travel = running ? (68 + (accelerating ? 52 : 0)) * flake.depth : 18 * flake.depth;
      const drift = Math.sin(flake.phase + elapsed * 0.42) * (7 + flake.radius * 1.5);
      const rawX = (flake.x / 1000) * width + drift + (running ? elapsed * 17 * flake.depth : 0);
      const x = ((rawX % width) + width) % width;
      const y = ((flake.y / 800) * height + elapsed * travel) % height;
      const size = flake.radius * (0.72 + flake.depth * 0.65);
      context.globalAlpha = 0.27 + flake.depth * 0.47;
      context.fillStyle = "#f4ffff";

      if (running) {
        context.strokeStyle = `rgba(235, 250, 250, ${0.12 + flake.depth * (accelerating ? 0.42 : 0.24)})`;
        context.lineWidth = Math.max(0.6, size * 0.48);
        context.beginPath();
        context.moveTo(x, y - size);
        context.lineTo(x - 1.5 * flake.depth, y + size * (2 + (accelerating ? 2 : 0)));
        context.stroke();
      }

      context.beginPath();
      context.arc(x, y, size, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  drawSnowSpray(context, particles) {
    context.save();
    for (const particle of particles) {
      const fade = Math.max(0, Math.min(1, particle.life / particle.maxLife));
      const intensity = particle.intensity || 0.7;
      const radius = particle.radius * (0.65 + (1 - fade) * 1.15);
      if (particle.spark) {
        context.globalAlpha = fade * intensity;
        context.strokeStyle = particle.color;
        context.lineWidth = Math.max(0.8, radius * 0.8);
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(particle.x - particle.vx * 0.035, particle.y - particle.vy * 0.035);
        context.lineTo(particle.x, particle.y);
        context.stroke();
        context.fillStyle = "#fff8e4";
        context.beginPath();
        context.arc(particle.x, particle.y, radius * 0.55, 0, Math.PI * 2);
        context.fill();
        continue;
      }

      context.globalAlpha = fade * intensity * 0.33;
      context.fillStyle = "#557988";
      context.beginPath();
      context.arc(particle.x, particle.y, radius * 2.1, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = fade * intensity * 0.9;
      context.fillStyle = particle.color || "#f3fbf7";
      context.beginPath();
      context.ellipse(
        particle.x,
        particle.y,
        radius * 1.7,
        radius * 0.8,
        Math.atan2(particle.vy, particle.vx) - Math.PI / 2,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.globalAlpha = fade * intensity * 0.28;
      context.fillStyle = "#bde3e5";
      context.beginPath();
      context.arc(particle.x - particle.vx * 0.015, particle.y - particle.vy * 0.015, radius * 2.2, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  drawFinishLine(context, y, width, height) {
    if (y < height * 0.5 || y > height * 0.98) return;
    const bounds = getTrackBounds(y, width, height);
    const depth = Math.max(0, Math.min(1, bounds.depth));
    const markerHeight = 5 + depth * 8;
    const cellWidth = (bounds.right - bounds.left) / 16;

    for (let index = 0; index < 16; index += 1) {
      context.fillStyle = index % 2 === 0 ? "#f5f8f2" : "#b4453f";
      context.fillRect(bounds.left + cellWidth * index, y - markerHeight * 0.5, cellWidth + 0.5, markerHeight);
    }

    const poleHeight = 26 + depth * 34;
    for (const x of [bounds.left + 2, bounds.right - 2]) {
      context.strokeStyle = "#e5eeea";
      context.lineWidth = Math.max(1, depth * 2.2);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x, y - poleHeight);
      context.stroke();
      context.fillStyle = "#c54741";
      context.beginPath();
      context.moveTo(x, y - poleHeight);
      context.lineTo(x + (x < width * 0.5 ? 13 : -13) * (0.45 + depth * 0.55), y - poleHeight + 4 + depth * 5);
      context.lineTo(x, y - poleHeight + 9 + depth * 8);
      context.closePath();
      context.fill();
    }

    if (depth > 0.2) {
      context.fillStyle = "rgba(12, 31, 39, 0.82)";
      context.font = `600 ${Math.max(7, 7 + depth * 4)}px Consolas, monospace`;
      context.textAlign = "center";
      context.fillText("FINISH", width * 0.5, y - poleHeight - 4);
    }
  }
// Draws obstacles on the racing track.
  drawObstacle(context, obstacle) {
    if (obstacle.y < this.height * 0.5 || obstacle.y > this.height + 40) return;
    const scale = obstacle.scale || 1;
    context.save();
    context.translate(obstacle.x, obstacle.y);
    context.scale(scale, scale);
    context.fillStyle = "rgba(26, 43, 48, 0.2)";
    context.beginPath();
    const shadowWidth = obstacle.type === "fence" || obstacle.type === "barrier" ? 33 : obstacle.type === "log" ? 30 : 25;
    context.ellipse(3, 14, shadowWidth, 8, 0, 0, Math.PI * 2);
    context.fill();

    if (obstacle.type === "tree") {
      context.fillStyle = "#367d78";
      context.beginPath();
      context.moveTo(0, -31);
      context.lineTo(23, 12);
      context.lineTo(-23, 12);
      context.closePath();
      context.fill();
      context.fillStyle = "#6ba99d";
      context.beginPath();
      context.moveTo(0, -31);
      context.lineTo(0, 12);
      context.lineTo(-23, 12);
      context.closePath();
      context.fill();
      context.fillStyle = "#f4fbfc";
      context.beginPath();
      context.moveTo(0, -31);
      context.lineTo(9, -14);
      context.lineTo(-2, -18);
      context.lineTo(-10, -5);
      context.lineTo(-18, -5);
      context.closePath();
      context.fill();
    } else if (obstacle.type === "rock") {
      context.fillStyle = "#829daa";
      context.beginPath();
      context.moveTo(-25, 7);
      context.lineTo(-17, -10);
      context.lineTo(-3, -17);
      context.lineTo(15, -12);
      context.lineTo(25, 4);
      context.lineTo(19, 13);
      context.lineTo(-18, 14);
      context.closePath();
      context.fill();
      context.fillStyle = "rgba(255, 255, 255, 0.6)";
      context.beginPath();
      context.moveTo(-16, -8);
      context.lineTo(-3, -16);
      context.lineTo(4, -10);
      context.lineTo(-5, -7);
      context.closePath();
      context.fill();
    } else if (obstacle.type === "log") {
      context.fillStyle = "#664632";
      context.beginPath();
      context.roundRect(-28, -8, 56, 18, 7);
      context.fill();
      context.fillStyle = "#96704f";
      context.fillRect(-19, -4, 38, 4);
      context.fillStyle = "#d9e8e4";
      context.beginPath();
      context.moveTo(-27, -7);
      context.lineTo(-16, -13);
      context.lineTo(1, -14);
      context.lineTo(16, -10);
      context.lineTo(27, -7);
      context.lineTo(21, -4);
      context.lineTo(-22, -4);
      context.closePath();
      context.fill();
      context.fillStyle = "#baa084";
      context.beginPath();
      context.ellipse(-24, 1, 4, 8, 0, 0, Math.PI * 2);
      context.ellipse(24, 1, 4, 8, 0, 0, Math.PI * 2);
      context.fill();
    } else if (obstacle.type === "crate") {
      context.fillStyle = "#704c38";
      context.fillRect(-18, -15, 36, 31);
      context.strokeStyle = "#b98c67";
      context.lineWidth = 2;
      context.strokeRect(-15, -12, 30, 25);
      context.beginPath();
      context.moveTo(-14, -11);
      context.lineTo(14, 12);
      context.moveTo(14, -11);
      context.lineTo(-14, 12);
      context.stroke();
      context.fillStyle = "#eaf3f1";
      context.beginPath();
      context.moveTo(-19, -14);
      context.lineTo(-10, -19);
      context.lineTo(7, -17);
      context.lineTo(19, -13);
      context.lineTo(16, -9);
      context.lineTo(-16, -9);
      context.closePath();
      context.fill();
    } else if (obstacle.type === "snowpile") {
      context.fillStyle = "#a9c1c6";
      context.beginPath();
      context.moveTo(-25, 6);
      context.lineTo(-20, -2);
      context.lineTo(-9, -10);
      context.lineTo(4, -12);
      context.lineTo(17, -7);
      context.lineTo(25, 2);
      context.lineTo(20, 10);
      context.lineTo(-19, 10);
      context.closePath();
      context.fill();
      context.fillStyle = "rgba(246, 252, 248, 0.9)";
      context.beginPath();
      context.moveTo(-19, -2);
      context.lineTo(-9, -10);
      context.lineTo(4, -12);
      context.lineTo(12, -8);
      context.lineTo(1, -6);
      context.lineTo(-7, -2);
      context.closePath();
      context.fill();
    } else if (obstacle.type === "barrier") {
      context.fillStyle = "#75533e";
      context.fillRect(-27, -7, 54, 14);
      context.fillStyle = "#c5d3d0";
      context.fillRect(-25, -8, 50, 4);
      context.fillStyle = "#bd554a";
      context.fillRect(-20, -4, 10, 7);
      context.fillRect(1, -4, 10, 7);
      context.fillStyle = "#e9f2ef";
      context.fillRect(-5, -4, 6, 7);
      for (const x of [-21, 21]) {
        context.fillStyle = "#644733";
        context.fillRect(x - 3, 4, 6, 11);
        context.fillStyle = "#e9f2ef";
        context.fillRect(x - 4, 3, 8, 3);
      }
    } else if (obstacle.type === "fence") {
      context.fillStyle = "#684a38";
      context.fillRect(-26, -7, 52, 5);
      context.fillRect(-26, 5, 52, 5);
      for (const x of [-22, 0, 22]) {
        context.fillRect(x - 3, -13, 6, 28);
        context.fillStyle = "#eaf3f1";
        context.fillRect(x - 4, -14, 8, 4);
        context.fillStyle = "#684a38";
      }
      context.fillStyle = "#eaf3f1";
      context.fillRect(-27, -8, 54, 3);
      context.fillRect(-27, 4, 54, 3);
    }
    context.restore();
  }

  drawCoin(context, coin, elapsed) {
    if (coin.y < this.height * 0.5 || coin.y > this.height + 30) return;
    const scale = coin.scale || 1;
    const radius = 8.5 * scale;
    const bob = Math.sin(elapsed * 4 + coin.distance) * 2.2 * scale;
    const y = coin.y + bob;
    context.save();
    context.translate(coin.x, y);
    context.globalAlpha = 0.82 + Math.sin(elapsed * 5 + coin.distance) * 0.12;

    const glow = context.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 2.8);
    glow.addColorStop(0, "rgba(255, 222, 137, 0.4)");
    glow.addColorStop(1, "rgba(255, 193, 91, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, radius * 2.8, 0, Math.PI * 2);
    context.fill();

    const face = context.createLinearGradient(-radius, -radius, radius, radius);
    face.addColorStop(0, "#fff0bc");
    face.addColorStop(0.48, "#efbd62");
    face.addColorStop(1, "#ba7131");
    context.fillStyle = face;
    context.strokeStyle = "#fff0bf";
    context.lineWidth = Math.max(0.8, scale * 1.5);
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    context.strokeStyle = "rgba(112, 67, 33, 0.75)";
    context.lineWidth = Math.max(0.7, scale);
    context.beginPath();
    context.ellipse(0, 0, radius * 0.5, radius * 0.68, 0, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = "#fff6d8";
    context.beginPath();
    context.arc(-radius * 0.25, -radius * 0.28, Math.max(0.6, radius * 0.12), 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
// Draws the snowmobile player on the canvas.
  drawPlayer(context, player, elapsed, running, menu, accelerating = false) {
    context.save();
    context.translate(player.x, player.y);
    if (menu) context.scale(1.48, 1.48);
    const lean = player.lean || 0;
    if (menu) context.rotate(Math.sin(elapsed * 0.7) * 0.035);
    context.rotate(lean * 0.18 + Math.max(-0.12, Math.min(0.12, player.velocityX * 0.00012)));
    context.scale(1, 1 + (player.brakeAmount || 0) * 0.035);
    const bob = menu
      ? Math.sin(elapsed * 2.7) * 3
      : running
        ? Math.sin(elapsed * (5 + player.speed * 0.012)) * 1.7 + Math.sin(elapsed * 2.4) * 0.8
        : 0;
    context.translate(0, bob);

    const speedRatio = Math.max(0, Math.min(1, ((player.speed || 270) - 110) / 540));
    if (!menu) {
      context.save();
      context.globalCompositeOperation = "screen";
      context.globalAlpha = 0.34 + speedRatio * 0.24;
      const beam = context.createRadialGradient(0, -31, 2, 0, -92, 83);
      beam.addColorStop(0, "rgba(224, 252, 248, 0.38)");
      beam.addColorStop(0.45, "rgba(187, 236, 234, 0.11)");
      beam.addColorStop(1, "rgba(187, 236, 234, 0)");
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(-8, -27);
      context.lineTo(-38, -146);
      context.quadraticCurveTo(0, -158, 38, -146);
      context.lineTo(8, -27);
      context.closePath();
      context.fill();
      context.restore();
    }

    const speedGlow = Math.min(0.19, 0.04 + speedRatio * 0.15);
    context.fillStyle = `rgba(144, 226, 225, ${speedGlow})`;
    context.beginPath();
    context.ellipse(0, 26, 35, 13, 0, 0, Math.PI * 2);
    context.fill();

    const exhaustGlow = context.createRadialGradient(0, 35, 1, 0, 37, accelerating ? 17 : 10);
    exhaustGlow.addColorStop(0, `rgba(255, 115, 64, ${accelerating ? 0.74 : 0.3})`);
    exhaustGlow.addColorStop(0.45, `rgba(226, 56, 43, ${accelerating ? 0.36 : 0.12})`);
    exhaustGlow.addColorStop(1, "rgba(226, 56, 43, 0)");
    context.fillStyle = exhaustGlow;
    context.beginPath();
    context.ellipse(0, 37, accelerating ? 12 : 8, accelerating ? 15 : 10, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#11191e";
    context.beginPath();
    context.roundRect(-14, 7, 28, 29, 9);
    context.fill();
    context.strokeStyle = "#404b50";
    context.lineWidth = 1.2;
    for (let tread = 0; tread < 5; tread += 1) {
    context.beginPath();
    context.moveTo(-10, 12 + tread * 4);
    context.lineTo(10, 12 + tread * 4);
    context.stroke();
    }

    for (const side of [-1, 1]) {
    context.strokeStyle = "#343d41";
    context.lineWidth = 5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(side * 9, 2);
    context.lineTo(side * 25, 25);
    context.stroke();
    context.strokeStyle = "#d7e5e2";
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(side * 10, 2);
    context.quadraticCurveTo(side * 21, 14, side * 29, 28);
    context.stroke();
    context.fillStyle = "#f3f5e9";
    context.beginPath();
    context.ellipse(side * 29, 28, 4, 2, side * 0.18, 0, Math.PI * 2);
    context.fill();
    }

    context.fillStyle = "#20282c";
    context.beginPath();
    context.moveTo(0, -37);
    context.quadraticCurveTo(14, -31, 19, -13);
    context.lineTo(16, 15);
    context.quadraticCurveTo(0, 25, -16, 15);
    context.lineTo(-19, -13);
    context.quadraticCurveTo(-14, -31, 0, -37);
    context.closePath();
    context.fill();

    const shellPaint = context.createLinearGradient(-17, -23, 16, 16);
    shellPaint.addColorStop(0, "#f06a50");
    shellPaint.addColorStop(0.48, "#ce4039");
    shellPaint.addColorStop(1, "#84252c");
    context.fillStyle = shellPaint;
    context.beginPath();
    context.moveTo(0, -36);
    context.quadraticCurveTo(9, -31, 15, -14);
    context.lineTo(13, 9);
    context.quadraticCurveTo(0, 17, -13, 9);
    context.lineTo(-15, -14);
    context.quadraticCurveTo(-9, -31, 0, -36);
    context.closePath();
    context.fill();

    context.fillStyle = "#ed5a48";
    context.beginPath();
    context.moveTo(0, -34);
    context.quadraticCurveTo(7, -27, 9, -16);
    context.lineTo(0, -11);
    context.lineTo(-9, -16);
    context.quadraticCurveTo(-7, -27, 0, -34);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(255, 215, 187, 0.85)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-9, -23);
    context.quadraticCurveTo(0, -19, 9, -23);
    context.stroke();

    context.fillStyle = "#151d22";
    context.beginPath();
    context.roundRect(-7, -20, 14, 5, 2.5);
    context.fill();

    context.fillStyle = "#20272b";
    context.beginPath();
    context.ellipse(0, -1, 11, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#a8322e";
    context.beginPath();
    context.ellipse(0, -2, 8, 9, 0, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#c74338";
    context.lineWidth = 5.5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-7, -4);
    context.lineTo(-20, -10);
    context.moveTo(7, -4);
    context.lineTo(20, -10);
    context.stroke();

    context.strokeStyle = "#f1d8bb";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-19, -9);
    context.lineTo(19, -9);
    context.stroke();

    for (const side of [-1, 1]) {
      context.fillStyle = "#161d21";
      context.beginPath();
      context.arc(side * 20, -10, 3.2, 0, Math.PI * 2);
      context.fill();
    }

    context.fillStyle = "rgba(224, 245, 239, 0.85)";
    context.beginPath();
    context.moveTo(-8, -12);
    context.quadraticCurveTo(0, -28, 8, -12);
    context.lineTo(4, -10);
    context.lineTo(0, -15);
    context.lineTo(-4, -10);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(195, 249, 246, 0.72)";
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(-5.5, -17);
    context.quadraticCurveTo(0, -24, 5.5, -17);
    context.stroke();

    context.fillStyle = "#111a1e";
    context.beginPath();
    context.roundRect(-4, 8, 8, 12, 3);
    context.fill();
    context.fillStyle = "#f4d28d";
    context.beginPath();
    context.ellipse(0, 22, 4, 2.6, 0, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "rgba(255, 229, 174, 0.56)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(-9, 3);
    context.lineTo(-7, 8);
    context.moveTo(9, 3);
    context.lineTo(7, 8);
    context.stroke();
    context.restore();
  }
}
