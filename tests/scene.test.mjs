import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createScene, flight, orbitSeconds, radius, randomSequence } from '../src/lib/scene.ts';

test('redrawing a layer preserves its details and future eruptions', () => {
  const scene = createScene(10);
  const replay = createScene(10);
  const stars = () => Array.from({ length: 50 }, randomSequence(scene.starSeed));
  const initial = stars();
  assert.deepEqual(scene.nextEjection(), replay.nextEjection());
  assert.deepEqual(stars(), initial);
  assert.deepEqual(scene.jets, replay.jets);
  assert.deepEqual(scene.nextEjection(30), replay.nextEjection(30));
});

test('a new seed varies the stars, plasma jets and ejections but keeps the sun in place', () => {
  const a = createScene(42);
  const b = createScene(1007);
  assert.equal(a.initialAngle, b.initialAngle);
  assert.ok(a.initialAngle < 0 && a.initialAngle > -Math.PI / 2);
  for (const key of ['skySeed', 'starSeed', 'flareSeed', 'jets', 'coronaSeed']) {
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

test('slower particles rise from the surface, turn around and land first', () => {
  const slow = { launch: 0.1, speed: 0.5, drift: 0.2 };
  const at = (time) => flight(slow, time, 60, 40);
  assert.equal(at(0), undefined);
  const rising = at(0.18);
  const peak = at(0.26);
  const falling = at(0.34);
  assert.ok(peak.x > rising.x && peak.x > falling.x);
  assert.ok(falling.y > rising.y);
  const landing = at(0.419999);
  assert.ok(Math.abs(Math.hypot(radius + landing.x, landing.y) - radius) < 0.001);
  assert.equal(at(0.43), undefined);
  assert.ok(flight({ ...slow, speed: 1 }, 0.43, 60, 40).x > 0);
});
