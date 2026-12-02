import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from './stages';
import {
  applyAutoFillBox,
  applyUndo,
  applyUnlockThirdBox,
  applyUnlockTraySlot,
  calculateStars,
  collectItemToBox,
  countEmptyActiveTraySlots,
  createRoomState,
  findHintItemUid,
  moveRoomItemToTray,
  smartTapItem,
} from './engine';

test('createRoomState spawns exact category counts and starts with 2 active boxes + 1 locked box + 5 active tray slots', () => {
  for (const stage of STAGES) {
    const state = createRoomState(stage, 100 + stage.id * 31);
    const expectedTotal = stage.categories.reduce((sum, c) => sum + c.count, 0);

    assert.equal(state.roomItems.length, expectedTotal);
    assert.equal(state.totalItems, expectedTotal);
    assert.equal(state.boxes.length, 3);
    assert.equal(state.boxes[0].locked, false);
    assert.equal(state.boxes[1].locked, false);
    assert.equal(state.boxes[2].locked, true);
    assert.equal(state.unlockedTraySlots, 5);
    assert.equal(countEmptyActiveTraySlots(state), 5);

    for (const spec of stage.categories) {
      const actual = state.roomItems.filter((i) => i.categoryId === spec.categoryId).length;
      assert.equal(actual, spec.count, `Stage ${stage.id} category ${spec.categoryId} count mismatch`);
    }
  }
});

test('collecting all items of a box completes it, pulls next category from queue, and auto-sweeps matching Holding Tray items', () => {
  const stage = STAGES[0]; // 0: handbag (4), 1: thermos (5), 2: instrument (4)
  let state = createRoomState(stage, 777);

  // First put 2 instruments (next category in queue!) into the Holding Tray
  const instruments = state.roomItems.filter((i) => i.categoryId === 'instrument');
  assert.ok(instruments.length >= 2);
  let res = moveRoomItemToTray(state, instruments[0].uid, 0);
  assert.equal(res.changed, true);
  assert.equal(res.targetTrayIndex, 0);
  state = res.state;

  res = moveRoomItemToTray(state, instruments[1].uid, 1);
  assert.equal(res.changed, true);
  state = res.state;
  assert.equal(countEmptyActiveTraySlots(state), 3);

  // Now collect all 4 handbags into Box 0
  const handbags = state.roomItems.filter((i) => i.categoryId === 'handbag');
  assert.equal(handbags.length, 4);
  for (let i = 0; i < 4; i++) {
    res = collectItemToBox(state, handbags[i].uid, 0, true);
    assert.equal(res.changed, true);
    assert.equal(res.action, 'box');
    state = res.state;
  }

  // Box 0 completed! Next category ('instrument') slid into Box 0 AND auto-swept the 2 waiting tray instruments!
  assert.equal(state.completedBoxes, 1);
  assert.equal(state.boxes[0].categoryId, 'instrument');
  assert.equal(state.boxes[0].collected, 2);
  assert.equal(res.autoSweptCount, 2);
  assert.equal(countEmptyActiveTraySlots(state), 5);

  // Undo restores before the 4th handbag collection cleanly
  const undone = applyUndo(state);
  assert.equal(undone.applied, true);
  assert.equal(undone.state.completedBoxes, 0);
  assert.equal(undone.state.boxes[0].categoryId, 'handbag');
  assert.equal(undone.state.boxes[0].collected, 3);
  assert.equal(countEmptyActiveTraySlots(undone.state), 3);
});

test('applyAutoFillBox, applyUnlockThirdBox, and applyUnlockTraySlot work cleanly and reach victory', () => {
  const stage = STAGES[0];
  let state = createRoomState(stage, 2026);

  // Unlock 3rd box -> loads 3rd category ('instrument')
  const unlockBoxRes = applyUnlockThirdBox(state);
  assert.equal(unlockBoxRes.applied, true);
  state = unlockBoxRes.state;
  assert.equal(state.boxes[2].locked, false);
  assert.equal(state.boxes[2].categoryId, 'instrument');

  // Unlock 6th tray slot
  const unlockTrayRes = applyUnlockTraySlot(state);
  assert.equal(unlockTrayRes.applied, true);
  state = unlockTrayRes.state;
  assert.equal(state.unlockedTraySlots, 6);

  // Hint finds an active-box item
  const hintUid = findHintItemUid(state);
  assert.ok(hintUid !== null);

  // Smart tap on a non-matching item places it into Holding Tray
  const snack = state.roomItems.find((i) => i.categoryId === 'snack')!;
  const tapSnack = smartTapItem(state, snack.uid, false);
  assert.equal(tapSnack.action, 'tray');
  state = tapSnack.state;

  // Auto-fill all remaining boxes until victory
  let safety = 20;
  let victory = false;
  while (safety-- > 0 && !victory) {
    const activeIdx = state.boxes.findIndex((b) => !b.locked && b.categoryId !== null);
    if (activeIdx === -1) break;
    const fill = applyAutoFillBox(state, activeIdx, true);
    assert.equal(fill.applied, true);
    state = fill.state;
    victory = fill.isVictory;
  }

  assert.equal(victory, true);
  assert.equal(state.roomItems.length, 0);
  assert.equal(state.completedBoxes, stage.categories.length);
  assert.equal(calculateStars(stage.threeStarSec, stage), 3);
});

test('box completion returns completedCategoryId, completedTarget, and exact autoSweptItems coordinates', () => {
  const stage = STAGES[0]; // 0: handbag (4), 1: thermos (5), 2: instrument (4)
  let state = createRoomState(stage, 999);

  // Place 2 instruments into tray slots 0 and 2
  const instruments = state.roomItems.filter((i) => i.categoryId === 'instrument');
  state = moveRoomItemToTray(state, instruments[0].uid, 0).state;
  state = moveRoomItemToTray(state, instruments[1].uid, 2).state;

  // Auto-fill Box 0 (handbag)
  const fill = applyAutoFillBox(state, 0, false);
  assert.equal(fill.applied, true);
  assert.equal(fill.completedCategoryId, 'handbag');
  assert.equal(fill.completedTarget, 4);
  assert.equal(fill.pulledItems.length, 4);
  assert.equal(fill.autoSweptItems.length, 2);
  assert.equal(fill.autoSweptItems[0].fromTrayIndex, 0);
  assert.equal(fill.autoSweptItems[0].targetBoxIndex, 0);
  assert.equal(fill.autoSweptItems[0].categoryId, 'instrument');
  assert.equal(fill.autoSweptItems[1].fromTrayIndex, 2);
  assert.equal(fill.autoSweptItems[1].targetBoxIndex, 0);
});

test('parabolic flight math arches cleanly above both endpoints and pops scale at apex', async () => {
  const { buildFlightTiming, computeParabolicFrame } = await import('./flight');
  const timing = buildFlightTiming(220, 620, 120, 110, 'to_box');
  assert.ok(timing.durationMs >= 280 && timing.durationMs <= 395);
  assert.ok(timing.arcHeight >= 76);

  const spec = {
    startX: 220,
    startY: 620,
    endX: 120,
    endY: 110,
    startRotation: -18,
    endRotation: 0,
    startScale: 1,
    endScale: 0.52,
    arcHeight: timing.arcHeight,
    peakScaleBoost: timing.peakScaleBoost,
  };

  const start = computeParabolicFrame(spec, 0);
  const apex = computeParabolicFrame(spec, 0.5);
  const end = computeParabolicFrame(spec, 1);

  assert.equal(start.x, 220);
  assert.equal(start.y, 620);
  assert.equal(end.x, 120);
  assert.equal(end.y, 110);
  // Apex must arc well above the linear midpoint (365) and pop larger than linear scale
  assert.ok(apex.y < 320, `Expected arched apex Y < 320, got ${apex.y}`);
  assert.ok(apex.scale > 1.0, `Expected apex scale pop > 1.0, got ${apex.scale}`);
  assert.ok(apex.shadowOffsetY > start.shadowOffsetY);
});
