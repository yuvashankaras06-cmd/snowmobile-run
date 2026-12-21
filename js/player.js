import { getTrackBounds } from "./track.js";

export class Player {
  constructor() {
    this.width = 52;
    this.height = 76;
    this.hitboxWidth = 30;
    this.hitboxHeight = 58;
    this.x = 0;
    this.y = 0;
    this.velocityX = 0;
    this.speed = 270;
    this.lean = 0;
    this.brakeAmount = 0;
    this.traction = 0.88;
    this.boundaryContact = 0;
  }

  reset(width, height) {
    this.x = width / 2;
    this.y = height * 0.78;
    this.velocityX = 0;
    this.speed = 270;
    this.lean = 0;
    this.brakeAmount = 0;
    this.traction = 0.88;
    this.boundaryContact = 0;
  }
// Updates the snowmobile player's position and movement.
update() {
  update(direction, accelerating, braking, targetTraction, deltaSeconds, width, height) {
    const minSpeed = 110;
    const cruiseSpeed = 270;
    const maxSpeed = 650;
    this.traction += (targetTraction - this.traction) * (1 - Math.exp(-5.5 * deltaSeconds));
    if (braking) {
      this.speed = Math.max(minSpeed, this.speed - 440 * (0.42 + this.traction * 0.58) * deltaSeconds);
    } else if (accelerating) {
      this.speed = Math.min(maxSpeed, this.speed + 245 * (0.76 + this.traction * 0.24) * deltaSeconds);
    } else {
      this.speed += (cruiseSpeed - this.speed) * (1 - Math.exp(-0.65 * deltaSeconds));
    }

    const speedRatio = (this.speed - minSpeed) / (maxSpeed - minSpeed);
    this.y = height * (0.75 + speedRatio * 0.045);
    const maxLateralSpeed = Math.min(570, width * 1.25);
    const steeringGrip = 0.32 + this.traction * 0.68;
    this.velocityX += direction * (900 + this.speed * 0.72) * steeringGrip * deltaSeconds;
    this.velocityX *= Math.exp(-(0.9 + this.traction * 4.2 + (braking ? this.traction * 1.8 : 0)) * deltaSeconds);
    this.velocityX = Math.max(-maxLateralSpeed, Math.min(maxLateralSpeed, this.velocityX));
    this.x += this.velocityX * deltaSeconds;

    const bounds = getTrackBounds(this.y, width, height);
    const edge = this.hitboxWidth * 0.58;
    const leftBoundary = bounds.left + edge;
    const rightBoundary = bounds.right - edge;
    this.boundaryContact = 0;
    if (this.x < leftBoundary) {
      this.x = leftBoundary;
      this.velocityX = Math.max(0, this.velocityX) * 0.36;
      this.boundaryContact = -1;
      this.speed = Math.max(minSpeed, this.speed - 90 * deltaSeconds);
    } else if (this.x > rightBoundary) {
      this.x = rightBoundary;
      this.velocityX = Math.min(0, this.velocityX) * 0.36;
      this.boundaryContact = 1;
      this.speed = Math.max(minSpeed, this.speed - 90 * deltaSeconds);
    }

    const leanTarget = direction * (0.45 + this.traction * 0.35)
      + Math.max(-1, Math.min(1, this.velocityX / maxLateralSpeed)) * (0.14 + (1 - this.traction) * 0.34);
    this.lean += (leanTarget - this.lean) * (1 - Math.exp(-8 * deltaSeconds));
    this.brakeAmount += ((braking ? 1 : 0) - this.brakeAmount) * (1 - Math.exp(-9 * deltaSeconds));
    this.boundaryContact *= 1 - Math.exp(-9 * deltaSeconds);
  }
// Returns the polygon used to detect collisions with obstacles.
  getCollisionPolygon() {
    const angle = this.lean * 0.18 + Math.max(-0.12, Math.min(0.12, this.velocityX * 0.00012));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const halfWidth = this.hitboxWidth * 0.5;
    const halfHeight = this.hitboxHeight * 0.5;
    return [
      [0, -halfHeight],
      [halfWidth * 0.82, -halfHeight * 0.52],
      [halfWidth, halfHeight * 0.42],
      [halfWidth * 0.55, halfHeight],
      [-halfWidth * 0.55, halfHeight],
      [-halfWidth, halfHeight * 0.42],
      [-halfWidth * 0.82, -halfHeight * 0.52],
    ].map(([x, y]) => ({
      x: this.x + x * cos - y * sin,
      y: this.y + x * sin + y * cos,
    }));
  }
}
