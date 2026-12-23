export const orbitSeconds = 3600;
// The disk spans 62.5% of the 800-unit canvas, matching the CSS silhouette.
export const radius = 250;
const turn = 2 * Math.PI;

// Replay the same details on each frame and resize without sharing state between layers.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function particles(random: () => number, count: number) {
  return Array.from({ length: count }, () => ({
    launch: random() * 0.36,
    speed: 0.48 + random() * 0.52,
    drift: random() - 0.5
  }));
}

export type Particle = ReturnType<typeof particles>[number];

// Radial gravity reverses the outward velocity while tangential motion continues.
export function flight(particle: Particle, progress: number, height: number, lean: number) {
  const t = (progress - particle.launch) / 0.64;
  if (t <= 0 || t >= particle.speed) return;
  const altitude = 4 * height * t * (particle.speed - t);
  const y = (lean + particle.drift * height) * t;
  const surface = Math.sqrt(radius ** 2 - y ** 2) - radius;
  return {
    x: surface + altitude,
    y,
    brightness: Math.sin((Math.PI * t) / particle.speed)
  };
}

export function createScene(seed = Math.floor(Math.random() * 2 ** 32)) {
  const random = randomSequence(seed);
  const nextSeed = () => Math.floor(random() * 2 ** 32);
  const initialAngle = -0.68; // Start just above two o’clock on every visit.
  const count = 18 + Math.floor(random() * 9);
  const jets = Array.from({ length: count }, (_, i) => ({
    angle: initialAngle + ((i + random()) * turn) / count,
    phase: random(),
    duration: 8 + random() * 11,
    height: 12 + random() * 23,
    lean: (random() - 0.5) * 48,
    warm: random() < 0.65,
    particles: particles(random, 42)
  }));

  function nextEjection(previousEnd = 0) {
    const start = previousEnd + (previousEnd ? 16 + random() * 26 : 4 + random() * 8);
    const sunAngle = initialAngle + (start * turn) / orbitSeconds;
    return {
      start,
      duration: 16 + random() * 9,
      angle: sunAngle + (random() - 0.5) * 1.8,
      spread: 4 + random() * 4,
      strength: 0.72 + random() * 0.4,
      lean: random() < 0.5 ? 1 : -1,
      particles: particles(random, 180),
      seed: nextSeed()
    };
  }

  return {
    initialAngle,
    jets,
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
