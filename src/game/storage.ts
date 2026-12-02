import { createDefaultLifetimeStats, ensureDailyState, getTodayDateKey } from './progression';
import type { ProgressSave } from './types';

const STORAGE_KEY = 'crazy_clutter_progress_v1';

export function createDefaultProgress(todayKey = getTodayDateKey()): ProgressSave {
  return {
    highestUnlockedStage: 1,
    bestScores: {},
    bestStars: {},
    muted: false,
    tutorialCompleted: false,
    coins: 0,
    bonusTools: {
      autoFill: 0,
      undo: 0,
      hint: 0,
    },
    lifetimeStats: createDefaultLifetimeStats(),
    dailyLogin: {
      cycleCount: 0,
      lastClaimDate: null,
    },
    dailyTasks: {
      dateKey: todayKey,
      progress: {},
      claimedIds: [],
    },
    claimedAchievementIds: [],
  };
}

export function loadProgress(todayKey = getTodayDateKey()): ProgressSave {
  const defaults = createDefaultProgress(todayKey);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ProgressSave>;
    const merged: ProgressSave = {
      highestUnlockedStage: Math.max(1, Number(parsed.highestUnlockedStage) || 1),
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      muted: Boolean(parsed.muted),
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
      coins: Math.max(0, Number(parsed.coins) || 0),
      bonusTools: {
        autoFill: Math.max(0, Number(parsed.bonusTools?.autoFill) || 0),
        undo: Math.max(0, Number(parsed.bonusTools?.undo) || 0),
        hint: Math.max(0, Number(parsed.bonusTools?.hint) || 0),
      },
      lifetimeStats: {
        ...defaults.lifetimeStats,
        ...(parsed.lifetimeStats && typeof parsed.lifetimeStats === 'object' ? parsed.lifetimeStats : {}),
      },
      dailyLogin: {
        cycleCount: Math.max(0, Number(parsed.dailyLogin?.cycleCount) || 0),
        lastClaimDate: typeof parsed.dailyLogin?.lastClaimDate === 'string' ? parsed.dailyLogin.lastClaimDate : null,
      },
      dailyTasks:
        parsed.dailyTasks && typeof parsed.dailyTasks === 'object' && typeof parsed.dailyTasks.dateKey === 'string'
          ? {
              dateKey: parsed.dailyTasks.dateKey,
              progress:
                parsed.dailyTasks.progress && typeof parsed.dailyTasks.progress === 'object'
                  ? parsed.dailyTasks.progress
                  : {},
              claimedIds: Array.isArray(parsed.dailyTasks.claimedIds) ? parsed.dailyTasks.claimedIds : [],
            }
          : defaults.dailyTasks,
      claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds) ? parsed.claimedAchievementIds : [],
    };
    return ensureDailyState(merged, todayKey);
  } catch {
    return defaults;
  }
}

export function saveProgress(progress: ProgressSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
