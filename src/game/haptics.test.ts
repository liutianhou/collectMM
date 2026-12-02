import test from 'node:test';
import assert from 'node:assert/strict';
import { HAPTIC_PATTERNS, triggerHaptic, type HapticKind } from './haptics';

test('triggerHaptic invokes vibrate with subtle calibrated patterns for every haptic kind', () => {
  const recorded: Array<number | number[]> = [];
  const mockVibrate = (pattern: number | number[]) => {
    recorded.push(pattern);
    return true;
  };

  const kinds: HapticKind[] = [
    'tap',
    'pickup',
    'hover',
    'dragSuccess',
    'trayLand',
    'boxCollect',
    'boxComplete',
    'unlock',
    'invalid',
  ];

  for (const kind of kinds) {
    const ok = triggerHaptic(kind, { vibrate: mockVibrate, prefersReducedMotion: false });
    assert.equal(ok, true);
  }

  assert.equal(recorded.length, kinds.length);
  assert.deepEqual(recorded[0], HAPTIC_PATTERNS.tap);
  assert.deepEqual(recorded[3], HAPTIC_PATTERNS.dragSuccess);
  assert.deepEqual(recorded[5], HAPTIC_PATTERNS.boxCollect);
  assert.deepEqual(recorded[6], HAPTIC_PATTERNS.boxComplete);
});

test('triggerHaptic safely no-ops when prefers-reduced-motion is active, vibrate is absent, or vibrate throws', () => {
  let called = false;
  const okReduced = triggerHaptic('boxCollect', {
    vibrate: () => {
      called = true;
      return true;
    },
    prefersReducedMotion: true,
  });
  assert.equal(okReduced, false);
  assert.equal(called, false);

  const okMissing = triggerHaptic('tap', { vibrate: undefined, prefersReducedMotion: false });
  assert.equal(okMissing, false);

  const okThrows = triggerHaptic('boxComplete', {
    vibrate: () => {
      throw new Error('Blocked by browser policy');
    },
    prefersReducedMotion: false,
  });
  assert.equal(okThrows, false);
});
