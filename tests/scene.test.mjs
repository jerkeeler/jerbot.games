import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createScene, orbitSeconds, randomSequence } from '../src/lib/scene.ts';

test('redrawing a layer preserves its details and future eruptions', () => {
  const scene = createScene(10);
  const replay = createScene(10);
  const stars = () => Array.from({ length: 50 }, randomSequence(scene.starSeed));
  const initial = stars();
  assert.deepEqual(scene.nextEjection(), replay.nextEjection());
  assert.deepEqual(stars(), initial);
  assert.deepEqual(scene.loops, replay.loops);
  assert.deepEqual(scene.nextEjection(30), replay.nextEjection(30));
});

test('a new seed changes the light, stars, plasma loops and ejections', () => {
  const a = createScene(42);
  const b = createScene(1007);
  for (const key of ['initialAngle', 'skySeed', 'starSeed', 'loops', 'coronaSeed']) {
    assert.notDeepEqual(a[key], b[key]);
  }
  assert.notDeepEqual(a.nextEjection(), b.nextEjection());
});

test('eruptions vary and stay near the slowly moving sun without overlapping', () => {
  assert.equal(orbitSeconds, 3600);
  const scene = createScene(303);
  let end = 0;
  let previous;
  while (end < orbitSeconds) {
    const burst = scene.nextEjection(end);
    const delay = burst.start - end;
    assert.ok(end ? delay >= 16 && delay <= 42 : delay >= 4 && delay <= 12);
    assert.ok(burst.duration >= 16 && burst.duration <= 25);
    const sun = scene.initialAngle + (2 * Math.PI * burst.start) / orbitSeconds;
    assert.ok(Math.abs(burst.angle - sun) <= 0.9);
    assert.notEqual(burst.seed, previous);
    previous = burst.seed;
    end = burst.start + burst.duration;
  }
});
