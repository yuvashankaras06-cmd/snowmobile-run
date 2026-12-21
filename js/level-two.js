export const LEVEL_TWO_DISTANCE = 420;
export const LEVEL_TWO_STEP_TWO_START = 210;

const pairs = [
  { distance: 26, left: "log", right: "barrier", leftPhase: 0, rightPhase: 0.2 },
  { distance: 54, left: "snowpile", right: "log", leftPhase: 2.2, rightPhase: 0.6 },
  { distance: 82, left: "log", right: "barrier", leftPhase: 1.2, rightPhase: 3.1 },
  { distance: 110, left: "barrier", right: "log", leftPhase: 2.8, rightPhase: 0.2 },
  { distance: 138, left: "log", right: "snowpile", leftPhase: 0.5, rightPhase: 2.1 },
  { distance: 166, left: "snowpile", right: "barrier", leftPhase: 1.9, rightPhase: 3.4 },
  { distance: 194, left: "log", right: "barrier", leftPhase: 2.5, rightPhase: 0.8 },
  { distance: 222, left: "barrier", right: "log", leftPhase: 0.9, rightPhase: 2.7 },
  { distance: 250, left: "log", right: "snowpile", leftPhase: 3.2, rightPhase: 1.1 },
  { distance: 278, left: "snowpile", right: "barrier", leftPhase: 1.6, rightPhase: 3.5 },
  { distance: 306, left: "barrier", right: "log", leftPhase: 0.3, rightPhase: 2.4 },
  { distance: 334, left: "log", right: "barrier", leftPhase: 2.9, rightPhase: 0.7 },
  { distance: 362, left: "snowpile", right: "log", leftPhase: 1.3, rightPhase: 3.6 },
  { distance: 390, left: "barrier", right: "log", leftPhase: 0.4, rightPhase: 2.6 },
];
// Defines the obstacles in the second racing level.
export const LEVEL_TWO_OBSTACLES = pairs.flatMap((pair, index) => {
  const leftIsOuter = index % 2 === 0;
  const leftLane = leftIsOuter ? -0.7 : 0;
  const rightLane = leftIsOuter ? 0 : 0.7;
  return [
    {
      distance: pair.distance,
      lane: leftLane,
      type: pair.left,
      motionAmplitude: leftIsOuter ? 0.02 : pair.left === "snowpile" ? 0.08 : 0.15,
      motionFrequency: 0.62 + (index % 3) * 0.08,
      motionPhase: pair.leftPhase,
    },
    {
      distance: pair.distance,
      lane: rightLane,
      type: pair.right,
      motionAmplitude: leftIsOuter ? (pair.right === "snowpile" ? 0.08 : 0.15) : 0.02,
      motionFrequency: 0.68 + (index % 4) * 0.06,
      motionPhase: pair.rightPhase,
    },
  ];
});
// Defines the surface conditions for the second racing level.
export const LEVEL_TWO_SURFACES = [
  { distance: 38, lane: 0, widthRatio: 0.82, type: "ice", grip: 0.23 },
  { distance: 72, lane: 0.42, widthRatio: 0.64, type: "ice", grip: 0.28 },
  { distance: 106, lane: -0.38, widthRatio: 0.66, type: "ice", grip: 0.2 },
  { distance: 144, lane: 0, widthRatio: 0.9, type: "ice", grip: 0.25 },
  { distance: 180, lane: 0.38, widthRatio: 0.68, type: "ice", grip: 0.22 },
  { distance: 216, lane: -0.4, widthRatio: 0.68, type: "ice", grip: 0.27 },
  { distance: 252, lane: 0, widthRatio: 0.82, type: "ice", grip: 0.21 },
  { distance: 288, lane: 0.42, widthRatio: 0.66, type: "ice", grip: 0.24 },
  { distance: 324, lane: -0.38, widthRatio: 0.68, type: "ice", grip: 0.2 },
  { distance: 360, lane: 0, widthRatio: 0.9, type: "ice", grip: 0.23 },
];
// Defines the coin positions in the second racing level.
export const LEVEL_TWO_COINS = [
  { distance: 40, lane: 0.7 },
  { distance: 68, lane: -0.7 },
  { distance: 96, lane: 0.7 },
  { distance: 124, lane: -0.7 },
  { distance: 152, lane: 0.7 },
  { distance: 180, lane: -0.7 },
  { distance: 208, lane: 0.7 },
  { distance: 236, lane: -0.7 },
  { distance: 264, lane: 0.7 },
  { distance: 292, lane: -0.7 },
  { distance: 320, lane: 0.7 },
  { distance: 348, lane: -0.7 },
  { distance: 376, lane: 0.7 },
  { distance: 404, lane: -0.7 },
];
