export type MaterialType =
  | 'fabric'
  | 'metal'
  | 'glass'
  | 'plush'
  | 'instrument'
  | 'keys'
  | 'paper'
  | 'plastic';

export type CategoryId =
  | 'handbag'
  | 'thermos'
  | 'drink'
  | 'plush'
  | 'instrument'
  | 'glasses'
  | 'keys'
  | 'snack'
  | 'book'
  | 'clothes'
  | 'tech';

export interface ItemVariantDef {
  variantId: string;
  categoryId: CategoryId;
  name: string;
  width: number;
  height: number;
}

export interface CategoryDef {
  id: CategoryId;
  label: string;
  material: MaterialType;
  accentColor: string;
  variants: ItemVariantDef[];
}

export interface ClutterItem {
  uid: string;
  categoryId: CategoryId;
  variantId: string;
  name: string;
  /** Normalized room coordinates (0..100%) inside the messy room playfield */
  x: number;
  y: number;
  rotation: number;
  zIndex: number;
  width: number;
  height: number;
}

export interface StorageBoxState {
  slotIndex: number;
  locked: boolean;
  categoryId: CategoryId | null;
  collected: number;
  target: number;
}

export type RoomTheme = 'living_room' | 'bedroom' | 'study' | 'atelier' | 'loft';

export interface StageCategorySpec {
  categoryId: CategoryId;
  count: number;
}

export interface RoomStageConfig {
  id: number;
  chapter: number;
  chapterTitle: string;
  title: string;
  subtitle: string;
  theme: RoomTheme;
  categories: StageCategorySpec[];
  timeLimitSec: number;
  threeStarSec: number;
  twoStarSec: number;
}

export interface CollectionSnapshot {
  roomItems: ClutterItem[];
  boxes: StorageBoxState[];
  boxQueue: StageCategorySpec[];
  tray: Array<ClutterItem | null>;
  unlockedTraySlots: number;
  completedBoxes: number;
  score: number;
  combo: number;
  maxCombo: number;
}

export interface CollectionBoardState {
  stageId: number;
  totalCategories: number;
  completedBoxes: number;
  totalItems: number;
  collectedItems: number;
  roomItems: ClutterItem[];
  boxes: StorageBoxState[];
  boxQueue: StageCategorySpec[];
  tray: Array<ClutterItem | null>;
  unlockedTraySlots: number;
  maxTraySlots: number;
  score: number;
  combo: number;
  maxCombo: number;
  history: CollectionSnapshot[];
}

export interface AutoSweptItemEvent {
  item: ClutterItem;
  fromTrayIndex: number;
  targetBoxIndex: number;
  categoryId: CategoryId;
}

export interface CollectActionResult {
  changed: boolean;
  action: 'box' | 'tray' | 'invalid' | 'tray_full';
  state: CollectionBoardState;
  targetBoxIndex: number | null;
  targetTrayIndex: number | null;
  completedBoxIndex: number | null;
  completedCategoryId: CategoryId | null;
  completedTarget: number;
  autoSweptCount: number;
  autoSweptItems: AutoSweptItemEvent[];
  pointsEarned: number;
  isVictory: boolean;
  isTrayFullLock: boolean;
}

export interface ToolCharges {
  autoFill: number;
  unlockBox: number;
  unlockTray: number;
  undo: number;
  hint: number;
}

export interface BonusToolInventory {
  autoFill: number;
  undo: number;
  hint: number;
}

export interface RewardPayload {
  coins: number;
  autoFill?: number;
  undo?: number;
  hint?: number;
}

export interface LifetimeStats {
  totalItemsCollected: number;
  totalBoxesCompleted: number;
  totalStagesCleared: number;
  totalThreeStars: number;
  highestCombo: number;
  totalAutoSweeps: number;
  totalToolsUsed: number;
  totalLoginDays: number;
  maxStageCleared: number;
}

export interface DailyLoginState {
  /** Number of days claimed in current 7-day cycle (0..7) */
  cycleCount: number;
  /** YYYY-MM-DD of the most recent claim, or null */
  lastClaimDate: string | null;
}

export interface DailyTaskProgress {
  dateKey: string;
  progress: Record<string, number>;
  claimedIds: string[];
}

export type GamePhase = 'title' | 'loading' | 'playing' | 'paused' | 'gameover';
export type GameOutcome = 'victory' | 'defeat' | null;

export interface RunSummary {
  outcome: 'victory' | 'defeat';
  defeatReason?: 'time' | 'tray_full';
  stageId: number;
  stageTitle: string;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  stars: number;
  coinsEarned: number;
  completedBoxes: number;
  totalCategories: number;
  collectedItems: number;
  totalItems: number;
  elapsedSec: number;
  maxCombo: number;
}

export interface ProgressSave {
  highestUnlockedStage: number;
  bestScores: Record<number, number>;
  bestStars: Record<number, number>;
  muted: boolean;
  tutorialCompleted: boolean;
  coins: number;
  bonusTools: BonusToolInventory;
  lifetimeStats: LifetimeStats;
  dailyLogin: DailyLoginState;
  dailyTasks: DailyTaskProgress;
  claimedAchievementIds: string[];
}
