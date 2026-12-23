import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  animationDensity,
  attraction,
  starVisible,
  updateGravity,
  updateLens,
  createScene,
  orbitSeconds,
  plumeAt,
  randomSequence,
  rayAt
} from '../src/lib/scene.ts';

test('animated canvases cap mobile density and large display pixel counts', () => {
  assert.equal(animationDensity(390, 844, 3), 1.25);
  assert.equal(animationDensity(800, 600, 1), 1);
  for (const [width, height] of [
    [1440, 900],
    [3840, 2160],
    [844, 390]
  ]) {
    const scale = animationDensity(width, height, 2);
    assert.ok(Math.floor(width * scale) * Math.floor(height * scale) <= 1_500_000);
  }
});

test('stars skip hidden pixels while their stretched halos can cross the rim and screen edges', () => {
  const field = { width: 400, height: 800, diskRadius: 150 };
  assert.ok(!starVisible(field, 0, 0, 2));
  assert.ok(!starVisible(field, 0, -135, 0));
  assert.ok(starVisible(field, 0, -135, 2));
  assert.ok(starVisible(field, 120, 90, 0));
  assert.ok(!starVisible(field, -210, 50, 0));
  assert.ok(starVisible(field, -210, 50, 1));
  assert.ok(!starVisible(field, 0, 420, 2));
});

test('cursor gravity pulls inward within the former light radius and never exceeds 10px', () => {
  for (let distance = 0; distance <= 150; distance++) {
    const offset = { x: 0, y: 0 };
    updateGravity(offset, -distance * 0.6, distance * 0.8, 5000);
    const shift = Math.hypot(offset.x, offset.y);
    assert.ok(shift < 10);
    if (distance === 60) assert.ok(shift > 9);
    if (distance === 0 || distance >= 135) assert.equal(shift, 0);
    else assert.ok(offset.x < 0 && offset.y > 0);
  }
});

test('gravity eases independently of frame rate and releases on pointer exit', () => {
  const offset = { x: 0, y: 0 };
  const single = { x: 0, y: 0 };
  for (let i = 0; i < 6; i++) updateGravity(offset, 60, 0, 30);
  updateGravity(single, 60, 0, 180);
  assert.ok(Math.abs(offset.x - single.x) < 1e-10);
  assert.ok(offset.x > 0 && offset.x < 9);
  updateGravity(offset, Infinity, Infinity, 100);
  assert.ok(offset.x > 0 && offset.x < single.x);
  updateGravity(offset, Infinity, Infinity, 2000);
  assert.deepEqual(offset, { x: 0, y: 0 });
});

test('redrawing a layer preserves its details and future eruptions', () => {
  const scene = createScene(10);
  const replay = createScene(10);
  const stars = () => Array.from({ length: 50 }, randomSequence(scene.starSeed));
  const initial = stars();
  assert.deepEqual(scene.nextEjection(), replay.nextEjection());
  assert.deepEqual(stars(), initial);
  assert.deepEqual(scene.rays, replay.rays);
  assert.deepEqual(scene.nextEjection(30), replay.nextEjection(30));
});

test('a new seed varies the stars, corona rays and ejections but keeps the sun in place', () => {
  const a = createScene(42);
  const b = createScene(1007);
  assert.equal(a.initialAngle, b.initialAngle);
  assert.ok(a.initialAngle < 0 && a.initialAngle > -Math.PI / 2);
  for (const key of ['skySeed', 'starSeed', 'flareSeed', 'rays', 'coronaSeed']) {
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
    assert.notEqual(burst.angle, previous);
    previous = burst.angle;
    end = burst.start + burst.duration;
  }
});

test('rays sway smoothly and stay lit throughout an orbit', () => {
  const { rays } = createScene(29);
  for (const ray of rays) {
    const initial = rayAt(ray, 0);
    assert.notDeepEqual(rayAt(ray, 5), initial);
    for (let time = 0; time <= orbitSeconds; time += 19) {
      const now = rayAt(ray, time);
      const next = rayAt(ray, time + 1 / 30);
      assert.ok(Math.abs(now.tilt - next.tilt) < 0.002);
      assert.ok(Math.abs(now.length - next.length) < 0.4);
      assert.ok(now.intensity > 0 && now.intensity < 1);
    }
  }
});

test('a plume opens gradually, reaches the edge, then fades completely', () => {
  const event = { ...createScene(13).nextEjection(), angle: 0, tilt: 0, bend: 0 };
  const at = (fraction) => plumeAt(event, event.start + event.duration * fraction, 1440, 900);
  assert.equal(at(0), undefined);
  assert.ok(at(0.01).intensity < 0.002);
  assert.ok(at(0.5).intensity > 0.7);
  assert.ok(at(0.7).length > 720);
  assert.ok(at(0.7).width > at(0.2).width);
  assert.ok(at(0.99).intensity < 0.002);
  assert.equal(at(1), undefined);
});

test('the lens eases between icons and fades without snapping back to the center', () => {
  const lens = { x: 0, y: 0, strength: 0 };
  const target = { x: -0.5, y: -0.29 };
  updateLens(lens, target, 90);
  assert.ok(lens.x > target.x && lens.x < 0);
  assert.ok(lens.strength > 0 && lens.strength < 1);

  const singleStep = { x: 0, y: 0, strength: 0 };
  updateLens(singleStep, target, 180);
  updateLens(lens, target, 90);
  assert.ok(Math.abs(lens.strength - singleStep.strength) < 1e-10);
  updateLens(lens, { x: 0.5, y: -0.29 }, 450);
  const { x, strength } = lens;
  assert.ok(x > 0 && x < 0.5);
  updateLens(lens, undefined, 100);
  assert.equal(lens.x, x);
  assert.ok(lens.strength > 0 && lens.strength < strength);
  updateLens(lens, undefined, 1500);
  assert.ok(lens.strength < 0.001);
});

test('stars near the rim move more than distant stars at every screen size', () => {
  for (const radius of [140, 260, 440]) {
    const near = attraction(radius ** 2, radius, 1);
    const far = attraction((3 * radius) ** 2, radius, 1);
    assert.ok(near > 3 * far && near < 1);
    assert.equal(attraction(radius ** 2, radius, 0), 0);
  }
});
