import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Settings,
  Volume2,
  VolumeX,
  Undo2,
  Lightbulb,
  Lock,
  Plus,
  Sparkles,
  Flame,
  Clock,
  RotateCcw,
  Check,
} from 'lucide-react';
import { CATEGORIES } from '../game/categories';
import { soundEngine } from '../game/audio';
import { buildFlightTiming } from '../game/flight';
import { triggerHaptic } from '../game/haptics';
import type {
  CategoryId,
  ClutterItem,
  CollectionBoardState,
  RoomStageConfig,
  ToolCharges,
} from '../game/types';
import { ClutterArtwork } from './ClutterArtwork';
import { RoomBackdrop } from './RoomBackdrop';
import { FlyingItemsLayer, type ActiveFlight, type FlightKind } from './FlyingItemsLayer';

export interface RectSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
  rotation?: number;
}

export interface BoxBurstEffect {
  id: number;
  boxIndex: number;
  points: number;
  combo: number;
  completed: boolean;
}

export type BoxVisualPhase = 'incoming_final' | 'sealing' | 'exiting' | 'entering';

export interface BoxVisualOverride {
  id: number;
  boxIndex: number;
  phase: BoxVisualPhase;
  categoryId: CategoryId | null;
  collected: number;
  target: number;
}

export interface LaunchFlightParams {
  item: ClutterItem;
  fromRect: RectSnapshot;
  dest:
    | { type: 'box'; boxIndex: number }
    | { type: 'tray'; slotIndex: number }
    | { type: 'rect'; rect: RectSnapshot };
  kind: FlightKind;
  delayMs?: number;
  onBeforeLaunch?: () => void;
  onArrive?: () => void;
}

export interface CollectionStageHandle {
  getItemRect: (uid: string) => RectSnapshot | null;
  getTraySlotRect: (slotIndex: number) => RectSnapshot | null;
  getBoxRimRect: (boxIndex: number) => RectSnapshot | null;
  launchFlight: (params: LaunchFlightParams) => void;
  clearFlights: () => void;
}

interface CollectionStageProps {
  stage: RoomStageConfig;
  board: CollectionBoardState;
  tools: ToolCharges;
  timeLeftSec: number;
  comboProgressRef: React.RefObject<HTMLDivElement | null>;
  muted: boolean;
  disabled: boolean;
  hintItemUid: string | null;
  boxBursts: BoxBurstEffect[];
  boxVisuals: Record<number, BoxVisualOverride | undefined>;
  pendingBoxArrivals: Record<number, number>;
  hiddenTrayUids: Record<string, boolean>;
  ghostTrayItems: Record<number, ClutterItem | undefined>;
  recentTraySlot: number | null;
  toastMessage: string | null;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onUndo: () => void;
  onHint: () => void;
  onAutoFillBox: (boxIndex: number) => void;
  onUnlockBox: () => void;
  onUnlockTraySlot: () => void;
  onCollectToBox: (itemUid: string, boxIndex: number, fromRect: RectSnapshot | null, fromDrag: boolean) => void;
  onMoveToTray: (itemUid: string, slotIndex: number | null, fromRect: RectSnapshot | null, fromDrag: boolean) => void;
  onSmartTap: (itemUid: string, fromRect: RectSnapshot | null) => void;
}

interface DragOrigin {
  item: ClutterItem;
  source: 'room' | 'tray';
  trayIndex: number | null;
  startX: number;
  startY: number;
  pointerId: number;
  isTouch: boolean;
  hasMoved: boolean;
  width: number;
  height: number;
  homeRect: RectSnapshot;
}

type HoverTarget =
  | { type: 'box'; boxIndex: number; matches: boolean }
  | { type: 'tray'; slotIndex: number }
  | null;

const SPARKLES_SMALL = [
  { tx: '-34px', ty: '-26px', color: '#FFD147' },
  { tx: '34px', ty: '-28px', color: '#8AD6C4' },
  { tx: '-44px', ty: '4px', color: '#FF9B42' },
  { tx: '44px', ty: '4px', color: '#FFD147' },
  { tx: '-18px', ty: '-40px', color: '#FFF5CC' },
  { tx: '20px', ty: '-38px', color: '#FF8577' },
];

const SPARKLES_COMPLETE = [
  ...SPARKLES_SMALL,
  { tx: '-56px', ty: '-22px', color: '#58C496' },
  { tx: '56px', ty: '-24px', color: '#FFD147' },
  { tx: '-10px', ty: '-54px', color: '#FF8577' },
  { tx: '14px', ty: '-52px', color: '#8AD6C4' },
];

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const CollectionStage = forwardRef<CollectionStageHandle, CollectionStageProps>(({
  stage,
  board,
  tools,
  timeLeftSec,
  comboProgressRef,
  muted,
  disabled,
  hintItemUid,
  boxBursts,
  boxVisuals,
  pendingBoxArrivals,
  hiddenTrayUids,
  ghostTrayItems,
  recentTraySlot,
  toastMessage,
  onToggleMute,
  onPause,
  onRestart,
  onUndo,
  onHint,
  onAutoFillBox,
  onUnlockBox,
  onUnlockTraySlot,
  onCollectToBox,
  onMoveToTray,
  onSmartTap,
}, ref) => {
  const [activeDrag, setActiveDrag] = useState<{
    item: ClutterItem;
    source: 'room' | 'tray';
    width: number;
    height: number;
  } | null>(null);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget>(null);
  const [activeFlights, setActiveFlights] = useState<ActiveFlight[]>([]);
  const [returningUids, setReturningUids] = useState<Record<string, boolean>>({});

  const dragOriginRef = useRef<DragOrigin | null>(null);
  const dragGhostRef = useRef<HTMLDivElement | null>(null);
  const lastPointerXRef = useRef(0);
  const tiltRef = useRef(0);
  const hoverTargetRef = useRef<HoverTarget>(null);

  const boxRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const traySlotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const trayContainerRef = useRef<HTMLDivElement | null>(null);
  const roomItemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const flightIdRef = useRef(1);
  const delayedFlightTimersRef = useRef<Set<number>>(new Set());

  const boardRef = useRef(board);
  const boxVisualsRef = useRef(boxVisuals);
  const lastHapticBurstIdRef = useRef(0);
  const lastHapticTraySlotRef = useRef<number | null>(null);
  boardRef.current = board;
  boxVisualsRef.current = boxVisuals;

  // Trigger subtle tactile vibration whenever an item lands in a storage box or seals a full box
  useEffect(() => {
    if (boxBursts.length === 0) return;
    let latestBurst: BoxBurstEffect | null = null;
    for (const burst of boxBursts) {
      if (burst.id > lastHapticBurstIdRef.current) {
        if (!latestBurst || burst.id > latestBurst.id) {
          latestBurst = burst;
        }
      }
    }
    if (latestBurst) {
      lastHapticBurstIdRef.current = latestBurst.id;
      triggerHaptic(latestBurst.completed ? 'boxComplete' : 'boxCollect');
    }
  }, [boxBursts]);

  // Trigger light settle vibration when an item lands in a Holding Tray slot
  useEffect(() => {
    if (recentTraySlot !== null && recentTraySlot !== lastHapticTraySlotRef.current) {
      triggerHaptic('trayLand');
    }
    lastHapticTraySlotRef.current = recentTraySlot;
  }, [recentTraySlot]);

  const getItemRect = useCallback((uid: string): RectSnapshot | null => {
    const el = roomItemRefs.current.get(uid);
    if (el) {
      const r = el.getBoundingClientRect();
      const item = boardRef.current.roomItems.find((it) => it.uid === uid);
      return {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        rotation: item?.rotation ?? 0,
      };
    }
    const trayIdx = boardRef.current.tray.findIndex((t) => t?.uid === uid);
    if (trayIdx !== -1) {
      const slotEl = traySlotRefs.current[trayIdx];
      if (slotEl) {
        const r = slotEl.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height, rotation: 0 };
      }
    }
    return null;
  }, []);

  const getTraySlotRect = useCallback((slotIndex: number): RectSnapshot | null => {
    const el = traySlotRefs.current[slotIndex];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, rotation: 0 };
  }, []);

  const getBoxRimRect = useCallback((boxIndex: number): RectSnapshot | null => {
    const el = boxRefs.current[boxIndex];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, rotation: 0 };
  }, []);

  const clearFlights = useCallback(() => {
    for (const tid of delayedFlightTimersRef.current) {
      window.clearTimeout(tid);
    }
    delayedFlightTimersRef.current.clear();
    setActiveFlights([]);
    setReturningUids({});
  }, []);

  const spawnFlightNow = useCallback((params: LaunchFlightParams) => {
    params.onBeforeLaunch?.();

    const startW = Math.max(48, params.fromRect.width);
    const startH = Math.max(48, params.fromRect.height);
    const startX = params.fromRect.left + params.fromRect.width / 2;
    const startY = params.fromRect.top + params.fromRect.height / 2;

    let endX = startX;
    let endY = startY - 120;
    let endScale = 0.56;
    let endRotation = 0;

    if (params.dest.type === 'box') {
      const boxEl = boxRefs.current[params.dest.boxIndex];
      if (boxEl) {
        const br = boxEl.getBoundingClientRect();
        endX = br.left + br.width / 2;
        // Aim straight into the open top rim of the storage box
        endY = br.top + 16;
      }
      endScale = 0.52;
      endRotation = 0;
    } else if (params.dest.type === 'tray') {
      const slotEl = traySlotRefs.current[params.dest.slotIndex];
      if (slotEl) {
        const sr = slotEl.getBoundingClientRect();
        endX = sr.left + sr.width / 2;
        endY = sr.top + sr.height / 2;
        // Scale down to match the tray slot artwork size seamlessly
        endScale = Math.max(0.45, Math.min(0.88, (sr.width * 0.88) / startW));
      } else {
        endScale = 0.68;
      }
      endRotation = 0;
    } else {
      endX = params.dest.rect.left + params.dest.rect.width / 2;
      endY = params.dest.rect.top + params.dest.rect.height / 2;
      endScale = 1;
      endRotation = params.dest.rect.rotation ?? 0;
    }

    const timing = buildFlightTiming(startX, startY, endX, endY, params.kind);
    const id = flightIdRef.current++;

    const newFlight: ActiveFlight = {
      id,
      variantId: params.item.variantId,
      width: startW,
      height: startH,
      kind: params.kind,
      spec: {
        startX,
        startY,
        endX,
        endY,
        startRotation: params.fromRect.rotation ?? 0,
        endRotation,
        startScale: params.kind === 'drag_tuck' || params.kind === 'spring_back' ? 1.12 : 1,
        endScale,
        arcHeight: timing.arcHeight,
        peakScaleBoost: timing.peakScaleBoost,
      },
      startTime: performance.now(),
      durationMs: timing.durationMs,
      onArrive: params.onArrive,
    };

    setActiveFlights((prev) => [...prev, newFlight]);
  }, []);

  const launchFlight = useCallback(
    (params: LaunchFlightParams) => {
      if (params.delayMs && params.delayMs > 0) {
        const tid = window.setTimeout(() => {
          delayedFlightTimersRef.current.delete(tid);
          spawnFlightNow(params);
        }, params.delayMs);
        delayedFlightTimersRef.current.add(tid);
      } else {
        spawnFlightNow(params);
      }
    },
    [spawnFlightNow],
  );

  const handleFlightComplete = useCallback((id: number) => {
    setActiveFlights((prev) => prev.filter((f) => f.id !== id));
  }, []);

  useEffect(() => {
    return () => {
      for (const tid of delayedFlightTimersRef.current) {
        window.clearTimeout(tid);
      }
      delayedFlightTimersRef.current.clear();
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      getItemRect,
      getTraySlotRect,
      getBoxRimRect,
      launchFlight,
      clearFlights,
    }),
    [getItemRect, getTraySlotRect, getBoxRimRect, launchFlight, clearFlights],
  );

  const updateGhostTransform = useCallback(
    (clientX: number, clientY: number, isTouch: boolean, width: number, height: number) => {
      const ghost = dragGhostRef.current;
      if (!ghost) return;
      const vx = clientX - lastPointerXRef.current;
      lastPointerXRef.current = clientX;
      const targetTilt = Math.max(-16, Math.min(16, vx * 0.72));
      tiltRef.current = tiltRef.current * 0.62 + targetTilt * 0.38;

      const liftY = isTouch ? -34 : -8;
      const x = clientX - width / 2;
      const y = clientY - height / 2 + liftY;
      ghost.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.18) rotate(${tiltRef.current.toFixed(1)}deg)`;
    },
    [],
  );

  const detectHoverTarget = useCallback(
    (x: number, y: number, item: ClutterItem, source: 'room' | 'tray'): HoverTarget => {
      const cur = boardRef.current;

      // 1. Check Storage Boxes (generous 18px magnetic pad)
      for (let i = 0; i < cur.boxes.length; i++) {
        const box = cur.boxes[i];
        const vis = boxVisualsRef.current[i];
        if (box.locked || !box.categoryId) continue;
        if (vis && (vis.phase === 'incoming_final' || vis.phase === 'sealing' || vis.phase === 'exiting')) continue;
        const el = boxRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const pad = 18;
        if (x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad) {
          return {
            type: 'box',
            boxIndex: i,
            matches: box.categoryId === item.categoryId && box.collected < box.target,
          };
        }
      }

      // 2. Check Holding Tray (only for items coming from the room)
      if (source === 'room' && trayContainerRef.current) {
        const trayRect = trayContainerRef.current.getBoundingClientRect();
        const pad = 16;
        if (
          x >= trayRect.left - pad &&
          x <= trayRect.right + pad &&
          y >= trayRect.top - pad &&
          y <= trayRect.bottom + pad
        ) {
          let bestSlot = -1;
          let bestDist = Infinity;
          for (let s = 0; s < cur.unlockedTraySlots; s++) {
            if (cur.tray[s] !== null) continue;
            const slotEl = traySlotRefs.current[s];
            if (!slotEl) continue;
            const r = slotEl.getBoundingClientRect();
            const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
            if (d < bestDist) {
              bestDist = d;
              bestSlot = s;
            }
          }
          if (bestSlot !== -1) {
            return { type: 'tray', slotIndex: bestSlot };
          }
        }
      }

      return null;
    },
    [],
  );

  const cancelDrag = useCallback(() => {
    dragOriginRef.current = null;
    hoverTargetRef.current = null;
    setActiveDrag(null);
    setHoverTarget(null);
  }, []);

  // Unified 60fps global pointer listeners
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const origin = dragOriginRef.current;
      if (!origin || e.pointerId !== origin.pointerId) return;

      const dist = Math.hypot(e.clientX - origin.startX, e.clientY - origin.startY);
      if (!origin.hasMoved && dist >= 6) {
        origin.hasMoved = true;
        lastPointerXRef.current = e.clientX;
        tiltRef.current = 0;
        setActiveDrag({
          item: origin.item,
          source: origin.source,
          width: origin.width,
          height: origin.height,
        });
        const cat = CATEGORIES[origin.item.categoryId];
        soundEngine.playPickup(cat?.material ?? 'plastic');
        triggerHaptic('pickup');
      }

      if (origin.hasMoved) {
        updateGhostTransform(e.clientX, e.clientY, origin.isTouch, origin.width, origin.height);
        const probeY = origin.isTouch ? e.clientY - 26 : e.clientY;
        const target = detectHoverTarget(e.clientX, probeY, origin.item, origin.source);
        const prev = hoverTargetRef.current;

        const same =
          prev === target ||
          (prev?.type === 'box' && target?.type === 'box' && prev.boxIndex === target.boxIndex) ||
          (prev?.type === 'tray' && target?.type === 'tray' && prev.slotIndex === target.slotIndex);

        if (!same) {
          hoverTargetRef.current = target;
          setHoverTarget(target);
          if (target && (target.type === 'tray' || target.matches)) {
            soundEngine.playHoverTarget(target.type === 'box');
            triggerHaptic('hover');
          }
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      const origin = dragOriginRef.current;
      if (!origin || e.pointerId !== origin.pointerId) return;

      const wasDragged = origin.hasMoved;
      const target = hoverTargetRef.current;
      const item = origin.item;
      const source = origin.source;
      const homeRect = origin.homeRect;

      // Capture exact drag ghost position BEFORE unmounting dragGhostRef!
      let ghostRect: RectSnapshot | null = null;
      if (wasDragged && dragGhostRef.current) {
        const gr = dragGhostRef.current.getBoundingClientRect();
        ghostRect = {
          left: gr.left,
          top: gr.top,
          width: origin.width,
          height: origin.height,
          rotation: tiltRef.current,
        };
      }

      cancelDrag();

      if (!wasDragged) {
        // Quick tap: subtle touch haptic + smart-collect to matching box or place into Holding Tray
        triggerHaptic('tap');
        onSmartTap(item.uid, homeRect);
        return;
      }

      const releaseSpringBack = () => {
        soundEngine.playInvalid();
        triggerHaptic('invalid');
        if (ghostRect) {
          setReturningUids((prev) => ({ ...prev, [item.uid]: true }));
          launchFlight({
            item,
            fromRect: ghostRect,
            dest: { type: 'rect', rect: homeRect },
            kind: 'spring_back',
            onArrive: () => {
              setReturningUids((prev) => {
                if (!prev[item.uid]) return prev;
                const next = { ...prev };
                delete next[item.uid];
                return next;
              });
            },
          });
        }
      };

      if (target?.type === 'box') {
        if (target.matches) {
          triggerHaptic('dragSuccess');
          onCollectToBox(item.uid, target.boxIndex, ghostRect ?? homeRect, true);
        } else {
          releaseSpringBack();
        }
        return;
      }

      if (target?.type === 'tray' && source === 'room') {
        triggerHaptic('dragSuccess');
        onMoveToTray(item.uid, target.slotIndex, ghostRect ?? homeRect, true);
        return;
      }

      // Dropped outside boxes/tray: if dragged near the upper collection area and matches an active box, help snap it in!
      if (trayContainerRef.current) {
        const trayBottom = trayContainerRef.current.getBoundingClientRect().bottom;
        if (e.clientY <= trayBottom + 24) {
          const matchingBox = boardRef.current.boxes.findIndex((b, idx) => {
            const vis = boxVisualsRef.current[idx];
            if (vis && (vis.phase === 'incoming_final' || vis.phase === 'sealing' || vis.phase === 'exiting')) {
              return false;
            }
            return !b.locked && b.categoryId === item.categoryId && b.collected < b.target;
          });
          if (matchingBox !== -1) {
            triggerHaptic('dragSuccess');
            onCollectToBox(item.uid, matchingBox, ghostRect ?? homeRect, true);
            return;
          }
          if (source === 'room') {
            triggerHaptic('dragSuccess');
            onMoveToTray(item.uid, null, ghostRect ?? homeRect, true);
            return;
          }
        }
      }

      releaseSpringBack();
    };

    const onCancel = () => {
      if (dragOriginRef.current) cancelDrag();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onCancel);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onCancel);
    };
  }, [cancelDrag, detectHoverTarget, launchFlight, onCollectToBox, onMoveToTray, onSmartTap, updateGhostTransform]);

  useEffect(() => {
    const origin = dragOriginRef.current;
    if (activeDrag && origin) {
      updateGhostTransform(lastPointerXRef.current || origin.startX, origin.startY, origin.isTouch, origin.width, origin.height);
    }
  }, [activeDrag, updateGhostTransform]);

  const startItemPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: ClutterItem,
    source: 'room' | 'tray',
    trayIndex: number | null,
  ) => {
    if (disabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    dragOriginRef.current = {
      item,
      source,
      trayIndex,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
      isTouch: e.pointerType === 'touch',
      hasMoved: false,
      width: Math.max(58, rect.width),
      height: Math.max(58, rect.height),
      homeRect: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        rotation: source === 'room' ? item.rotation : 0,
      },
    };
    lastPointerXRef.current = e.clientX;
  };

  const isUrgent = timeLeftSec <= 25;
  const remainingRoomCount = board.roomItems.length + board.tray.filter(Boolean).length;

  return (
    <div className="studio-backdrop relative flex h-full w-full items-center justify-center overflow-hidden">
      {/* Main Cozy Vertical Room Frame */}
      <div
        className="relative flex h-full w-full max-w-[680px] flex-col overflow-hidden bg-[#FFF6DF] shadow-[0_0_50px_rgba(74,49,30,0.22)] md:border-x-[3px] md:border-[#C79A5A]"
        style={{ touchAction: 'none' }}
      >
        {/* ================= 1. TOP GOLDEN HEADER BAR ================= */}
        <header className="z-30 flex h-[54px] shrink-0 items-center justify-between gap-1 border-b-[2.5px] border-[#C9953F] bg-[#F0C674] px-2 sm:h-[58px] sm:gap-2 sm:px-4">
          {/* Left: Gear Pause Button + Quick Undo & Hint */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="暂停游戏"
              title="暂停 (Esc)"
              className="comic-btn-cream flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#4A311E] sm:h-10 sm:w-10"
            >
              <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={tools.undo <= 0 || board.history.length === 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onUndo();
              }}
              aria-label={`撤回一步，剩余${tools.undo}次`}
              title={`撤回 [3] (剩余${tools.undo})`}
              className="comic-btn-cream relative flex h-8 cursor-pointer items-center gap-0.5 rounded-full px-2 text-xs font-extrabold text-[#4A311E] disabled:cursor-not-allowed disabled:opacity-45 sm:h-10 sm:gap-1 sm:px-2.5"
            >
              <Undo2 className="h-3.5 w-3.5 text-[#4C78A8] sm:h-4 sm:w-4" />
              <span className="font-display-num">{tools.undo}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={tools.hint <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onHint();
              }}
              aria-label={`提示目标物品，剩余${tools.hint}次`}
              title={`找物品提示 [H] (剩余${tools.hint})`}
              className="comic-btn-cream relative flex h-8 cursor-pointer items-center gap-0.5 rounded-full px-2 text-xs font-extrabold text-[#4A311E] disabled:cursor-not-allowed disabled:opacity-45 sm:h-10 sm:gap-1 sm:px-2.5"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[#D98C16] sm:h-4 sm:w-4" />
              <span className="font-display-num">{tools.hint}</span>
            </button>
          </div>

          {/* Center: Timer & Score/Combo */}
          <div className="flex min-w-0 items-center gap-1.5 rounded-full border-2 border-[#6B4829]/45 bg-[#FFF7E2]/90 px-2 py-1 text-[#4A311E] sm:gap-3 sm:px-3.5">
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <Clock className={`h-3.5 w-3.5 ${isUrgent ? 'text-[#D93829] animate-bounce' : 'text-[#8C5B2E]'}`} />
              <span
                data-testid="timer-value"
                className={`font-display-num text-xs font-black leading-none sm:text-base ${
                  isUrgent ? 'text-[#D93829]' : 'text-[#4A311E]'
                }`}
              >
                {formatTime(timeLeftSec)}
              </span>
            </div>

            <div className="h-3 w-[1.5px] shrink-0 bg-[#D6BC8D]" aria-hidden="true" />

            <div className="flex shrink-0 items-center gap-1">
              <span data-testid="score-value" className="font-display-num text-xs font-black leading-none sm:text-base">
                {board.score}
              </span>
              {board.combo > 1 && (
                <div className="flex items-center gap-0.5 text-[#DF5626]">
                  <Flame className="h-3 w-3 fill-[#F29D26] text-[#DF5626] sm:h-3.5 sm:w-3.5" />
                  <span className="font-display-num text-[11px] font-black sm:text-xs">x{board.combo}</span>
                  <div className="hidden h-1.5 w-8 overflow-hidden rounded-full bg-[#E8D5B7] sm:block">
                    <div
                      ref={comboProgressRef}
                      className="h-full w-full origin-left rounded-full bg-[#DF5626]"
                      style={{ transform: 'scaleX(1)' }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Mute, Restart & Room Name Badge */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? '开启音效' : '关闭音效'}
              title="音效 (M)"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-[#7A542E]/45 bg-[#FFF7E2]/75 text-[#4A311E] hover:bg-[#FFFDF7] sm:h-9 sm:w-9"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="重新开始"
              title="重新开始 (R)"
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-[#7A542E]/45 bg-[#FFF7E2]/75 text-[#4A311E] hover:bg-[#FFFDF7] sm:flex sm:h-9 sm:w-9"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="flex shrink-0 items-center rounded-full bg-[#9E753F]/85 px-2 py-1 text-[11px] font-extrabold text-[#FFFDF7] shadow-inner sm:px-3 sm:text-sm">
              <span className="whitespace-nowrap">{stage.title}</span>
            </div>
          </div>
        </header>

        {/* ================= 2. ROOM BACKGROUND + PINNED COLLECTION OVERLAY ================= */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Full-Bleed Sunlit Hand-Drawn Room Backdrop */}
          <RoomBackdrop theme={stage.theme} isClean={remainingRoomCount === 0} />

          {/* Upper Collection Dock: 3 Storage Boxes + 7-Slot Holding Tray */}
          <section
            aria-label="收纳箱与暂存区"
            className="relative z-20 flex shrink-0 flex-col items-center gap-2.5 px-3 pb-2 pt-2.5 sm:gap-3 sm:px-5 sm:pt-3.5"
          >
            {/* Row 1: 3 Cartoon Storage Boxes (收纳箱) */}
            <div className="grid w-full max-w-[540px] grid-cols-3 gap-2.5 sm:gap-4">
              {board.boxes.map((box, idx) => {
                const visual = boxVisuals[idx];
                const isHoldingOldBox =
                  visual &&
                  (visual.phase === 'incoming_final' ||
                    visual.phase === 'sealing' ||
                    visual.phase === 'exiting');
                const isSealing = visual?.phase === 'sealing';
                const isExiting = visual?.phase === 'exiting';
                const isEntering = visual?.phase === 'entering';

                const displayCategoryId = isHoldingOldBox ? visual.categoryId : box.categoryId;
                const cat = displayCategoryId ? CATEGORIES[displayCategoryId] : null;
                const pendingCount = pendingBoxArrivals[idx] ?? 0;
                const displayCollected = isHoldingOldBox
                  ? visual.collected
                  : Math.max(0, box.collected - pendingCount);
                const displayTarget = isHoldingOldBox ? visual.target : box.target;
                const fillRatio = displayTarget > 0 ? Math.min(1, displayCollected / displayTarget) : 0;

                const isHovered = hoverTarget?.type === 'box' && hoverTarget.boxIndex === idx;
                const isMatchingDrag =
                  activeDrag !== null &&
                  !box.locked &&
                  !isHoldingOldBox &&
                  box.categoryId === activeDrag.item.categoryId;
                const burst = boxBursts.find((b) => b.boxIndex === idx);
                const sparkles = burst?.completed ? SPARKLES_COMPLETE : SPARKLES_SMALL;

                if (box.locked && !isHoldingOldBox) {
                  return (
                    <div
                      key={`locked-${idx}`}
                      ref={(el) => {
                        boxRefs.current[idx] = el;
                      }}
                      data-testid={`storage-box-${idx}`}
                      data-locked="true"
                      className="relative flex flex-col items-center"
                    >
                      <button
                        type="button"
                        disabled={disabled || tools.unlockBox <= 0}
                        onClick={() => {
                          triggerHaptic('unlock');
                          onUnlockBox();
                        }}
                        aria-label="解锁第3个收纳箱"
                        className="group relative flex h-[78px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-[2.5px] border-[#1E1B18] bg-[#2D2926] text-[#F4ECE0] shadow-[0_4px_0_rgba(30,24,18,0.35)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 sm:h-[88px]"
                      >
                        <div
                          aria-hidden="true"
                          className="absolute inset-x-1.5 top-1.5 h-3.5 rounded-md border border-[#4A443E] bg-[#1C1917]"
                        />
                        <div className="mt-3 flex flex-col items-center gap-1">
                          <span className="text-xs font-extrabold tracking-wide text-[#E6DDD0] sm:text-sm">
                            解锁第3箱
                          </span>
                          <div className="flex items-center gap-1 text-[11px] font-bold text-[#F0C674]">
                            <Lock className="h-3.5 w-3.5" />
                            <span>免费开启</span>
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                }

                // Completed & no more categories left in queue (only shown after exiting animation finishes)
                if (!cat) {
                  return (
                    <div
                      key={`empty-${idx}-${isEntering ? visual?.id : 0}`}
                      ref={(el) => {
                        boxRefs.current[idx] = el;
                      }}
                      data-testid={`storage-box-${idx}`}
                      data-box-phase={isEntering ? 'entering' : 'empty'}
                      className={`flex h-[78px] w-full flex-col items-center justify-center rounded-xl border-[2.5px] border-dashed border-[#BFA886] bg-[#FAF6EC]/70 text-[#8F7657] sm:h-[88px] ${
                        isEntering ? 'anim-box-drop-in' : ''
                      }`}
                    >
                      <Sparkles className="h-5 w-5 text-[#58A67D]" />
                      <span className="mt-1 text-xs font-bold">已清空</span>
                    </div>
                  );
                }

                // Determine wrapper animation class cleanly (never conflict exit/enter with pop)
                let boxAnimClass = '';
                if (isExiting) {
                  boxAnimClass = 'anim-box-fly-out pointer-events-none';
                } else if (isSealing) {
                  boxAnimClass = 'anim-box-seal-pop';
                } else if (isEntering) {
                  boxAnimClass = 'anim-box-drop-in';
                } else if (burst) {
                  boxAnimClass = 'anim-box-pop';
                }

                return (
                  <div
                    key={`box-${idx}-${displayCategoryId}-${isEntering ? visual?.id : 'live'}`}
                    ref={(el) => {
                      boxRefs.current[idx] = el;
                    }}
                    data-testid={`storage-box-${idx}`}
                    data-category={displayCategoryId}
                    data-box-phase={visual?.phase ?? 'idle'}
                    className={`relative flex flex-col items-center transition-transform duration-150 ${
                      !isHoldingOldBox && isHovered && hoverTarget.matches
                        ? 'scale-108'
                        : isMatchingDrag
                          ? 'scale-103'
                          : 'scale-100'
                    } ${boxAnimClass}`}
                  >
                    {/* Celebratory Glow Halo Ring when Sealing */}
                    {isSealing && (
                      <div
                        aria-hidden="true"
                        className="anim-box-glow-ring pointer-events-none absolute -inset-1.5 z-0 rounded-2xl border-[3px] border-[#FFD147] bg-[#FFE88A]/25"
                      />
                    )}

                    {/* White-cream open-top plastic storage bin */}
                    <div
                      className={`relative z-10 flex h-[78px] w-full flex-col items-center justify-center overflow-visible rounded-xl border-[2.5px] px-1.5 pb-2 pt-4 shadow-[0_4px_0_rgba(74,49,30,0.25)] transition-colors sm:h-[88px] ${
                        isSealing || isExiting
                          ? 'border-[#2E9E6E] bg-[#F1FFF7] ring-3 ring-[#8AD6C4]/75'
                          : isHovered && hoverTarget.matches
                            ? 'border-[#2E9E6E] bg-[#ECFFF6] ring-4 ring-[#8AD6C4]/70'
                            : isHovered && !hoverTarget.matches
                              ? 'border-[#D94B43] bg-[#FFF0EE]'
                              : isMatchingDrag
                                ? 'border-[#54A886] bg-[#FAF7F0] ring-2 ring-[#8AD6C4]/70'
                                : 'border-[#4A311E] bg-[#FAF7F0]'
                      }`}
                    >
                      {/* Recessed open-top storage bin rim (covered when lid slams shut!) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-1.5 top-1.5 h-3.5 rounded-t-md border-[1.5px] border-[#75583D]/55 bg-[#E4DFD3]"
                      />

                      {/* Subtle interior fill progress bar along lower wall */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2 bottom-2.5 h-1.5 overflow-hidden rounded-full bg-[#ECE5D5]"
                      >
                        <div
                          className={`h-full w-full origin-left rounded-full transition-transform duration-200 ${
                            isSealing || isExiting ? 'bg-[#46B985]' : 'bg-[#8AD6C4]'
                          }`}
                          style={{ transform: `scaleX(${fillRatio.toFixed(3)})` }}
                        />
                      </div>

                      {/* Illustrated Comic Box Lid + Kraft Packing Tape Seal during Sealing & Exiting! */}
                      {(isSealing || isExiting) && (
                        <>
                          {/* Comic overhanging white plastic lid */}
                          <div
                            aria-hidden="true"
                            className="anim-lid-slam pointer-events-none absolute -inset-x-[4px] -top-[5px] z-20 flex h-[22px] items-center justify-center rounded-lg border-[2.5px] border-[#4A311E] bg-gradient-to-b from-[#FFFFFF] via-[#FBF7EE] to-[#EAE1CF] shadow-[0_3px_0_rgba(74,49,30,0.22)]"
                          >
                            {/* Lid snap handle groove */}
                            <div className="h-1.5 w-8 rounded-full border border-[#75583D]/45 bg-[#DDD4C2]" />
                          </div>

                          {/* Warm kraft packing tape zipping across left-to-right */}
                          <div
                            aria-hidden="true"
                            className="anim-tape-zip pointer-events-none absolute -inset-x-[3px] top-[12px] z-30 h-[10px] rounded-xs border-y-[1.5px] border-[#8D5921]/70 bg-gradient-to-r from-[#E6B15C]/92 via-[#F2C97D]/95 to-[#DF9E46]/92 shadow-xs"
                          />

                          {/* Cute comic "已装满" green check stamp */}
                          <div
                            aria-hidden="true"
                            className="anim-seal-stamp pointer-events-none absolute right-[-22px] top-[6px] z-30 flex items-center gap-0.5 rounded-md border-2 border-[#1F6A49] bg-[#5CC79B] px-1.5 py-0.5 text-[10px] font-black text-[#FFFDF7] shadow-sm"
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                            <span>装满</span>
                          </div>
                        </>
                      )}

                      {/* Orange "装满" Auto-Fill Helper Button overlapping top-left corner */}
                      {!isHoldingOldBox && (
                        <button
                          type="button"
                          tabIndex={-1}
                          disabled={disabled || tools.autoFill <= 0 || isEntering}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.currentTarget.blur();
                            triggerHaptic('tap');
                            onAutoFillBox(idx);
                          }}
                          aria-label={`一键装满${cat.label}箱，剩余${tools.autoFill}次`}
                          className="absolute -left-1.5 -top-2 z-20 flex cursor-pointer items-center gap-0.5 rounded-full border-2 border-[#4A311E] bg-[#C9854B] px-2 py-0.5 text-[10px] font-black text-[#FFFDF7] shadow-sm transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 sm:text-[11px]"
                        >
                          <span>装满</span>
                          <span className="font-display-num text-[#FFE8B5]">×{tools.autoFill}</span>
                        </button>
                      )}

                      {/* Bold Category Title */}
                      <span className="mt-1 whitespace-nowrap text-base font-black tracking-wide text-[#4A311E] sm:text-lg">
                        {cat.label}
                      </span>

                      {/* Mint-teal Progress Counter Pill overlapping bottom edge */}
                      <div
                        key={`cnt-${idx}-${displayCategoryId}-${displayCollected}`}
                        data-testid={`box-count-${idx}`}
                        className={`font-display-num absolute -bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border-2 border-[#4A311E] px-2.5 py-0.5 text-xs font-black leading-none shadow-[0_2px_0_rgba(74,49,30,0.2)] sm:px-3 sm:text-sm ${
                          isSealing || isExiting
                            ? 'anim-count-pop bg-[#5CC79B] text-[#153526]'
                            : displayCollected > 0
                              ? 'anim-count-pop bg-[#8AD6C4] text-[#2B2016]'
                              : 'bg-[#8AD6C4] text-[#2B2016]'
                        }`}
                      >
                        {(isSealing || isExiting) && <Check className="h-3 w-3 stroke-[3]" />}
                        <span>
                          {displayCollected}/{displayTarget}
                        </span>
                      </div>
                    </div>

                    {/* Burst Sparkles & Floating Score */}
                    {burst && (
                      <div
                        key={burst.id}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-visible"
                      >
                        {sparkles.map((s, si) => (
                          <span
                            key={si}
                            className="anim-sparkle absolute h-2.5 w-2.5 rounded-sm"
                            style={
                              {
                                backgroundColor: s.color,
                                '--tx': s.tx,
                                '--ty': s.ty,
                              } as React.CSSProperties
                            }
                          />
                        ))}
                        <div
                          className="anim-float-score font-display-num absolute left-1/2 top-1/3 whitespace-nowrap text-base font-black text-[#FFFDF7] sm:text-lg"
                          style={{ textShadow: '0 2px 0 #7E2D12, 0 3px 8px rgba(45,22,8,0.45)' }}
                        >
                          +{burst.points}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Row 2: Temporary Holding Tray (5 cream active slots + 2 dark unlockable slots) */}
            <div
              ref={trayContainerRef}
              data-testid="holding-tray"
              aria-label="暂存格"
              className={`mt-1.5 grid w-full max-w-[540px] grid-cols-7 gap-1.5 rounded-2xl border-[2.5px] border-[#4A311E] bg-[#D6D3CB]/95 p-2 shadow-[0_4px_0_rgba(74,49,30,0.22)] transition-colors sm:gap-2 sm:p-2.5 ${
                hoverTarget?.type === 'tray' ? 'ring-3 ring-[#F0B848]' : ''
              }`}
            >
              {board.tray.map((trayItem, sIdx) => {
                const locked = sIdx >= board.unlockedTraySlots;
                const isSlotHovered = hoverTarget?.type === 'tray' && hoverTarget.slotIndex === sIdx;
                const ghostItem = ghostTrayItems[sIdx];
                const displayItem = ghostItem ?? trayItem;
                const isGhostWaitingSweep = Boolean(ghostItem);
                const isHiddenInFlight = displayItem ? Boolean(hiddenTrayUids[displayItem.uid]) : false;
                const isReturning = displayItem ? Boolean(returningUids[displayItem.uid]) : false;
                const isDraggingThis = activeDrag?.source === 'tray' && activeDrag.item.uid === displayItem?.uid;

                if (locked) {
                  return (
                    <div
                      key={`tray-lock-${sIdx}`}
                      ref={(el) => {
                        traySlotRefs.current[sIdx] = el;
                      }}
                      className="aspect-square w-full"
                    >
                      <button
                        type="button"
                        disabled={disabled || tools.unlockTray <= 0}
                        onClick={() => {
                          triggerHaptic('unlock');
                          onUnlockTraySlot();
                        }}
                        aria-label={`解锁第${sIdx + 1}个暂存格`}
                        title="点击扩展暂存格"
                        className="flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-[#231F1D] bg-[#2D2926] text-[#F0C674] transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={`tray-slot-${sIdx}`}
                    ref={(el) => {
                      traySlotRefs.current[sIdx] = el;
                    }}
                    data-testid={`tray-slot-${sIdx}`}
                    className={`relative aspect-square w-full rounded-lg border-2 transition-colors ${
                      isSlotHovered
                        ? 'border-[#DF7B26] bg-[#FFF2C9] ring-2 ring-[#F0B848]'
                        : 'border-[#6B4E34] bg-[#FAF6E9]'
                    }`}
                  >
                    {displayItem && (
                      <button
                        type="button"
                        disabled={disabled || isGhostWaitingSweep}
                        data-testid={`tray-item-${displayItem.uid}`}
                        aria-label={`暂存的${displayItem.name}（${CATEGORIES[displayItem.categoryId].label}）`}
                        onPointerDown={(e) => {
                          if (!isGhostWaitingSweep) startItemPointerDown(e, displayItem, 'tray', sIdx);
                        }}
                        className={`flex h-full w-full cursor-grab items-center justify-center p-0.5 active:cursor-grabbing ${
                          isHiddenInFlight || isReturning
                            ? 'pointer-events-none opacity-0'
                            : isDraggingThis
                              ? 'opacity-20 scale-90'
                              : 'opacity-100'
                        } ${recentTraySlot === sIdx && !isHiddenInFlight ? 'anim-tray-land' : ''}`}
                        style={{ touchAction: 'none' }}
                      >
                        <ClutterArtwork variantId={displayItem.variantId} className="h-full w-full drop-shadow-sm" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Subtle Status Toast (Auto-sweep / Unlock / Tray Full Warning) */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute left-1/2 top-[178px] z-40 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#4A311E] bg-[#FFF9EB] px-4 py-1 text-xs font-extrabold text-[#4A311E] shadow-md sm:top-[196px] sm:text-sm"
            >
              {toastMessage}
            </div>
          )}

          {/* ================= 3. MESSY STACKED CLUTTER PILE PLAYFIELD ================= */}
          <div
            data-testid="clutter-room"
            aria-label="杂乱的房间物品堆"
            className="relative min-h-0 flex-1 w-full overflow-hidden"
          >
            {board.roomItems.map((item) => {
              const isBeingDragged = activeDrag?.source === 'room' && activeDrag.item.uid === item.uid;
              const isReturning = Boolean(returningUids[item.uid]);
              const isHinted = hintItemUid === item.uid;
              const cat = CATEGORIES[item.categoryId];

              return (
                <button
                  key={item.uid}
                  ref={(el) => {
                    if (el) {
                      roomItemRefs.current.set(item.uid, el);
                    } else {
                      roomItemRefs.current.delete(item.uid);
                    }
                  }}
                  type="button"
                  disabled={disabled}
                  data-testid={`room-item-${item.uid}`}
                  data-category={item.categoryId}
                  aria-label={`${item.name}（${cat.label}）`}
                  onPointerDown={(e) => startItemPointerDown(e, item, 'room', null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (!disabled) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        onSmartTap(item.uid, {
                          left: rect.left,
                          top: rect.top,
                          width: rect.width,
                          height: rect.height,
                          rotation: item.rotation,
                        });
                      }
                    }
                  }}
                  className={`group absolute flex cursor-grab items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-[#DF5626] active:cursor-grabbing ${
                    isReturning
                      ? 'pointer-events-none opacity-0'
                      : isBeingDragged
                        ? 'pointer-events-none opacity-15'
                        : 'opacity-100'
                  }`}
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    width: `clamp(${Math.round(item.width * 0.98)}px, ${(item.width / 3.9).toFixed(1)}vw, ${Math.round(item.width * 1.32)}px)`,
                    height: `clamp(${Math.round(item.height * 0.98)}px, ${(item.height / 3.9).toFixed(1)}vw, ${Math.round(item.height * 1.32)}px)`,
                    zIndex: isHinted ? 90 : item.zIndex,
                    transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                    touchAction: 'none',
                  }}
                >
                  {isHinted && (
                    <span
                      aria-hidden="true"
                      className="anim-hint-pulse pointer-events-none absolute -inset-2 rounded-full border-[3px] border-[#FFD147] bg-[#FFE478]/35 shadow-[0_0_16px_rgba(255,209,71,0.9)]"
                    />
                  )}
                  <div className="relative h-full w-full transition-transform duration-120 group-hover:scale-108 drop-shadow-[0_4px_3px_rgba(61,35,20,0.34)]">
                    <ClutterArtwork variantId={item.variantId} />
                  </div>
                </button>
              );
            })}

            {/* Compact Progress Pill at bottom-right corner */}
            <div
              data-testid="progress-text"
              className="pointer-events-none absolute bottom-2.5 right-3 z-20 rounded-full border-2 border-[#4A311E]/75 bg-[#FFF7E2]/90 px-3 py-1 text-xs font-extrabold text-[#4A311E] shadow-sm"
            >
              已完成 <span className="font-display-num text-[#2E8555]">{board.completedBoxes}/{board.totalCategories}</span> 箱 · 剩 <span className="font-display-num">{remainingRoomCount}</span> 件
            </div>
          </div>
        </div>
      </div>

      {/* 60fps GPU-Accelerated Parabolic Flying Items Layer */}
      <FlyingItemsLayer flights={activeFlights} onFlightComplete={handleFlightComplete} />

      {/* Zero-Rerender GPU-Accelerated Floating Drag Sprite */}
      {activeDrag && (
        <div
          ref={dragGhostRef}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-50 will-change-transform"
          style={{
            width: `${activeDrag.width}px`,
            height: `${activeDrag.height}px`,
          }}
        >
          <div className="absolute -bottom-2 left-1/2 h-4 w-3/4 -translate-x-1/2 rounded-full bg-[#3A2210]/35 blur-[3px]" />
          <div className="h-full w-full drop-shadow-[0_14px_16px_rgba(58,34,16,0.42)]">
            <ClutterArtwork variantId={activeDrag.item.variantId} />
          </div>
        </div>
      )}
    </div>
  );
});

CollectionStage.displayName = 'CollectionStage';
