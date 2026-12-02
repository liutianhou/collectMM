import type { ProgressSave } from './types';

const STORAGE_KEY = 'crazy_clutter_progress_v1';

const DEFAULT_PROGRESS: ProgressSave = {
  highestUnlockedStage: 1,
  bestScores: {},
  bestStars: {},
  muted: false,
};

export function loadProgress(): ProgressSave {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<ProgressSave>;
    return {
      highestUnlockedStage: Math.max(1, Number(parsed.highestUnlockedStage) || 1),
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: ProgressSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
