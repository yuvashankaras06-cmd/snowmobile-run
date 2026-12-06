const OBSTACLE_VERTICES = {
  tree: [[0, -31], [23, 12], [-23, 12]],
  rock: [[-25, 7], [-17, -10], [-3, -17], [15, -12], [25, 4], [19, 13], [-18, 14]],
  crate: [[-18, -16], [18, -16], [18, 16], [-18, 16]],
  snowpile: [[-25, 6], [-20, -2], [-9, -10], [4, -12], [17, -7], [25, 2], [20, 10], [-19, 10]],
  barrier: [[-27, -8], [27, -8], [27, 7], [-27, 7]],
  fence: [[-27, -10], [27, -10], [27, 10], [-27, 10]],
  log: [[-28, -8], [21, -8], [28, -2], [26, 7], [19, 10], [-23, 10], [-28, 4]],
};

export function getObstacleVertices(obstacle) {
  const vertices = OBSTACLE_VERTICES[obstacle.type];
  if (!vertices) throw new Error(`Unknown obstacle type: ${obstacle.type}`);
  const scale = obstacle.scale ?? 1;
  return vertices.map(([x, y]) => ({ x: obstacle.x + x * scale, y: obstacle.y + y * scale }));
}
