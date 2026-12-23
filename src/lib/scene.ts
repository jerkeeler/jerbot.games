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

// Tilt is measured from the outward normal. Keep the fan in the outward hemisphere.
function burst(random: () => number, count: number) {
  const tilt = (random() - 0.5) * 2.2;
  const spread = 0.14 + random() * 0.32;
  const particles = Array.from({ length: count }, () => {
    const angle = tilt + (random() * 2 - 1) * spread;
    return {
      launch: random() * 0.36,
      speed: 0.55 + random() * 0.45,
      outward: Math.cos(angle),
      sideways: Math.sin(angle)
    };
  });
  return { tilt, particles };
}

export type Particle = ReturnType<typeof burst>['particles'][number];

// Track height above the curved rim separately from travel along it.
export function flight(particle: Particle, progress: number, height: number) {
  const t = (progress - particle.launch) / 0.64;
  if (t <= 0 || t >= particle.speed) return;
  const altitude = 4 * height * particle.outward * t * (particle.speed - t);
  const angle = (4 * height * particle.sideways * t * particle.speed) / radius;
  return {
    x: (radius + altitude) * Math.cos(angle) - radius,
    y: (radius + altitude) * Math.sin(angle),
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
    height: 16 + random() * 28,
    warm: random() < 0.65,
    seed: nextSeed(),
    cycle: -1,
    particles: [] as Particle[]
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
      ...burst(random, 220),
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

// Refresh each jet only between bursts, when all its particles have landed.
export function advanceJet(jet: Scene['jets'][number], time: number) {
  const elapsed = time / jet.duration + jet.phase;
  const cycle = Math.floor(elapsed);
  if (jet.cycle !== cycle) {
    const random = randomSequence(jet.seed + cycle);
    jet.particles = burst(random, 50 + Math.floor(random() * 11)).particles;
    jet.cycle = cycle;
  }
  return elapsed - cycle;
}
