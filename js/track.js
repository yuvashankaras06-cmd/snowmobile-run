export function getTrackBounds(y, width, height) {
  const top = height * 0.55;
  const bottom = height * 1.1;
  const depth = Math.max(0, Math.min(1, (y - top) / (bottom - top)));
  const halfWidth = Math.min(width * 0.6, 680) * (0.2 + depth * 0.36);

  return {
    left: width * 0.5 - halfWidth,
    right: width * 0.5 + halfWidth,
    halfWidth,
    depth,
  };
}

export function getSurfacePatchGeometry(patch, width, height) {
  const bounds = getTrackBounds(patch.y, width, height);
  return {
    x: width * 0.5 + patch.lane * bounds.halfWidth,
    y: patch.y,
    width: bounds.halfWidth * patch.widthRatio,
    height: 14 + bounds.depth * 42,
    depth: bounds.depth,
  };
}
