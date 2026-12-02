import { CATEGORIES } from './categories';
import type {
  AutoSweptItemEvent,
  CategoryId,
  ClutterItem,
  CollectActionResult,
  CollectionBoardState,
  CollectionSnapshot,
  RoomStageConfig,
  RoomTheme,
  StageCategorySpec,
  StorageBoxState,
} from './types';

export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface PileZone {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  weight: number;
}

const ROOM_ZONES: Record<RoomTheme, PileZone[]> = {
  living_room: [
    // Yellow sofa backrest & cushions (upper-right & center)
    { xMin: 30, xMax: 86, yMin: 16, yMax: 44, weight: 3.2 },
    // Wooden coffee table (mid-left)
    { xMin: 14, xMax: 56, yMin: 46, yMax: 66, weight: 2.4 },
    // Mint armchair & right side (mid-right)
    { xMin: 60, xMax: 88, yMin: 48, yMax: 78, weight: 2.1 },
    // Pale wooden floor foreground (bottom spread)
    { xMin: 14, xMax: 86, yMin: 68, yMax: 89, weight: 2.6 },
  ],
  bedroom: [
    // Cozy wide bed (upper-center & right)
    { xMin: 26, xMax: 86, yMin: 18, yMax: 54, weight: 3.6 },
    // Nightstand & vanity (left)
    { xMin: 12, xMax: 30, yMin: 34, yMax: 64, weight: 1.8 },
    // Bedroom rug & wooden floor (bottom)
    { xMin: 15, xMax: 86, yMin: 58, yMax: 88, weight: 3.0 },
  ],
  study: [
    // Wide study desk (upper area)
    { xMin: 14, xMax: 86, yMin: 18, yMax: 45, weight: 3.2 },
    // Rolling chair & beanbag (mid)
    { xMin: 18, xMax: 82, yMin: 46, yMax: 68, weight: 2.6 },
    // Floor pile (bottom)
    { xMin: 14, xMax: 86, yMin: 68, yMax: 89, weight: 2.6 },
  ],
  atelier: [
    // Long craft & cafe counter (upper-center)
    { xMin: 14, xMax: 86, yMin: 18, yMax: 48, weight: 3.4 },
    // Wooden stools & craft cart (mid)
    { xMin: 16, xMax: 84, yMin: 48, yMax: 68, weight: 2.5 },
    // Tiled studio floor (bottom)
    { xMin: 14, xMax: 86, yMin: 68, yMax: 89, weight: 2.5 },
  ],
  loft: [
    // Attic bench & shelving (upper)
    { xMin: 18, xMax: 84, yMin: 17, yMax: 45, weight: 3.0 },
    // Cozy attic carpet & crates (mid)
    { xMin: 14, xMax: 86, yMin: 46, yMax: 70, weight: 2.8 },
    // Warm timber floor foreground (bottom)
    { xMin: 14, xMax: 86, yMin: 70, yMax: 89, weight: 2.6 },
  ],
};

function pickZone(zones: PileZone[], rng: () => number): PileZone {
  const total = zones.reduce((s, z) => s + z.weight, 0);
  let r = rng() * total;
  for (const z of zones) {
    r -= z.weight;
    if (r <= 0) return z;
  }
  return zones[zones.length - 1];
}

function cloneStateForSnapshot(state: CollectionBoardState): CollectionSnapshot {
  return {
    roomItems: state.roomItems.map((it) => ({ ...it })),
    boxes: state.boxes.map((b) => ({ ...b })),
    boxQueue: state.boxQueue.map((q) => ({ ...q })),
    tray: state.tray.map((t) => (t ? { ...t } : null)),
    unlockedTraySlots: state.unlockedTraySlots,
    completedBoxes: state.completedBoxes,
    score: state.score,
    combo: state.combo,
    maxCombo: state.maxCombo,
  };
}

/**
 * Generates an organic, layered messy room board matching the reference screenshot:
 * - Box 0 & Box 1 active from start, Box 2 locked (unlockable via click or auto-unlocks after 2 completed boxes)
 * - Holding Tray starts with 5 active cream slots + 2 dark unlockable slots (7 total)
 * - Clutter items are piled organically across furniture & floor with depth z-ordering
 */
export function createRoomState(stage: RoomStageConfig, seed = Date.now()): CollectionBoardState {
  const rng = createRng(seed);
  const zones = ROOM_ZONES[stage.theme] ?? ROOM_ZONES.living_room;

  // Build all item instances across every category in the stage
  const rawItems: Array<{
    uid: string;
    categoryId: CategoryId;
    variantId: string;
    name: string;
    width: number;
    height: number;
    catOrder: number;
  }> = [];

  let uidSeq = 1;
  stage.categories.forEach((spec, catOrder) => {
    const def = CATEGORIES[spec.categoryId];
    const variants = shuffleArray(def.variants, rng);
    for (let i = 0; i < spec.count; i++) {
      const v = variants[i % variants.length];
      rawItems.push({
        uid: `s${stage.id}_${spec.categoryId}_${uidSeq++}`,
        categoryId: spec.categoryId,
        variantId: v.variantId,
        name: v.name,
        width: v.width,
        height: v.height,
        catOrder,
      });
    }
  });

  // Sort z-order organically while ensuring initial target categories aren't all buried at the bottom
  const shuffledRaw = shuffleArray(rawItems, rng);
  // Promote half of the first 2 categories slightly higher in the z-stack for immediate crisp flow
  const positioned: ClutterItem[] = [];
  const chosenPoints: Array<{ x: number; y: number }> = [];

  shuffledRaw.forEach((entry, idx) => {
    // Pick candidate positions with mild anti-clump scoring so items form a lush overlapping pile without stacking identically on 1 pixel
    let bestX = 50;
    let bestY = 50;
    let bestMinDist = -1;
    const attempts = 7;
    for (let a = 0; a < attempts; a++) {
      const zone = pickZone(zones, rng);
      const cx = zone.xMin + rng() * (zone.xMax - zone.xMin);
      const cy = zone.yMin + rng() * (zone.yMax - zone.yMin);
      let minDist = 999;
      for (const p of chosenPoints) {
        const d = Math.hypot(cx - p.x, (cy - p.y) * 1.15);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestX = cx;
        bestY = cy;
      }
    }
    chosenPoints.push({ x: bestX, y: bestY });

    // Natural zIndex biased by vertical y (lower items in foreground look naturally in front) + mild organic layering
    const baseZ = Math.round(bestY * 0.65) + idx;
    const priorityBoost = entry.catOrder < 2 && rng() < 0.65 ? 18 : 0;
    const rotation = Math.round((rng() * 2 - 1) * 24);

    positioned.push({
      uid: entry.uid,
      categoryId: entry.categoryId,
      variantId: entry.variantId,
      name: entry.name,
      x: Math.round(bestX * 10) / 10,
      y: Math.round(bestY * 10) / 10,
      rotation,
      zIndex: baseZ + priorityBoost,
      width: entry.width,
      height: entry.height,
    });
  });

  // Normalize zIndex sequentially 1..N for clean deterministic stacking
  positioned.sort((a, b) => a.zIndex - b.zIndex);
  positioned.forEach((item, i) => {
    item.zIndex = i + 1;
  });

  const queue = stage.categories.map((c) => ({ ...c }));
  const first = queue.shift() ?? null;
  const second = queue.shift() ?? null;

  const boxes: StorageBoxState[] = [
    {
      slotIndex: 0,
      locked: false,
      categoryId: first ? first.categoryId : null,
      collected: 0,
      target: first ? first.count : 0,
    },
    {
      slotIndex: 1,
      locked: false,
      categoryId: second ? second.categoryId : null,
      collected: 0,
      target: second ? second.count : 0,
    },
    {
      slotIndex: 2,
      locked: true,
      categoryId: null,
      collected: 0,
      target: 0,
    },
  ];

  const maxTraySlots = 7;
  const totalItems = positioned.length;

  return {
    stageId: stage.id,
    totalCategories: stage.categories.length,
    completedBoxes: 0,
    totalItems,
    collectedItems: 0,
    roomItems: positioned,
    boxes,
    boxQueue: queue,
    tray: Array.from({ length: maxTraySlots }, () => null),
    unlockedTraySlots: 5,
    maxTraySlots,
    score: 0,
    combo: 0,
    maxCombo: 0,
    history: [],
  };
}

export function findMatchingActiveBoxIndex(state: CollectionBoardState, categoryId: CategoryId): number {
  return state.boxes.findIndex(
    (b) => !b.locked && b.categoryId === categoryId && b.collected < b.target,
  );
}

export function countEmptyActiveTraySlots(state: CollectionBoardState): number {
  let empty = 0;
  for (let i = 0; i < state.unlockedTraySlots; i++) {
    if (state.tray[i] === null) empty++;
  }
  return empty;
}

export function calculateItemScore(combo: number, completedBox: boolean): number {
  const itemPts = 30 + Math.min(combo - 1, 8) * 10;
  return itemPts + (completedBox ? 120 : 0);
}

export function calculateStars(timeLeftSec: number, stage: RoomStageConfig): number {
  if (timeLeftSec >= stage.threeStarSec) return 3;
  if (timeLeftSec >= stage.twoStarSec) return 2;
  return 1;
}

/**
 * Checks if any unlocked Holding Tray items now match any open Storage Box and sweeps them in!
 * Also refills completed boxes from boxQueue in a loop until stable.
 */
function resolveQueueAndAutoSweep(
  boxes: StorageBoxState[],
  boxQueue: StageCategorySpec[],
  tray: Array<ClutterItem | null>,
  unlockedTraySlots: number,
  completedBoxesStart: number,
  collectedItemsStart: number,
): {
  completedBoxes: number;
  collectedItems: number;
  sweptCount: number;
  sweptItems: AutoSweptItemEvent[];
  extraCompletedCount: number;
} {
  let completedBoxes = completedBoxesStart;
  let collectedItems = collectedItemsStart;
  let sweptCount = 0;
  let extraCompletedCount = 0;
  const sweptItems: AutoSweptItemEvent[] = [];

  let progress = true;
  while (progress) {
    progress = false;

    // 1. Fill any unlocked empty boxes from queue
    for (const box of boxes) {
      if (!box.locked && box.categoryId === null && boxQueue.length > 0) {
        const next = boxQueue.shift()!;
        box.categoryId = next.categoryId;
        box.collected = 0;
        box.target = next.count;
        progress = true;
      }
    }

    // 2. Auto-sweep matching items from Holding Tray into active boxes!
    for (let tIdx = 0; tIdx < unlockedTraySlots; tIdx++) {
      const trayItem = tray[tIdx];
      if (!trayItem) continue;
      const box = boxes.find(
        (b) => !b.locked && b.categoryId === trayItem.categoryId && b.collected < b.target,
      );
      if (!box) continue;

      tray[tIdx] = null;
      box.collected += 1;
      collectedItems += 1;
      sweptCount += 1;
      sweptItems.push({
        item: { ...trayItem },
        fromTrayIndex: tIdx,
        targetBoxIndex: box.slotIndex,
        categoryId: trayItem.categoryId,
      });
      progress = true;

      if (box.collected >= box.target) {
        completedBoxes += 1;
        extraCompletedCount += 1;
        box.categoryId = null;
        box.collected = 0;
        box.target = 0;
        // Refill immediately in next iteration
      }
    }
  }

  return { completedBoxes, collectedItems, sweptCount, sweptItems, extraCompletedCount };
}

/**
 * Checks whether the player is genuinely stuck (all active tray slots full AND zero items in room match active boxes).
 */
export function isTrayFullDeadlock(state: CollectionBoardState): boolean {
  if (state.roomItems.length === 0) return false;
  if (countEmptyActiveTraySlots(state) > 0) return false;

  const activeCats = new Set(
    state.boxes.filter((b) => !b.locked && b.categoryId !== null).map((b) => b.categoryId!),
  );
  // If any room item matches an active box, the player can still collect it directly!
  const hasMatchInRoom = state.roomItems.some((item) => activeCats.has(item.categoryId));
  return !hasMatchInRoom;
}

/**
 * Collects a clutter item (from either the room pile OR the Holding Tray) into a matching Storage Box.
 */
export function collectItemToBox(
  state: CollectionBoardState,
  itemUid: string,
  preferredBoxIndex: number | null,
  comboActive: boolean,
): CollectActionResult {
  const roomIdx = state.roomItems.findIndex((i) => i.uid === itemUid);
  const trayIdx = roomIdx === -1 ? state.tray.findIndex((t) => t?.uid === itemUid) : -1;

  const item = roomIdx !== -1 ? state.roomItems[roomIdx] : trayIdx !== -1 ? state.tray[trayIdx] : null;
  if (!item) {
    return {
      changed: false,
      action: 'invalid',
      state,
      targetBoxIndex: null,
      targetTrayIndex: null,
      completedBoxIndex: null,
      completedCategoryId: null,
      completedTarget: 0,
      autoSweptCount: 0,
      autoSweptItems: [],
      pointsEarned: 0,
      isVictory: false,
      isTrayFullLock: false,
    };
  }

  let boxIndex = -1;
  if (preferredBoxIndex !== null) {
    const candidate = state.boxes[preferredBoxIndex];
    if (candidate && !candidate.locked && candidate.categoryId === item.categoryId && candidate.collected < candidate.target) {
      boxIndex = preferredBoxIndex;
    }
  } else {
    boxIndex = findMatchingActiveBoxIndex(state, item.categoryId);
  }

  if (boxIndex === -1) {
    return {
      changed: false,
      action: 'invalid',
      state,
      targetBoxIndex: null,
      targetTrayIndex: null,
      completedBoxIndex: null,
      completedCategoryId: null,
      completedTarget: 0,
      autoSweptCount: 0,
      autoSweptItems: [],
      pointsEarned: 0,
      isVictory: false,
      isTrayFullLock: false,
    };
  }

  const snapshot = cloneStateForSnapshot(state);
  const nextRoom = state.roomItems.map((it) => ({ ...it }));
  const nextTray = state.tray.map((t) => (t ? { ...t } : null));
  const nextBoxes = state.boxes.map((b) => ({ ...b }));
  const nextQueue = state.boxQueue.map((q) => ({ ...q }));

  if (roomIdx !== -1) {
    nextRoom.splice(roomIdx, 1);
  } else if (trayIdx !== -1) {
    nextTray[trayIdx] = null;
  }

  const targetBox = nextBoxes[boxIndex];
  targetBox.collected += 1;
  let collectedItems = state.collectedItems + 1;
  let completedBoxes = state.completedBoxes;
  let completedBoxIndex: number | null = null;
  let completedCategoryId: CategoryId | null = null;
  let completedTarget = 0;

  const combo = comboActive ? state.combo + 1 : 1;
  const maxCombo = Math.max(state.maxCombo, combo);

  if (targetBox.collected >= targetBox.target) {
    completedBoxIndex = boxIndex;
    completedCategoryId = targetBox.categoryId;
    completedTarget = targetBox.target;
    completedBoxes += 1;
    targetBox.categoryId = null;
    targetBox.collected = 0;
    targetBox.target = 0;
  }

  const sweep = resolveQueueAndAutoSweep(
    nextBoxes,
    nextQueue,
    nextTray,
    state.unlockedTraySlots,
    completedBoxes,
    collectedItems,
  );
  completedBoxes = sweep.completedBoxes;
  collectedItems = sweep.collectedItems;

  const pointsEarned =
    calculateItemScore(combo, completedBoxIndex !== null) +
    sweep.sweptCount * 35 +
    sweep.extraCompletedCount * 120;

  const nextState: CollectionBoardState = {
    ...state,
    roomItems: nextRoom,
    tray: nextTray,
    boxes: nextBoxes,
    boxQueue: nextQueue,
    completedBoxes,
    collectedItems,
    score: state.score + pointsEarned,
    combo,
    maxCombo,
    history: [...state.history.slice(-19), snapshot],
  };

  const isVictory = nextRoom.length === 0 && nextTray.every((t) => t === null);
  return {
    changed: true,
    action: 'box',
    state: nextState,
    targetBoxIndex: boxIndex,
    targetTrayIndex: null,
    completedBoxIndex,
    completedCategoryId,
    completedTarget,
    autoSweptCount: sweep.sweptCount,
    autoSweptItems: sweep.sweptItems,
    pointsEarned,
    isVictory,
    isTrayFullLock: !isVictory && isTrayFullDeadlock(nextState),
  };
}

/**
 * Places a room clutter item into an empty active Holding Tray slot (to uncover buried items underneath).
 */
export function moveRoomItemToTray(
  state: CollectionBoardState,
  itemUid: string,
  preferredSlotIndex: number | null = null,
): CollectActionResult {
  const roomIdx = state.roomItems.findIndex((i) => i.uid === itemUid);
  if (roomIdx === -1) {
    return {
      changed: false,
      action: 'invalid',
      state,
      targetBoxIndex: null,
      targetTrayIndex: null,
      completedBoxIndex: null,
      completedCategoryId: null,
      completedTarget: 0,
      autoSweptCount: 0,
      autoSweptItems: [],
      pointsEarned: 0,
      isVictory: false,
      isTrayFullLock: false,
    };
  }

  let targetSlot = -1;
  if (
    preferredSlotIndex !== null &&
    preferredSlotIndex >= 0 &&
    preferredSlotIndex < state.unlockedTraySlots &&
    state.tray[preferredSlotIndex] === null
  ) {
    targetSlot = preferredSlotIndex;
  } else {
    for (let i = 0; i < state.unlockedTraySlots; i++) {
      if (state.tray[i] === null) {
        targetSlot = i;
        break;
      }
    }
  }

  if (targetSlot === -1) {
    return {
      changed: false,
      action: 'tray_full',
      state,
      targetBoxIndex: null,
      targetTrayIndex: null,
      completedBoxIndex: null,
      completedCategoryId: null,
      completedTarget: 0,
      autoSweptCount: 0,
      autoSweptItems: [],
      pointsEarned: 0,
      isVictory: false,
      isTrayFullLock: isTrayFullDeadlock(state),
    };
  }

  const snapshot = cloneStateForSnapshot(state);
  const nextRoom = state.roomItems.map((it) => ({ ...it }));
  const nextTray = state.tray.map((t) => (t ? { ...t } : null));
  const [movedItem] = nextRoom.splice(roomIdx, 1);
  nextTray[targetSlot] = movedItem;

  const nextState: CollectionBoardState = {
    ...state,
    roomItems: nextRoom,
    tray: nextTray,
    history: [...state.history.slice(-19), snapshot],
  };

  return {
    changed: true,
    action: 'tray',
    state: nextState,
    targetBoxIndex: null,
    targetTrayIndex: targetSlot,
    completedBoxIndex: null,
    completedCategoryId: null,
    completedTarget: 0,
    autoSweptCount: 0,
    autoSweptItems: [],
    pointsEarned: 0,
    isVictory: false,
    isTrayFullLock: isTrayFullDeadlock(nextState),
  };
}

/**
 * Smart tap handler: if the room item matches an active Storage Box, collect straight into the box;
 * otherwise move it into the Holding Tray to clear the pile!
 */
export function smartTapItem(
  state: CollectionBoardState,
  itemUid: string,
  comboActive: boolean,
): CollectActionResult {
  const item = state.roomItems.find((i) => i.uid === itemUid) ?? state.tray.find((t) => t?.uid === itemUid);
  if (!item) {
    return {
      changed: false,
      action: 'invalid',
      state,
      targetBoxIndex: null,
      targetTrayIndex: null,
      completedBoxIndex: null,
      completedCategoryId: null,
      completedTarget: 0,
      autoSweptCount: 0,
      autoSweptItems: [],
      pointsEarned: 0,
      isVictory: false,
      isTrayFullLock: false,
    };
  }

  const matchingBox = findMatchingActiveBoxIndex(state, item.categoryId);
  if (matchingBox !== -1) {
    return collectItemToBox(state, itemUid, matchingBox, comboActive);
  }

  // Only room items can be placed into the Holding Tray
  const inRoom = state.roomItems.some((i) => i.uid === itemUid);
  if (inRoom) {
    return moveRoomItemToTray(state, itemUid, null);
  }

  return {
    changed: false,
    action: 'invalid',
    state,
    targetBoxIndex: null,
    targetTrayIndex: null,
    completedBoxIndex: null,
    completedCategoryId: null,
    completedTarget: 0,
    autoSweptCount: 0,
    autoSweptItems: [],
    pointsEarned: 0,
    isVictory: false,
    isTrayFullLock: false,
  };
}

/**
 * Auto-Fill ("装满") button on a Storage Box: pulls all remaining items of that box's category
 * from the Holding Tray and Room straight into the box and completes it!
 */
export function applyAutoFillBox(
  state: CollectionBoardState,
  boxIndex: number,
  comboActive: boolean,
): {
  applied: boolean;
  state: CollectionBoardState;
  pulledItems: ClutterItem[];
  completedCategoryId: CategoryId | null;
  completedTarget: number;
  autoSweptCount: number;
  autoSweptItems: AutoSweptItemEvent[];
  pointsEarned: number;
  isVictory: boolean;
} {
  const box = state.boxes[boxIndex];
  if (!box || box.locked || !box.categoryId || box.collected >= box.target) {
    return {
      applied: false,
      state,
      pulledItems: [],
      completedCategoryId: null,
      completedTarget: 0,
      autoSweptCount: 0,
      autoSweptItems: [],
      pointsEarned: 0,
      isVictory: false,
    };
  }

  const snapshot = cloneStateForSnapshot(state);
  const nextRoom = state.roomItems.map((it) => ({ ...it }));
  const nextTray = state.tray.map((t) => (t ? { ...t } : null));
  const nextBoxes = state.boxes.map((b) => ({ ...b }));
  const nextQueue = state.boxQueue.map((q) => ({ ...q }));

  const targetCat = box.categoryId;
  const completedTarget = box.target;
  const needed = box.target - box.collected;
  const pulledItems: ClutterItem[] = [];

  // Pull from tray first, then room
  for (let i = 0; i < state.unlockedTraySlots && pulledItems.length < needed; i++) {
    if (nextTray[i]?.categoryId === targetCat) {
      pulledItems.push(nextTray[i]!);
      nextTray[i] = null;
    }
  }
  for (let i = nextRoom.length - 1; i >= 0 && pulledItems.length < needed; i--) {
    if (nextRoom[i].categoryId === targetCat) {
      pulledItems.push(nextRoom[i]);
      nextRoom.splice(i, 1);
    }
  }

  const collectedNow = state.collectedItems + pulledItems.length;
  nextBoxes[boxIndex].categoryId = null;
  nextBoxes[boxIndex].collected = 0;
  nextBoxes[boxIndex].target = 0;

  const sweep = resolveQueueAndAutoSweep(
    nextBoxes,
    nextQueue,
    nextTray,
    state.unlockedTraySlots,
    state.completedBoxes + 1,
    collectedNow,
  );

  const combo = comboActive ? state.combo + 1 : 1;
  const maxCombo = Math.max(state.maxCombo, combo);
  const pointsEarned = 140 + pulledItems.length * 25 + sweep.sweptCount * 35 + sweep.extraCompletedCount * 120;

  const nextState: CollectionBoardState = {
    ...state,
    roomItems: nextRoom,
    tray: nextTray,
    boxes: nextBoxes,
    boxQueue: nextQueue,
    completedBoxes: sweep.completedBoxes,
    collectedItems: sweep.collectedItems,
    score: state.score + pointsEarned,
    combo,
    maxCombo,
    history: [...state.history.slice(-19), snapshot],
  };

  const isVictory = nextRoom.length === 0 && nextTray.every((t) => t === null);
  return {
    applied: true,
    state: nextState,
    pulledItems,
    completedCategoryId: targetCat,
    completedTarget,
    autoSweptCount: sweep.sweptCount,
    autoSweptItems: sweep.sweptItems,
    pointsEarned,
    isVictory,
  };
}

/**
 * Unlocks the 3rd Storage Box and immediately pulls the next category from queue + sweeps matching tray items.
 */
export function applyUnlockThirdBox(state: CollectionBoardState): {
  applied: boolean;
  state: CollectionBoardState;
  autoSweptCount: number;
  autoSweptItems: AutoSweptItemEvent[];
  isVictory: boolean;
} {
  const box = state.boxes[2];
  if (!box || !box.locked) {
    return { applied: false, state, autoSweptCount: 0, autoSweptItems: [], isVictory: false };
  }

  const snapshot = cloneStateForSnapshot(state);
  const nextBoxes = state.boxes.map((b) => ({ ...b }));
  const nextQueue = state.boxQueue.map((q) => ({ ...q }));
  const nextTray = state.tray.map((t) => (t ? { ...t } : null));

  nextBoxes[2].locked = false;

  const sweep = resolveQueueAndAutoSweep(
    nextBoxes,
    nextQueue,
    nextTray,
    state.unlockedTraySlots,
    state.completedBoxes,
    state.collectedItems,
  );

  const nextState: CollectionBoardState = {
    ...state,
    boxes: nextBoxes,
    boxQueue: nextQueue,
    tray: nextTray,
    completedBoxes: sweep.completedBoxes,
    collectedItems: sweep.collectedItems,
    score: state.score + sweep.sweptCount * 35 + sweep.extraCompletedCount * 120,
    history: [...state.history.slice(-19), snapshot],
  };

  const isVictory = nextState.roomItems.length === 0 && nextTray.every((t) => t === null);
  return {
    applied: true,
    state: nextState,
    autoSweptCount: sweep.sweptCount,
    autoSweptItems: sweep.sweptItems,
    isVictory,
  };
}

/**
 * Unlocks one dark Holding Tray slot (expanding from 5 -> 6 -> 7).
 */
export function applyUnlockTraySlot(state: CollectionBoardState): {
  applied: boolean;
  state: CollectionBoardState;
} {
  if (state.unlockedTraySlots >= state.maxTraySlots) {
    return { applied: false, state };
  }
  const snapshot = cloneStateForSnapshot(state);
  return {
    applied: true,
    state: {
      ...state,
      unlockedTraySlots: state.unlockedTraySlots + 1,
      history: [...state.history.slice(-19), snapshot],
    },
  };
}

/**
 * Undoes the most recent action cleanly.
 */
export function applyUndo(state: CollectionBoardState): { applied: boolean; state: CollectionBoardState } {
  if (state.history.length === 0) return { applied: false, state };
  const history = [...state.history];
  const last = history.pop()!;
  const collectedItems =
    state.totalItems - last.roomItems.length - last.tray.filter((t) => t !== null).length;

  return {
    applied: true,
    state: {
      ...state,
      roomItems: last.roomItems.map((it) => ({ ...it })),
      boxes: last.boxes.map((b) => ({ ...b })),
      boxQueue: last.boxQueue.map((q) => ({ ...q })),
      tray: last.tray.map((t) => (t ? { ...t } : null)),
      unlockedTraySlots: last.unlockedTraySlots,
      completedBoxes: last.completedBoxes,
      collectedItems,
      score: last.score,
      combo: last.combo,
      maxCombo: last.maxCombo,
      history,
    },
  };
}

/**
 * Finds the highest-zIndex item in the room matching any currently active Storage Box (for Hint glow).
 */
export function findHintItemUid(state: CollectionBoardState): string | null {
  const activeCats = new Set(
    state.boxes.filter((b) => !b.locked && b.categoryId !== null).map((b) => b.categoryId!),
  );
  // Check top-most matching item in room
  const matching = state.roomItems
    .filter((i) => activeCats.has(i.categoryId))
    .sort((a, b) => b.zIndex - a.zIndex);
  return matching[0]?.uid ?? null;
}
