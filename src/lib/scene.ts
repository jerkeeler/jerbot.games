export const orbitSeconds = 3600;
const turn = 2 * Math.PI;

// Replay the same details on each frame and resize without sharing state between layers.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

export function createScene(seed = Math.floor(Math.random() * 2 ** 32)) {
  const random = randomSequence(seed);
  const nextSeed = () => Math.floor(random() * 2 ** 32);
  const initialAngle = random() * turn;
  const count = 18 + Math.floor(random() * 9);
  const loops = Array.from({ length: count }, (_, i) => ({
    angle: initialAngle + ((i + random()) * turn) / count,
    phase: random() * turn,
    speed: 0.3 + random() * 0.45,
    height: 9 + random() * 14,
    lean: (random() - 0.5) * 18,
    warm: random() < 0.65,
    seed: nextSeed()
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
      seed: nextSeed()
    };
  }

  return {
    initialAngle,
    loops,
    nextEjection,
    skySeed: nextSeed(),
    dustSeed: nextSeed(),
    coronaSeed: nextSeed(),
    starSeed: nextSeed()
  };
}

export type Scene = ReturnType<typeof createScene>;
export type Ejection = ReturnType<Scene['nextEjection']>;
