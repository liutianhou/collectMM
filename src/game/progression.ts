import type {
  LifetimeStats,
  ProgressSave,
  RewardPayload,
} from './types';

export interface DailyLoginDayDef {
  day: number;
  label: string;
  reward: RewardPayload;
  rewardText: string;
}

export interface DailyTaskDef {
  id: string;
  title: string;
  target: number;
  reward: RewardPayload;
  rewardText: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  statKey: keyof LifetimeStats;
  reward: RewardPayload;
  rewardText: string;
}

export const DAILY_LOGIN_REWARDS: DailyLoginDayDef[] = [
  { day: 1, label: '第1天', reward: { coins: 80, hint: 1 }, rewardText: '80金币 + 提示×1' },
  { day: 2, label: '第2天', reward: { coins: 100, undo: 1 }, rewardText: '100金币 + 撤回×1' },
  { day: 3, label: '第3天', reward: { coins: 150, autoFill: 1 }, rewardText: '150金币 + 装满×1' },
  { day: 4, label: '第4天', reward: { coins: 160, hint: 2 }, rewardText: '160金币 + 提示×2' },
  { day: 5, label: '第5天', reward: { coins: 200, undo: 2 }, rewardText: '200金币 + 撤回×2' },
  { day: 6, label: '第6天', reward: { coins: 240, autoFill: 1, hint: 1 }, rewardText: '240金币 + 装满×1' },
  { day: 7, label: '第7天', reward: { coins: 500, autoFill: 2, undo: 2, hint: 2 }, rewardText: '500金币 + 全套道具×2' },
];

export const DAILY_TASK_DEFS: DailyTaskDef[] = [
  { id: 'daily_collect_15', title: '收纳 15 件杂物', target: 15, reward: { coins: 80, hint: 1 }, rewardText: '80金币 + 提示×1' },
  { id: 'daily_boxes_3', title: '封箱装满 3 个收纳箱', target: 3, reward: { coins: 120, undo: 1 }, rewardText: '120金币 + 撤回×1' },
  { id: 'daily_combo_5', title: '单次达成 5 连击', target: 5, reward: { coins: 100, autoFill: 1 }, rewardText: '100金币 + 装满×1' },
  { id: 'daily_clear_1', title: '成功通关 1 个房间', target: 1, reward: { coins: 150, autoFill: 1 }, rewardText: '150金币 + 装满×1' },
  { id: 'daily_tool_1', title: '使用任意辅助道具 1 次', target: 1, reward: { coins: 60, hint: 1 }, rewardText: '60金币 + 提示×1' },
];

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'ach_first_clear', title: '初试身手', description: '首次成功整理完任意 1 个房间', target: 1, statKey: 'totalStagesCleared', reward: { coins: 100, hint: 1 }, rewardText: '100金币 + 提示×1' },
  { id: 'ach_items_50', title: '杂物克星', description: '累计收纳 50 件杂物进箱', target: 50, statKey: 'totalItemsCollected', reward: { coins: 120, undo: 1 }, rewardText: '120金币 + 撤回×1' },
  { id: 'ach_items_200', title: '极速整理家', description: '累计收纳 200 件杂物进箱', target: 200, statKey: 'totalItemsCollected', reward: { coins: 260, autoFill: 1 }, rewardText: '260金币 + 装满×1' },
  { id: 'ach_boxes_15', title: '封箱高手', description: '累计集齐封箱 15 个收纳箱', target: 15, statKey: 'totalBoxesCompleted', reward: { coins: 180, autoFill: 1 }, rewardText: '180金币 + 装满×1' },
  { id: 'ach_combo_8', title: '丝滑连击', description: '单局最高达成 8 连击', target: 8, statKey: 'highestCombo', reward: { coins: 150, hint: 1 }, rewardText: '150金币 + 提示×1' },
  { id: 'ach_stars_3', title: '三星收藏家', description: '累计获得 3 次三星评价', target: 3, statKey: 'totalThreeStars', reward: { coins: 220, autoFill: 1 }, rewardText: '220金币 + 装满×1' },
  { id: 'ach_sweep_5', title: '暂存调度师', description: '累计触发 5 次暂存格自动飞入', target: 5, statKey: 'totalAutoSweeps', reward: { coins: 120, undo: 1 }, rewardText: '120金币 + 撤回×1' },
  { id: 'ach_ch1_clear', title: '小屋焕新', description: '通关第 10 关，完成温馨小屋章节', target: 10, statKey: 'maxStageCleared', reward: { coins: 350, autoFill: 2 }, rewardText: '350金币 + 装满×2' },
  { id: 'ach_stage_25', title: '都市收纳师', description: '通关第 25 关，成为进阶收纳专家', target: 25, statKey: 'maxStageCleared', reward: { coins: 500, autoFill: 2, hint: 2 }, rewardText: '500金币 + 装满×2' },
  { id: 'ach_all_40', title: '收纳之王', description: '通关全部 40 关，加冕终极整理大师', target: 40, statKey: 'maxStageCleared', reward: { coins: 1200, autoFill: 3, undo: 3, hint: 3 }, rewardText: '1200金币 + 全套×3' },
];

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultLifetimeStats(): LifetimeStats {
  return {
    totalItemsCollected: 0,
    totalBoxesCompleted: 0,
    totalStagesCleared: 0,
    totalThreeStars: 0,
    highestCombo: 0,
    totalAutoSweeps: 0,
    totalToolsUsed: 0,
    totalLoginDays: 0,
    maxStageCleared: 0,
  };
}

export function ensureDailyState(progress: ProgressSave, todayKey = getTodayDateKey()): ProgressSave {
  if (progress.dailyTasks.dateKey === todayKey) {
    return progress;
  }
  return {
    ...progress,
    dailyTasks: {
      dateKey: todayKey,
      progress: {},
      claimedIds: [],
    },
  };
}

export function applyRewardPayload(progress: ProgressSave, reward: RewardPayload): ProgressSave {
  return {
    ...progress,
    coins: progress.coins + reward.coins,
    bonusTools: {
      autoFill: progress.bonusTools.autoFill + (reward.autoFill ?? 0),
      undo: progress.bonusTools.undo + (reward.undo ?? 0),
      hint: progress.bonusTools.hint + (reward.hint ?? 0),
    },
  };
}

export function canClaimDailyLogin(progress: ProgressSave, todayKey = getTodayDateKey()): boolean {
  return progress.dailyLogin.lastClaimDate !== todayKey;
}

/** Returns which 1-based day (1..7) is currently active/next to claim */
export function getNextLoginDay(progress: ProgressSave, todayKey = getTodayDateKey()): number {
  const claimedToday = progress.dailyLogin.lastClaimDate === todayKey;
  if (claimedToday) {
    return Math.max(1, Math.min(7, progress.dailyLogin.cycleCount || 1));
  }
  return (progress.dailyLogin.cycleCount % 7) + 1;
}

export function claimDailyLogin(
  progress: ProgressSave,
  todayKey = getTodayDateKey(),
): { claimed: boolean; day: number; reward: RewardPayload | null; progress: ProgressSave } {
  const synced = ensureDailyState(progress, todayKey);
  if (!canClaimDailyLogin(synced, todayKey)) {
    return { claimed: false, day: getNextLoginDay(synced, todayKey), reward: null, progress: synced };
  }

  const nextDay = (synced.dailyLogin.cycleCount % 7) + 1;
  const def = DAILY_LOGIN_REWARDS[nextDay - 1] ?? DAILY_LOGIN_REWARDS[0];
  const rewarded = applyRewardPayload(synced, def.reward);

  const updated: ProgressSave = {
    ...rewarded,
    dailyLogin: {
      cycleCount: nextDay,
      lastClaimDate: todayKey,
    },
    lifetimeStats: {
      ...rewarded.lifetimeStats,
      totalLoginDays: rewarded.lifetimeStats.totalLoginDays + 1,
    },
  };

  return { claimed: true, day: nextDay, reward: def.reward, progress: updated };
}

export function getDailyTaskProgressValue(progress: ProgressSave, taskId: string, todayKey = getTodayDateKey()): number {
  if (progress.dailyTasks.dateKey !== todayKey) return 0;
  return progress.dailyTasks.progress[taskId] ?? 0;
}

export function claimDailyTask(
  progress: ProgressSave,
  taskId: string,
  todayKey = getTodayDateKey(),
): { claimed: boolean; reward: RewardPayload | null; progress: ProgressSave } {
  const synced = ensureDailyState(progress, todayKey);
  const def = DAILY_TASK_DEFS.find((t) => t.id === taskId);
  if (!def) return { claimed: false, reward: null, progress: synced };

  const curVal = synced.dailyTasks.progress[taskId] ?? 0;
  if (curVal < def.target || synced.dailyTasks.claimedIds.includes(taskId)) {
    return { claimed: false, reward: null, progress: synced };
  }

  const rewarded = applyRewardPayload(synced, def.reward);
  const updated: ProgressSave = {
    ...rewarded,
    dailyTasks: {
      ...rewarded.dailyTasks,
      claimedIds: [...rewarded.dailyTasks.claimedIds, taskId],
    },
  };

  return { claimed: true, reward: def.reward, progress: updated };
}

export function isAchievementUnlocked(progress: ProgressSave, def: AchievementDef): boolean {
  return progress.lifetimeStats[def.statKey] >= def.target;
}

export function claimAchievement(
  progress: ProgressSave,
  achievementId: string,
): { claimed: boolean; reward: RewardPayload | null; progress: ProgressSave } {
  const def = ACHIEVEMENT_DEFS.find((a) => a.id === achievementId);
  if (!def) return { claimed: false, reward: null, progress };
  if (!isAchievementUnlocked(progress, def) || progress.claimedAchievementIds.includes(achievementId)) {
    return { claimed: false, reward: null, progress };
  }

  const rewarded = applyRewardPayload(progress, def.reward);
  const updated: ProgressSave = {
    ...rewarded,
    claimedAchievementIds: [...rewarded.claimedAchievementIds, achievementId],
  };

  return { claimed: true, reward: def.reward, progress: updated };
}

export interface GameplayProgressDelta {
  itemsCollected?: number;
  boxesCompleted?: number;
  combo?: number;
  autoSweeps?: number;
  toolsUsed?: number;
  stageClearedId?: number;
  starsEarned?: number;
}

/**
 * Updates lifetime stats and today's daily tasks from live gameplay events,
 * and returns any newly reached achievement definitions for celebration toasts.
 */
export function recordGameplayProgress(
  progress: ProgressSave,
  delta: GameplayProgressDelta,
  todayKey = getTodayDateKey(),
): { progress: ProgressSave; newlyUnlockedAchievements: AchievementDef[] } {
  const synced = ensureDailyState(progress, todayKey);
  const prevStats = synced.lifetimeStats;

  const nextStats: LifetimeStats = {
    totalItemsCollected: prevStats.totalItemsCollected + (delta.itemsCollected ?? 0),
    totalBoxesCompleted: prevStats.totalBoxesCompleted + (delta.boxesCompleted ?? 0),
    totalStagesCleared: prevStats.totalStagesCleared + (delta.stageClearedId ? 1 : 0),
    totalThreeStars: prevStats.totalThreeStars + (delta.starsEarned === 3 ? 1 : 0),
    highestCombo: Math.max(prevStats.highestCombo, delta.combo ?? 0),
    totalAutoSweeps: prevStats.totalAutoSweeps + (delta.autoSweeps ?? 0),
    totalToolsUsed: prevStats.totalToolsUsed + (delta.toolsUsed ?? 0),
    totalLoginDays: prevStats.totalLoginDays,
    maxStageCleared: Math.max(prevStats.maxStageCleared, delta.stageClearedId ?? 0),
  };

  const prevTaskProg = synced.dailyTasks.progress;
  const nextTaskProg: Record<string, number> = {
    ...prevTaskProg,
    daily_collect_15: (prevTaskProg.daily_collect_15 ?? 0) + (delta.itemsCollected ?? 0),
    daily_boxes_3: (prevTaskProg.daily_boxes_3 ?? 0) + (delta.boxesCompleted ?? 0),
    daily_combo_5: Math.max(prevTaskProg.daily_combo_5 ?? 0, delta.combo ?? 0),
    daily_clear_1: (prevTaskProg.daily_clear_1 ?? 0) + (delta.stageClearedId ? 1 : 0),
    daily_tool_1: (prevTaskProg.daily_tool_1 ?? 0) + (delta.toolsUsed ?? 0),
  };

  const updated: ProgressSave = {
    ...synced,
    lifetimeStats: nextStats,
    dailyTasks: {
      ...synced.dailyTasks,
      progress: nextTaskProg,
    },
  };

  const newlyUnlockedAchievements = ACHIEVEMENT_DEFS.filter(
    (def) => prevStats[def.statKey] < def.target && nextStats[def.statKey] >= def.target,
  );

  return { progress: updated, newlyUnlockedAchievements };
}

export function countClaimableRewards(
  progress: ProgressSave,
  todayKey = getTodayDateKey(),
): { login: number; tasks: number; achievements: number; total: number } {
  const synced = ensureDailyState(progress, todayKey);
  const login = canClaimDailyLogin(synced, todayKey) ? 1 : 0;

  let tasks = 0;
  for (const def of DAILY_TASK_DEFS) {
    const val = synced.dailyTasks.progress[def.id] ?? 0;
    if (val >= def.target && !synced.dailyTasks.claimedIds.includes(def.id)) {
      tasks++;
    }
  }

  let achievements = 0;
  for (const def of ACHIEVEMENT_DEFS) {
    if (isAchievementUnlocked(synced, def) && !synced.claimedAchievementIds.includes(def.id)) {
      achievements++;
    }
  }

  return { login, tasks, achievements, total: login + tasks + achievements };
}
