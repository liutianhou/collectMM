import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, STAGES, getStageById, getStagesByChapter } from './stages';
import { CATEGORIES } from './categories';
import { createRoomState } from './engine';
import { createDefaultProgress } from './storage';
import {
  ACHIEVEMENT_DEFS,
  DAILY_LOGIN_REWARDS,
  DAILY_TASK_DEFS,
  canClaimDailyLogin,
  claimAchievement,
  claimDailyLogin,
  claimDailyTask,
  countClaimableRewards,
  ensureDailyState,
  getDailyTaskProgressValue,
  getNextLoginDay,
  isAchievementUnlocked,
  recordGameplayProgress,
} from './progression';

test('40 stages span 4 chapters of 10 unique rooms and all spawn cleanly', () => {
  assert.equal(STAGES.length, 40);
  assert.equal(CHAPTERS.length, 4);

  const validThemes = new Set(['living_room', 'bedroom', 'study', 'atelier', 'loft']);
  const titles = new Set<string>();

  for (let ch = 1; ch <= 4; ch++) {
    const chStages = getStagesByChapter(ch);
    assert.equal(chStages.length, 10, `Chapter ${ch} should contain exactly 10 stages`);
  }

  STAGES.forEach((stage, index) => {
    assert.equal(stage.id, index + 1);
    assert.equal(getStageById(stage.id).id, stage.id);
    assert.ok(validThemes.has(stage.theme), `Stage ${stage.id} has invalid theme ${stage.theme}`);
    assert.ok(stage.categories.length >= 6, `Stage ${stage.id} must have >= 6 categories`);
    assert.ok(stage.timeLimitSec > stage.threeStarSec && stage.threeStarSec > stage.twoStarSec);
    assert.ok(!titles.has(stage.title), `Duplicate stage title: ${stage.title}`);
    titles.add(stage.title);

    for (const spec of stage.categories) {
      assert.ok(CATEGORIES[spec.categoryId], `Unknown category ${spec.categoryId} in stage ${stage.id}`);
      assert.ok(spec.count >= 3 && spec.count <= 6);
    }

    const state = createRoomState(stage, 1000 + stage.id);
    const totalExpected = stage.categories.reduce((sum, c) => sum + c.count, 0);
    assert.equal(state.roomItems.length, totalExpected);
    assert.equal(state.totalItems, totalExpected);
  });
});

test('daily login rewards enforce once-per-day claims, award coins and bonus tools, and cycle cleanly after day 7', () => {
  let prog = createDefaultProgress('2026-12-01');
  assert.equal(canClaimDailyLogin(prog, '2026-12-01'), true);
  assert.equal(getNextLoginDay(prog, '2026-12-01'), 1);

  // Day 1 claim
  const day1 = claimDailyLogin(prog, '2026-12-01');
  assert.equal(day1.claimed, true);
  assert.equal(day1.day, 1);
  assert.equal(day1.progress.coins, DAILY_LOGIN_REWARDS[0].reward.coins);
  assert.equal(day1.progress.bonusTools.hint, DAILY_LOGIN_REWARDS[0].reward.hint);
  assert.equal(day1.progress.lifetimeStats.totalLoginDays, 1);
  assert.equal(canClaimDailyLogin(day1.progress, '2026-12-01'), false);

  // Same-day duplicate claim rejected
  const dup = claimDailyLogin(day1.progress, '2026-12-01');
  assert.equal(dup.claimed, false);
  assert.equal(dup.progress.coins, day1.progress.coins);

  // Claim days 2..7 on consecutive dates
  prog = day1.progress;
  for (let d = 2; d <= 7; d++) {
    const dateKey = `2026-12-0${d}`;
    assert.equal(getNextLoginDay(prog, dateKey), d);
    const res = claimDailyLogin(prog, dateKey);
    assert.equal(res.claimed, true);
    assert.equal(res.day, d);
    prog = res.progress;
  }
  assert.equal(prog.dailyLogin.cycleCount, 7);
  assert.equal(prog.lifetimeStats.totalLoginDays, 7);

  // Day 8 wraps cleanly back to Day 1
  const day8 = claimDailyLogin(prog, '2026-12-08');
  assert.equal(day8.claimed, true);
  assert.equal(day8.day, 1);
  assert.equal(day8.progress.dailyLogin.cycleCount, 1);
  assert.equal(day8.progress.lifetimeStats.totalLoginDays, 8);
});

test('daily tasks accumulate from gameplay, prevent double-claim, and reset on a new date while preserving lifetime stats', () => {
  let prog = createDefaultProgress('2026-12-01');

  const r1 = recordGameplayProgress(
    prog,
    { itemsCollected: 15, boxesCompleted: 3, combo: 6, stageClearedId: 1, starsEarned: 3, toolsUsed: 1 },
    '2026-12-01',
  );
  prog = r1.progress;

  // All 5 daily tasks should now be complete and claimable
  for (const task of DAILY_TASK_DEFS) {
    assert.ok(
      getDailyTaskProgressValue(prog, task.id, '2026-12-01') >= task.target,
      `Expected daily task ${task.id} to reach target`,
    );
  }
  const countsBefore = countClaimableRewards(prog, '2026-12-01');
  assert.equal(countsBefore.login, 1);
  assert.equal(countsBefore.tasks, 5);

  const coinsBefore = prog.coins;
  const claimRes = claimDailyTask(prog, 'daily_collect_15', '2026-12-01');
  assert.equal(claimRes.claimed, true);
  assert.equal(claimRes.progress.coins, coinsBefore + 80);
  prog = claimRes.progress;

  // Double-claim rejected
  const dup = claimDailyTask(prog, 'daily_collect_15', '2026-12-01');
  assert.equal(dup.claimed, false);

  // Rollover to next day resets daily task progress & claims, but keeps lifetime stats
  const nextDay = ensureDailyState(prog, '2026-12-02');
  assert.equal(getDailyTaskProgressValue(nextDay, 'daily_collect_15', '2026-12-02'), 0);
  assert.equal(nextDay.dailyTasks.claimedIds.length, 0);
  assert.equal(nextDay.lifetimeStats.totalItemsCollected, 15);
  assert.equal(nextDay.lifetimeStats.totalStagesCleared, 1);
});

test('achievements unlock exactly once on threshold crossing and grant coins and tools when claimed', () => {
  let prog = createDefaultProgress('2026-12-01');
  const firstClearDef = ACHIEVEMENT_DEFS.find((a) => a.id === 'ach_first_clear')!;

  assert.equal(isAchievementUnlocked(prog, firstClearDef), false);
  const premature = claimAchievement(prog, 'ach_first_clear');
  assert.equal(premature.claimed, false);

  const rec1 = recordGameplayProgress(
    prog,
    { itemsCollected: 50, boxesCompleted: 15, combo: 8, autoSweeps: 5, stageClearedId: 10, starsEarned: 3 },
    '2026-12-01',
  );
  prog = rec1.progress;

  const unlockedIds = new Set(rec1.newlyUnlockedAchievements.map((a) => a.id));
  assert.ok(unlockedIds.has('ach_first_clear'));
  assert.ok(unlockedIds.has('ach_items_50'));
  assert.ok(unlockedIds.has('ach_boxes_15'));
  assert.ok(unlockedIds.has('ach_combo_8'));
  assert.ok(unlockedIds.has('ach_sweep_5'));
  assert.ok(unlockedIds.has('ach_ch1_clear'));

  // Subsequent progress does not re-emit already unlocked achievements
  const rec2 = recordGameplayProgress(prog, { itemsCollected: 10 }, '2026-12-01');
  assert.equal(rec2.newlyUnlockedAchievements.length, 0);
  prog = rec2.progress;

  // Claiming achievement grants reward once
  const claimed = claimAchievement(prog, 'ach_ch1_clear');
  assert.equal(claimed.claimed, true);
  assert.equal(claimed.progress.coins, 350);
  assert.equal(claimed.progress.bonusTools.autoFill, 2);

  const dup = claimAchievement(claimed.progress, 'ach_ch1_clear');
  assert.equal(dup.claimed, false);
});
