import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldWarp, warpDuration, warpFrame } from '../src/lib/warp.ts';

test('only unmodified primary clicks with motion enabled trigger warp', () => {
  const click = { button: 0 };
  assert.ok(shouldWarp(click, false));
  assert.ok(!shouldWarp(click, true));
  for (const key of ['metaKey', 'altKey', 'ctrlKey', 'shiftKey', 'defaultPrevented']) {
    assert.ok(!shouldWarp({ ...click, [key]: true }, false));
  }
  for (const button of [1, 2]) assert.ok(!shouldWarp({ button }, false));
});

test('warp centers on the destination first and accelerates through it', () => {
  const start = warpFrame(-1);
  const middle = warpFrame(warpDuration / 2);
  const end = warpFrame(warpDuration + 1);
  assert.equal(start.scale, 1);
  assert.equal(start.center, 0);
  assert.equal(start.opacity, 1);
  assert.ok(middle.center > 0.8 && middle.light > 0.8);
  assert.ok(end.scale - middle.scale > middle.scale - start.scale);
  assert.equal(end.center, 1);
  assert.equal(end.opacity, 0);
  assert.ok(end.light < 0.001);
});
