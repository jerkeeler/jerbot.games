export const orbitSeconds = 3600;
export const initialAngle = -0.68; // Start just above two o’clock on every visit.
// The disk spans 62.5% of the 800-unit canvas, matching the CSS silhouette.
export const radius = 250;
const turn = 2 * Math.PI;

// Bound the pixels redrawn on each frame independently of the static layers.
export function animationDensity(width: number, height: number, pixelRatio: number) {
  return Math.min(pixelRatio, 1.25, Math.sqrt(1_500_000 / (width * height)));
}

export type StarField = { width: number; height: number; diskRadius: number };

export function starVisible(field: StarField, x: number, y: number, stretch: number) {
  // Include the widest halo so a stretched star fades naturally across the rim.
  const margin = 6 * (1 + stretch);
  if (Math.abs(x) > field.width / 2 + margin || Math.abs(y) > field.height / 2 + margin)
    return false;
  return x * x + y * y >= (field.diskRadius - margin) ** 2;
}

// Replay the same details on each frame and resize without sharing state between layers.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

// Space the rays around the rim, then vary their reach and sway independently.
function createRays(random: () => number) {
  const count = 56;
  return Array.from({ length: count }, (_, i) => ({
    angle: ((i + random()) * turn) / count,
    phase: random() * turn,
    speed: 0.11 + random() * 0.21,
    length: 106 + random() ** 2 * 178,
    width: 56 + random() * 100,
    tilt: (random() - 0.5) * 0.45,
    intensity: 0.11 + random() ** 2 * 0.31
  }));
}

type Ray = ReturnType<typeof createRays>[number];

export function rayAt(ray: Ray, time: number) {
  const phase = ray.phase + time * ray.speed;
  return {
    tilt: ray.tilt + 0.11 * Math.sin(phase),
    length: ray.length * (1 + 0.14 * Math.sin(phase * 0.7)),
    intensity: ray.intensity * (1 + 0.32 * Math.cos(phase * 0.8))
  };
}

export function createScene(seed = Math.floor(Math.random() * 2 ** 32)) {
  const random = randomSequence(seed);
  const nextSeed = () => Math.floor(random() * 2 ** 32);

  function nextEjection(previousEnd = 0) {
    const start = previousEnd + (previousEnd ? 16 + random() * 26 : 4 + random() * 8);
    const sunAngle = initialAngle + (start * turn) / orbitSeconds;
    return {
      start,
      duration: 16 + random() * 9,
      angle: sunAngle + (random() - 0.5) * 1.8,
      width: 0.24 + random() * 0.22,
      tilt: (random() - 0.5) * 1.3,
      strength: 0.72 + random() * 0.28,
      bend: (random() - 0.5) * 0.48
    };
  }

  return {
    initialAngle,
    rays: createRays(random),
    nextEjection,
    skySeed: nextSeed(),
    dustSeed: nextSeed(),
    coronaSeed: nextSeed(),
    flareSeed: nextSeed(),
    starSeed: nextSeed()
  };
}

export type Scene = ReturnType<typeof createScene>;
export type Ejection = ReturnType<Scene['nextEjection']>;

// Let the wave travel beyond the viewport before its light dies away.
export function plumeAt(event: Ejection, time: number, width: number, height: number) {
  if (time <= event.start || time >= event.start + event.duration) return;
  const progress = (time - event.start) / event.duration;

  const tilt = event.tilt + event.bend * Math.sin(Math.PI * progress);
  const dx = Math.cos(event.angle + tilt);
  const dy = Math.sin(event.angle + tilt);
  const edgeX = (width / 2 - Math.sign(dx) * radius * Math.cos(event.angle)) / Math.abs(dx);
  const edgeY = (height / 2 - Math.sign(dy) * radius * Math.sin(event.angle)) / Math.abs(dy);
  const reach = Math.min(edgeX, edgeY) * progress ** 1.4;
  return {
    tilt,
    length: 110 + 3.8 * reach,
    width: 68 + reach * event.width * 2,
    intensity: event.strength * Math.sin(Math.PI * progress) ** 2
  };
}

export type Target = { x: number; y: number };
export type Lens = Target & { strength: number };

// Offset the orbit without changing it. The pull peaks at 9.2px, 60px from the pointer.
export function updateGravity(offset: Target, dx: number, dy: number, elapsed: number) {
  const falloff = 1 - (dx * dx + dy * dy) / 18000;
  if (falloff <= 0) {
    if (!offset.x && !offset.y) return;
    const decay = Math.exp(-elapsed / 220);
    offset.x *= decay;
    offset.y *= decay;
    if (Math.abs(offset.x) + Math.abs(offset.y) < 0.01) offset.x = offset.y = 0;
    return;
  }

  const pull = 0.24 * falloff ** 2;
  const blend = 1 - Math.exp(-elapsed / 135);
  offset.x += (dx * pull - offset.x) * blend;
  offset.y += (dy * pull - offset.y) * blend;
}

// Ease between icons and let the field relax in place on exit.
export function updateLens(lens: Lens, target: Target | undefined, elapsed: number) {
  const blend = 1 - Math.exp(-elapsed / 180);
  lens.strength += ((target ? 1 : 0) - lens.strength) * blend;
  if (target) {
    lens.x += (target.x - lens.x) * blend;
    lens.y += (target.y - lens.y) * blend;
  }
}

// Displacement peaks near the limb and falls away toward the edges of the sky.
export function attraction(distanceSquared: number, diskRadius: number, strength: number) {
  const distance = distanceSquared / (diskRadius * diskRadius);
  return (0.19 * strength) / (1 + distance * distance * 0.29);
}
