import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advanceJet,
  createScene,
  flight,
  orbitSeconds,
  radius,
  randomSequence
} from '../src/lib/scene.ts';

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
  const slow = { launch: 0.1, speed: 0.5, outward: 0.8, sideways: 0.6 };
  const at = (time) => flight(slow, time, 60);
  assert.equal(at(0), undefined);
  const rising = at(0.18);
  const peak = at(0.26);
  const falling = at(0.34);
  assert.ok(peak.x > rising.x && peak.x > falling.x);
  assert.ok(falling.y > rising.y);
  const landing = at(0.419999);
  assert.ok(Math.abs(Math.hypot(radius + landing.x, landing.y) - radius) < 0.001);
  assert.equal(at(0.43), undefined);
  assert.ok(flight({ ...slow, speed: 1 }, 0.43, 60).x > 0);
});

test('each jet changes direction only between bursts', () => {
  const scene = createScene(26);
  for (const jet of scene.jets) {
    const start = (1.1 - jet.phase) * jet.duration;
    advanceJet(jet, start);
    const first = jet.particles;
    assert.ok(first.length >= 50 && first.length <= 60);
    advanceJet(jet, start + jet.duration / 2);
    assert.equal(jet.particles, first);
    advanceJet(jet, start + jet.duration);
    assert.notEqual(jet.particles[0].sideways, first[0].sideways);
  }
});

test('sparks fan out in both directions and return to the curved rim', () => {
  const scene = createScene(26);
  for (const jet of scene.jets) advanceJet(jet, 0);
  const bursts = [...scene.jets, scene.nextEjection()];
  const directions = [];
  for (const { particles } of bursts) {
    const angles = particles.map((p) => Math.atan2(p.sideways, p.outward));
    directions.push(...angles);
    assert.ok(Math.max(...angles) - Math.min(...angles) > 0.2);
    for (const p of particles) {
      assert.ok(p.outward > 0);
      const landing = flight(p, p.launch + 0.64 * p.speed - 1e-7, 92);
      assert.ok(Math.abs(Math.hypot(radius + landing.x, landing.y) - radius) < 0.001);
    }
  }
  assert.ok(Math.min(...directions) < -1 && Math.max(...directions) > 1);
});
