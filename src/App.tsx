import { useCallback, useEffect, useRef, useState } from 'react';
import { STAGES, getStageById } from './game/stages';
import { CATEGORIES } from './game/categories';
import {
  applyAutoFillBox,
  applyUndo,
  applyUnlockThirdBox,
  applyUnlockTraySlot,
  calculateStars,
  collectItemToBox,
  createRoomState,
  findHintItemUid,
  moveRoomItemToTray,
  smartTapItem,
} from './game/engine';
import { soundEngine } from './game/audio';
import { loadProgress, saveProgress } from './game/storage';
import type {
  AutoSweptItemEvent,
  CategoryId,
  ClutterItem,
  CollectActionResult,
  CollectionBoardState,
  GamePhase,
  ProgressSave,
  RunSummary,
  ToolCharges,
} from './game/types';
import { TitleScreen } from './components/TitleScreen';
import {
  CollectionStage,
  type BoxBurstEffect,
  type BoxVisualOverride,
  type CollectionStageHandle,
  type RectSnapshot,
} from './components/CollectionStage';
import { StatusModal } from './components/StatusModal';

const COMBO_WINDOW_SEC = 4.8;

const DEFAULT_TOOLS: ToolCharges = {
  autoFill: 2,
  unlockBox: 1,
  unlockTray: 2,
  undo: 3,
  hint: 3,
};

function hasAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [progress, setProgress] = useState<ProgressSave>(() => {
    const loaded = loadProgress();
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });

  const [selectedStageId, setSelectedStageId] = useState<number>(1);
  const [phase, setPhase] = useState<GamePhase>(() => (hasAutostartParam() ? 'playing' : 'title'));
  const [board, setBoard] = useState<CollectionBoardState>(() => createRoomState(getStageById(1)));
  const [tools, setTools] = useState<ToolCharges>({ ...DEFAULT_TOOLS });
  const [timeLeftSec, setTimeLeftSec] = useState<number>(() => getStageById(1).timeLimitSec);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const [hintItemUid, setHintItemUid] = useState<string | null>(null);
  const [boxBursts, setBoxBursts] = useState<BoxBurstEffect[]>([]);
  const [boxVisuals, setBoxVisuals] = useState<Record<number, BoxVisualOverride | undefined>>({});
  const [pendingBoxArrivals, setPendingBoxArrivals] = useState<Record<number, number>>({});
  const [hiddenTrayUids, setHiddenTrayUids] = useState<Record<string, boolean>>({});
  const [ghostTrayItems, setGhostTrayItems] = useState<Record<number, ClutterItem | undefined>>({});
  const [recentTraySlot, setRecentTraySlot] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const stageRef = useRef<CollectionStageHandle | null>(null);
  const timeLeftRef = useRef<number>(getStageById(1).timeLimitSec);
  const elapsedRef = useRef<number>(0);
  const comboTimerRef = useRef<number>(0);
  const comboProgressRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>(phase);
  const boardRef = useRef<CollectionBoardState>(board);
  const progressRef = useRef<ProgressSave>(progress);
  const boxVisualsRef = useRef<Record<number, BoxVisualOverride | undefined>>(boxVisuals);
  const burstIdRef = useRef<number>(1);
  const visualIdRef = useRef<number>(1);
  const toastTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const animTimersRef = useRef<Set<number>>(new Set());

  phaseRef.current = phase;
  boardRef.current = board;
  progressRef.current = progress;
  boxVisualsRef.current = boxVisuals;

  const currentStage = getStageById(board.stageId);

  useEffect(() => {
    document.body.dataset.state = phase;
    document.body.dataset.outcome = summary?.outcome ?? '';
    document.body.dataset.stage = String(board.stageId);
  }, [phase, summary, board.stageId]);

  const scheduleAnimTimer = useCallback((fn: () => void, ms: number): number => {
    const tid = window.setTimeout(() => {
      animTimersRef.current.delete(tid);
      fn();
    }, ms);
    animTimersRef.current.add(tid);
    return tid;
  }, []);

  const resetAllAnimations = useCallback(() => {
    for (const tid of animTimersRef.current) {
      window.clearTimeout(tid);
    }
    animTimersRef.current.clear();
    stageRef.current?.clearFlights();
    setBoxBursts([]);
    setBoxVisuals({});
    setPendingBoxArrivals({});
    setHiddenTrayUids({});
    setGhostTrayItems({});
    setRecentTraySlot(null);
  }, []);

  useEffect(() => {
    return () => {
      for (const tid of animTimersRef.current) {
        window.clearTimeout(tid);
      }
      animTimersRef.current.clear();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 1700);
  }, []);

  const triggerBoxBurst = useCallback(
    (boxIndex: number, points: number, combo: number, completed: boolean) => {
      const id = burstIdRef.current++;
      setBoxBursts((prev) => [...prev, { id, boxIndex, points, combo, completed }]);
      scheduleAnimTimer(() => {
        setBoxBursts((prev) => prev.filter((b) => b.id !== id));
      }, completed ? 900 : 760);
    },
    [scheduleAnimTimer],
  );

  const adjustPendingBox = useCallback((boxIndex: number, delta: number) => {
    setPendingBoxArrivals((prev) => {
      const nextVal = Math.max(0, (prev[boxIndex] ?? 0) + delta);
      if (nextVal === 0) {
        if (!(boxIndex in prev)) return prev;
        const copy = { ...prev };
        delete copy[boxIndex];
        return copy;
      }
      return { ...prev, [boxIndex]: nextVal };
    });
  }, []);

  const finalizeRun = useCallback(
    (
      outcome: 'victory' | 'defeat',
      finalBoard: CollectionBoardState,
      remainingSec: number,
      defeatReason?: 'time' | 'tray_full',
    ) => {
      const stage = getStageById(finalBoard.stageId);
      const prevBest = progressRef.current.bestScores[stage.id] ?? 0;
      const bonusTimeScore = outcome === 'victory' ? Math.round(remainingSec * 4) : 0;
      const totalScore = finalBoard.score + bonusTimeScore;
      const isNewBest = totalScore > prevBest;
      const stars = outcome === 'victory' ? calculateStars(remainingSec, stage) : 0;

      if (outcome === 'victory') {
        soundEngine.playVictory();
        const nextHighest = Math.min(STAGES.length, Math.max(progressRef.current.highestUnlockedStage, stage.id + 1));
        const updated: ProgressSave = {
          ...progressRef.current,
          highestUnlockedStage: nextHighest,
          bestScores: {
            ...progressRef.current.bestScores,
            [stage.id]: Math.max(prevBest, totalScore),
          },
          bestStars: {
            ...progressRef.current.bestStars,
            [stage.id]: Math.max(progressRef.current.bestStars[stage.id] ?? 0, stars),
          },
        };
        setProgress(updated);
        saveProgress(updated);
      } else {
        soundEngine.playDefeat();
      }

      setSummary({
        outcome,
        defeatReason,
        stageId: stage.id,
        stageTitle: stage.title,
        score: totalScore,
        bestScore: Math.max(prevBest, totalScore),
        isNewBest,
        stars,
        completedBoxes: finalBoard.completedBoxes,
        totalCategories: finalBoard.totalCategories,
        collectedItems: finalBoard.collectedItems,
        totalItems: finalBoard.totalItems,
        elapsedSec: elapsedRef.current,
        maxCombo: finalBoard.maxCombo,
      });
      setPhase('gameover');
    },
    [],
  );

  /**
   * Launches staggered parabolic arcs for Holding Tray items that were auto-swept into a newly arrived/unlocked box.
   */
  const launchAutoSweepFlights = useCallback(
    (
      sweptItems: AutoSweptItemEvent[],
      trayRectMap: Record<number, RectSnapshot | null>,
      combo: number,
      startDelayMs: number,
    ) => {
      if (sweptItems.length === 0) return;

      scheduleAnimTimer(() => {
        soundEngine.playTrayAutoSweep(sweptItems.length);
        showToast(`暂存格自动装入 ${sweptItems.length} 件杂物`);

        sweptItems.forEach((ev, idx) => {
          const originRect = trayRectMap[ev.fromTrayIndex] ?? stageRef.current?.getTraySlotRect(ev.fromTrayIndex);
          const delay = idx * 80;

          if (!originRect || !stageRef.current) {
            scheduleAnimTimer(() => {
              setGhostTrayItems((prev) => {
                const copy = { ...prev };
                delete copy[ev.fromTrayIndex];
                return copy;
              });
              adjustPendingBox(ev.targetBoxIndex, -1);
            }, delay);
            return;
          }

          stageRef.current.launchFlight({
            item: ev.item,
            fromRect: originRect,
            dest: { type: 'box', boxIndex: ev.targetBoxIndex },
            kind: 'auto_sweep',
            delayMs: delay,
            onBeforeLaunch: () => {
              setGhostTrayItems((prev) => {
                const copy = { ...prev };
                delete copy[ev.fromTrayIndex];
                return copy;
              });
            },
            onArrive: () => {
              adjustPendingBox(ev.targetBoxIndex, -1);
              const mat = CATEGORIES[ev.categoryId]?.material ?? 'plastic';
              const curBox = boardRef.current.boxes[ev.targetBoxIndex];
              soundEngine.playCollectIntoBox(curBox?.collected || 1, combo, mat);
              triggerBoxBurst(ev.targetBoxIndex, 35, combo, false);
            },
          });
        });
      }, startDelayMs);
    },
    [adjustPendingBox, scheduleAnimTimer, showToast, triggerBoxBurst],
  );

  /**
   * Runs the full multi-stage Box Completion transition:
   * 1. Lid slams shut + packing tape zips + golden glow & confetti ("sealing", 460ms)
   * 2. Sealed box launches up and away ("exiting", 310ms)
   * 3. New category box drops in with elastic spring bounce ("entering", 360ms)
   * 4. Any matching items waiting in the Holding Tray visibly leap up into the new box!
   */
  const triggerBoxSealAndReplace = useCallback(
    (params: {
      boxIndex: number;
      visualSeqId: number;
      completedCategoryId: CategoryId;
      completedTarget: number;
      pointsEarned: number;
      combo: number;
      autoSweptItems: AutoSweptItemEvent[];
      trayRectMap: Record<number, RectSnapshot | null>;
      isVictory: boolean;
      finalState: CollectionBoardState;
    }) => {
      const {
        boxIndex,
        visualSeqId,
        completedCategoryId,
        completedTarget,
        pointsEarned,
        combo,
        autoSweptItems,
        trayRectMap,
        isVictory,
        finalState,
      } = params;

      // Stage 1: SEALING (lid slams shut, kraft tape zips, checkmark stamp & 10-particle confetti burst)
      setBoxVisuals((prev) => ({
        ...prev,
        [boxIndex]: {
          id: visualSeqId,
          boxIndex,
          phase: 'sealing',
          categoryId: completedCategoryId,
          collected: completedTarget,
          target: completedTarget,
        },
      }));
      soundEngine.playBoxComplete();
      triggerBoxBurst(boxIndex, pointsEarned, combo, true);

      // Stage 2: EXITING (sealed taped box smoothly flies upward and away)
      scheduleAnimTimer(() => {
        setBoxVisuals((prev) => {
          if (prev[boxIndex]?.id !== visualSeqId) return prev;
          return {
            ...prev,
            [boxIndex]: {
              id: visualSeqId,
              boxIndex,
              phase: 'exiting',
              categoryId: completedCategoryId,
              collected: completedTarget,
              target: completedTarget,
            },
          };
        });
        soundEngine.playBoxSlideOut();
      }, 460);

      // Stage 3: ENTERING (fresh replacement category box drops & bounces into slot)
      scheduleAnimTimer(() => {
        setBoxVisuals((prev) => {
          if (prev[boxIndex]?.id !== visualSeqId) return prev;
          return {
            ...prev,
            [boxIndex]: {
              id: visualSeqId,
              boxIndex,
              phase: 'entering',
              categoryId: null,
              collected: 0,
              target: 0,
            },
          };
        });
        soundEngine.playBoxDropIn();
      }, 770);

      // Stage 4: AUTO-SWEEP from Holding Tray once the new box lands!
      if (autoSweptItems.length > 0) {
        launchAutoSweepFlights(autoSweptItems, trayRectMap, combo, 960);
      }

      // Stage 5: Clear visual override after drop-in bounce settles
      scheduleAnimTimer(() => {
        setBoxVisuals((prev) => {
          if (prev[boxIndex]?.id !== visualSeqId) return prev;
          const copy = { ...prev };
          delete copy[boxIndex];
          return copy;
        });
      }, 1150);

      // If this completed the entire room, let the player enjoy the box fly-out + clean room sparkle before Victory modal!
      if (isVictory) {
        scheduleAnimTimer(() => {
          if (phaseRef.current === 'playing') {
            finalizeRun('victory', finalState, timeLeftRef.current);
          }
        }, 1050);
      }
    },
    [finalizeRun, launchAutoSweepFlights, scheduleAnimTimer, triggerBoxBurst],
  );

  const captureTrayRectMap = useCallback((): Record<number, RectSnapshot | null> => {
    const map: Record<number, RectSnapshot | null> = {};
    for (let i = 0; i < 7; i++) {
      map[i] = stageRef.current?.getTraySlotRect(i) ?? null;
    }
    return map;
  }, []);

  const startStage = useCallback(
    (stageId: number) => {
      const stage = getStageById(stageId);
      const freshBoard = createRoomState(stage);

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      resetAllAnimations();
      soundEngine.playButtonClick();
      setSelectedStageId(stage.id);
      setBoard(freshBoard);
      setTools({ ...DEFAULT_TOOLS });
      timeLeftRef.current = stage.timeLimitSec;
      elapsedRef.current = 0;
      comboTimerRef.current = 0;
      setTimeLeftSec(stage.timeLimitSec);
      setSummary(null);
      setHintItemUid(null);
      setToastMessage(null);
      setPhase('playing');
    },
    [resetAllAnimations],
  );

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) soundEngine.playButtonClick();
      const updated = { ...prev, muted: nextMuted };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handlePause = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    soundEngine.playButtonClick();
    setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    if (phaseRef.current !== 'paused') return;
    soundEngine.playButtonClick();
    setPhase('playing');
  }, []);

  const handleReturnTitle = useCallback(() => {
    resetAllAnimations();
    soundEngine.playButtonClick();
    setSummary(null);
    setPhase('title');
  }, [resetAllAnimations]);

  const applyActionOutcome = useCallback(
    (
      result: CollectActionResult,
      item: ClutterItem,
      fromRect: RectSnapshot | null,
      fromDrag: boolean,
      prevBoard: CollectionBoardState,
      trayRectMap: Record<number, RectSnapshot | null>,
    ) => {
      const mat = CATEGORIES[item.categoryId]?.material ?? 'plastic';

      if (result.action === 'tray_full') {
        soundEngine.playInvalid();
        showToast('暂存格已满，可点击右侧「+」解锁新格或先收对应杂物');
        return;
      }

      if (!result.changed) {
        soundEngine.playInvalid();
        return;
      }

      setHintItemUid(null);

      // ========== CASE 1: COLLECT INTO STORAGE BOX ==========
      if (result.action === 'box' && result.targetBoxIndex !== null) {
        const boxIndex = result.targetBoxIndex;
        const completing = result.completedBoxIndex === boxIndex && result.completedCategoryId !== null;
        comboTimerRef.current = COMBO_WINDOW_SEC;

        if (!fromDrag) {
          soundEngine.playLaunchWhoosh(mat);
        }

        // Check if this box is currently finishing an earlier box's seal/exit transition
        const activeVisual = boxVisualsRef.current[boxIndex];
        const waitForOldBoxDelay =
          !completing &&
          activeVisual &&
          (activeVisual.phase === 'sealing' || activeVisual.phase === 'exiting')
            ? 320
            : 0;

        // If completing this box, freeze visual on the completed box while the final item flies in!
        let visualSeqId = 0;
        if (completing && result.completedCategoryId) {
          visualSeqId = visualIdRef.current++;
          const prevBox = prevBoard.boxes[boxIndex];
          const preCount = Math.max(0, (prevBox?.collected ?? result.completedTarget - 1));
          setBoxVisuals((prev) => ({
            ...prev,
            [boxIndex]: {
              id: visualSeqId,
              boxIndex,
              phase: 'incoming_final',
              categoryId: result.completedCategoryId,
              collected: preCount,
              target: result.completedTarget,
            },
          }));

          // Hold any auto-swept tray items visibly in their tray slots until the new box arrives!
          if (result.autoSweptItems.length > 0) {
            setGhostTrayItems((prev) => {
              const next = { ...prev };
              for (const ev of result.autoSweptItems) {
                next[ev.fromTrayIndex] = ev.item;
              }
              return next;
            });
            for (const ev of result.autoSweptItems) {
              adjustPendingBox(ev.targetBoxIndex, 1);
            }
          }
        } else {
          // Non-completing collect: hold the counter visually until the flying item lands
          adjustPendingBox(boxIndex, 1);
        }

        setBoard(result.state);

        const onItemLand = () => {
          if (completing && result.completedCategoryId) {
            soundEngine.playCollectIntoBox(result.completedTarget, result.state.combo, mat);
            triggerBoxSealAndReplace({
              boxIndex,
              visualSeqId,
              completedCategoryId: result.completedCategoryId,
              completedTarget: result.completedTarget,
              pointsEarned: result.pointsEarned,
              combo: result.state.combo,
              autoSweptItems: result.autoSweptItems,
              trayRectMap,
              isVictory: result.isVictory,
              finalState: result.state,
            });
          } else {
            adjustPendingBox(boxIndex, -1);
            const updatedBox = boardRef.current.boxes[boxIndex];
            soundEngine.playCollectIntoBox(updatedBox?.collected || 1, result.state.combo, mat);
            triggerBoxBurst(boxIndex, result.pointsEarned, result.state.combo, false);
          }
        };

        if (fromRect && stageRef.current) {
          stageRef.current.launchFlight({
            item,
            fromRect,
            dest: { type: 'box', boxIndex },
            kind: fromDrag ? 'drag_tuck' : 'to_box',
            delayMs: waitForOldBoxDelay,
            onArrive: onItemLand,
          });
        } else {
          onItemLand();
        }
      }
      // ========== CASE 2: MOVE INTO HOLDING TRAY ==========
      else if (result.action === 'tray' && result.targetTrayIndex !== null) {
        const slotIdx = result.targetTrayIndex;
        if (!fromDrag) {
          soundEngine.playLaunchWhoosh(mat);
        }

        if (fromRect && stageRef.current) {
          // Hide static slot icon until parabolic flight lands
          setHiddenTrayUids((prev) => ({ ...prev, [item.uid]: true }));
          setBoard(result.state);

          stageRef.current.launchFlight({
            item,
            fromRect,
            dest: { type: 'tray', slotIndex: slotIdx },
            kind: fromDrag ? 'drag_tuck' : 'to_tray',
            onArrive: () => {
              setHiddenTrayUids((prev) => {
                if (!prev[item.uid]) return prev;
                const next = { ...prev };
                delete next[item.uid];
                return next;
              });
              soundEngine.playPlaceInTray(slotIdx, mat);
              setRecentTraySlot(slotIdx);
              scheduleAnimTimer(() => {
                setRecentTraySlot((cur) => (cur === slotIdx ? null : cur));
              }, 260);
            },
          });
        } else {
          setBoard(result.state);
          soundEngine.playPlaceInTray(slotIdx, mat);
          setRecentTraySlot(slotIdx);
          scheduleAnimTimer(() => {
            setRecentTraySlot((cur) => (cur === slotIdx ? null : cur));
          }, 260);
        }
      } else {
        setBoard(result.state);
      }

      if (result.isTrayFullLock) {
        showToast('暂存格已满，请点击「+」扩格、使用「装满」或「撤回」');
      }
    },
    [adjustPendingBox, scheduleAnimTimer, showToast, triggerBoxBurst, triggerBoxSealAndReplace],
  );

  const handleCollectToBox = useCallback(
    (itemUid: string, boxIndex: number, fromRect: RectSnapshot | null, fromDrag: boolean) => {
      if (phaseRef.current !== 'playing') return;
      const cur = boardRef.current;
      const item = cur.roomItems.find((i) => i.uid === itemUid) ?? cur.tray.find((t) => t?.uid === itemUid);
      if (!item) return;
      const originRect = fromRect ?? stageRef.current?.getItemRect(itemUid) ?? null;
      const trayRectMap = captureTrayRectMap();
      const res = collectItemToBox(cur, itemUid, boxIndex, comboTimerRef.current > 0);
      applyActionOutcome(res, item, originRect, fromDrag, cur, trayRectMap);
    },
    [applyActionOutcome, captureTrayRectMap],
  );

  const handleMoveToTray = useCallback(
    (itemUid: string, slotIndex: number | null, fromRect: RectSnapshot | null, fromDrag: boolean) => {
      if (phaseRef.current !== 'playing') return;
      const cur = boardRef.current;
      const item = cur.roomItems.find((i) => i.uid === itemUid);
      if (!item) return;
      const originRect = fromRect ?? stageRef.current?.getItemRect(itemUid) ?? null;
      const trayRectMap = captureTrayRectMap();
      const res = moveRoomItemToTray(cur, itemUid, slotIndex);
      applyActionOutcome(res, item, originRect, fromDrag, cur, trayRectMap);
    },
    [applyActionOutcome, captureTrayRectMap],
  );

  const handleSmartTap = useCallback(
    (itemUid: string, fromRect: RectSnapshot | null) => {
      if (phaseRef.current !== 'playing') return;
      const cur = boardRef.current;
      const item = cur.roomItems.find((i) => i.uid === itemUid) ?? cur.tray.find((t) => t?.uid === itemUid);
      if (!item) return;
      const originRect = fromRect ?? stageRef.current?.getItemRect(itemUid) ?? null;
      const trayRectMap = captureTrayRectMap();
      const res = smartTapItem(cur, itemUid, comboTimerRef.current > 0);
      applyActionOutcome(res, item, originRect, false, cur, trayRectMap);
    },
    [applyActionOutcome, captureTrayRectMap],
  );

  const handleAutoFillBox = useCallback(
    (boxIndex: number) => {
      if (phaseRef.current !== 'playing' || tools.autoFill <= 0) return;
      const existingVis = boxVisualsRef.current[boxIndex];
      if (existingVis && existingVis.phase !== 'entering') return;

      const cur = boardRef.current;
      const prevBox = cur.boxes[boxIndex];
      if (!prevBox || prevBox.locked || !prevBox.categoryId) return;

      // Capture rects of all candidate items + tray slots BEFORE mutating board!
      const trayRectMap = captureTrayRectMap();
      const preRects = new Map<string, RectSnapshot>();
      for (const it of cur.roomItems) {
        if (it.categoryId === prevBox.categoryId) {
          const r = stageRef.current?.getItemRect(it.uid);
          if (r) preRects.set(it.uid, r);
        }
      }
      cur.tray.forEach((it, idx) => {
        if (it && it.categoryId === prevBox.categoryId) {
          const r = trayRectMap[idx];
          if (r) preRects.set(it.uid, r);
        }
      });

      const res = applyAutoFillBox(cur, boxIndex, comboTimerRef.current > 0);
      if (!res.applied || !res.completedCategoryId) {
        soundEngine.playInvalid();
        return;
      }

      soundEngine.playTool('autoFill');
      comboTimerRef.current = COMBO_WINDOW_SEC;
      setTools((prev) => ({ ...prev, autoFill: prev.autoFill - 1 }));
      setHintItemUid(null);

      const visualSeqId = visualIdRef.current++;
      const preCount = prevBox.collected;
      const completedCategoryId = res.completedCategoryId;
      const completedTarget = res.completedTarget;

      // Freeze box visual at its current pre-fill progress while pulled items fly in!
      setBoxVisuals((prev) => ({
        ...prev,
        [boxIndex]: {
          id: visualSeqId,
          boxIndex,
          phase: 'incoming_final',
          categoryId: completedCategoryId,
          collected: preCount,
          target: completedTarget,
        },
      }));

      // Hold any subsequent auto-swept tray items until the replacement box arrives
      if (res.autoSweptItems.length > 0) {
        setGhostTrayItems((prev) => {
          const next = { ...prev };
          for (const ev of res.autoSweptItems) {
            next[ev.fromTrayIndex] = ev.item;
          }
          return next;
        });
        for (const ev of res.autoSweptItems) {
          adjustPendingBox(ev.targetBoxIndex, 1);
        }
      }

      setBoard(res.state);

      const pulled = res.pulledItems;
      if (pulled.length === 0 || !stageRef.current) {
        triggerBoxSealAndReplace({
          boxIndex,
          visualSeqId,
          completedCategoryId,
          completedTarget,
          pointsEarned: res.pointsEarned,
          combo: res.state.combo,
          autoSweptItems: res.autoSweptItems,
          trayRectMap,
          isVictory: res.isVictory,
          finalState: res.state,
        });
        return;
      }

      // Launch staggered vacuum stream of parabolic flights from every pulled item into the box!
      let landedCount = 0;
      const mat = CATEGORIES[completedCategoryId]?.material ?? 'plastic';

      pulled.forEach((item, idx) => {
        const fromRect = preRects.get(item.uid) ?? {
          left: window.innerWidth / 2 - 32,
          top: window.innerHeight * 0.65,
          width: 64,
          height: 64,
          rotation: item.rotation,
        };
        const delayMs = idx * 65;

        stageRef.current?.launchFlight({
          item,
          fromRect,
          dest: { type: 'box', boxIndex },
          kind: 'to_box',
          delayMs,
          onBeforeLaunch: () => {
            soundEngine.playLaunchWhoosh(mat);
          },
          onArrive: () => {
            landedCount += 1;
            const currentCount = Math.min(completedTarget, preCount + landedCount);
            soundEngine.playCollectIntoBox(currentCount, res.state.combo, mat);

            if (landedCount < pulled.length) {
              // Increment visible box counter as each vacuumed item drops in!
              setBoxVisuals((prev) => {
                if (prev[boxIndex]?.id !== visualSeqId) return prev;
                return {
                  ...prev,
                  [boxIndex]: {
                    id: visualSeqId,
                    boxIndex,
                    phase: 'incoming_final',
                    categoryId: completedCategoryId,
                    collected: currentCount,
                    target: completedTarget,
                  },
                };
              });
              triggerBoxBurst(boxIndex, 25, res.state.combo, false);
            } else {
              // Last vacuumed item landed -> slam lid, zip tape, fly out, drop in new box!
              triggerBoxSealAndReplace({
                boxIndex,
                visualSeqId,
                completedCategoryId,
                completedTarget,
                pointsEarned: res.pointsEarned,
                combo: res.state.combo,
                autoSweptItems: res.autoSweptItems,
                trayRectMap,
                isVictory: res.isVictory,
                finalState: res.state,
              });
            }
          },
        });
      });
    },
    [adjustPendingBox, captureTrayRectMap, tools.autoFill, triggerBoxBurst, triggerBoxSealAndReplace],
  );

  const handleUnlockBox = useCallback(() => {
    if (phaseRef.current !== 'playing' || tools.unlockBox <= 0) return;
    const trayRectMap = captureTrayRectMap();
    const res = applyUnlockThirdBox(boardRef.current);
    if (!res.applied) return;

    soundEngine.playUnlock();
    setTools((prev) => ({ ...prev, unlockBox: prev.unlockBox - 1 }));

    const visualSeqId = visualIdRef.current++;
    setBoxVisuals((prev) => ({
      ...prev,
      2: {
        id: visualSeqId,
        boxIndex: 2,
        phase: 'entering',
        categoryId: null,
        collected: 0,
        target: 0,
      },
    }));

    if (res.autoSweptItems.length > 0) {
      setGhostTrayItems((prev) => {
        const next = { ...prev };
        for (const ev of res.autoSweptItems) {
          next[ev.fromTrayIndex] = ev.item;
        }
        return next;
      });
      for (const ev of res.autoSweptItems) {
        adjustPendingBox(ev.targetBoxIndex, 1);
      }
      launchAutoSweepFlights(res.autoSweptItems, trayRectMap, res.state.combo, 320);
    }

    setBoard(res.state);
    showToast('已开启第 3 个收纳箱');

    scheduleAnimTimer(() => {
      setBoxVisuals((prev) => {
        if (prev[2]?.id !== visualSeqId) return prev;
        const copy = { ...prev };
        delete copy[2];
        return copy;
      });
    }, 390);

    if (res.isVictory) {
      scheduleAnimTimer(() => {
        if (phaseRef.current === 'playing') {
          finalizeRun('victory', res.state, timeLeftRef.current);
        }
      }, 950);
    }
  }, [
    adjustPendingBox,
    captureTrayRectMap,
    finalizeRun,
    launchAutoSweepFlights,
    scheduleAnimTimer,
    showToast,
    tools.unlockBox,
  ]);

  const handleUnlockTraySlot = useCallback(() => {
    if (phaseRef.current !== 'playing' || tools.unlockTray <= 0) return;
    const res = applyUnlockTraySlot(boardRef.current);
    if (!res.applied) return;

    soundEngine.playUnlock();
    setTools((prev) => ({ ...prev, unlockTray: prev.unlockTray - 1 }));
    setBoard(res.state);
    showToast(`暂存格已扩展至 ${res.state.unlockedTraySlots} 格`);
  }, [showToast, tools.unlockTray]);

  const handleUndo = useCallback(() => {
    if (phaseRef.current !== 'playing' || tools.undo <= 0) return;
    const res = applyUndo(boardRef.current);
    if (!res.applied) {
      soundEngine.playInvalid();
      return;
    }
    resetAllAnimations();
    soundEngine.playTool('undo');
    setTools((prev) => ({ ...prev, undo: prev.undo - 1 }));
    setBoard(res.state);
  }, [resetAllAnimations, tools.undo]);

  const handleHint = useCallback(() => {
    if (phaseRef.current !== 'playing' || tools.hint <= 0) return;
    const uid = findHintItemUid(boardRef.current);
    if (!uid) {
      soundEngine.playInvalid();
      return;
    }
    soundEngine.playTool('hint');
    setTools((prev) => ({ ...prev, hint: prev.hint - 1 }));
    setHintItemUid(uid);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintItemUid(null), 3200);
  }, [tools.hint]);

  // 60fps Clamped Timer & Combo Fever Loop
  useEffect(() => {
    if (phase !== 'playing') return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastSec = Math.ceil(timeLeftRef.current);

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      lastTime = now;

      elapsedRef.current += dt;
      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);

      const nextSec = Math.ceil(timeLeftRef.current);
      if (nextSec !== lastSec) {
        lastSec = nextSec;
        setTimeLeftSec(nextSec);
      }

      if (comboTimerRef.current > 0) {
        comboTimerRef.current = Math.max(0, comboTimerRef.current - dt);
        if (comboProgressRef.current) {
          comboProgressRef.current.style.transform = `scaleX(${(comboTimerRef.current / COMBO_WINDOW_SEC).toFixed(3)})`;
        }
        if (comboTimerRef.current === 0 && boardRef.current.combo > 0) {
          setBoard((prev) => (prev.combo > 0 ? { ...prev, combo: 0 } : prev));
        }
      }

      if (timeLeftRef.current <= 0) {
        finalizeRun('defeat', boardRef.current, 0, 'time');
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, finalizeRun]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (phaseRef.current === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startStage(selectedStageId);
        } else if (e.key.toLowerCase() === 'm') {
          handleToggleMute();
        }
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (phaseRef.current === 'playing') {
          e.preventDefault();
          handlePause();
        } else if (phaseRef.current === 'paused') {
          e.preventDefault();
          handleResume();
        }
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
        return;
      }

      if (phaseRef.current === 'playing') {
        if (e.key.toLowerCase() === 'r') {
          startStage(boardRef.current.stageId);
        } else if (e.key.toLowerCase() === 'h') {
          handleHint();
        } else if (e.key === '3') {
          handleUndo();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStageId, startStage, handleToggleMute, handlePause, handleResume, handleHint, handleUndo]);

  if (phase === 'title') {
    return (
      <TitleScreen
        selectedStageId={selectedStageId}
        progress={progress}
        muted={progress.muted}
        onSelectStage={(id) => {
          soundEngine.playButtonClick();
          setSelectedStageId(id);
        }}
        onStart={() => startStage(selectedStageId)}
        onToggleMute={handleToggleMute}
      />
    );
  }

  return (
    <>
      <CollectionStage
        ref={stageRef}
        stage={currentStage}
        board={board}
        tools={tools}
        timeLeftSec={timeLeftSec}
        comboProgressRef={comboProgressRef}
        muted={progress.muted}
        disabled={phase !== 'playing'}
        hintItemUid={hintItemUid}
        boxBursts={boxBursts}
        boxVisuals={boxVisuals}
        pendingBoxArrivals={pendingBoxArrivals}
        hiddenTrayUids={hiddenTrayUids}
        ghostTrayItems={ghostTrayItems}
        recentTraySlot={recentTraySlot}
        toastMessage={toastMessage}
        onToggleMute={handleToggleMute}
        onPause={handlePause}
        onRestart={() => startStage(currentStage.id)}
        onUndo={handleUndo}
        onHint={handleHint}
        onAutoFillBox={handleAutoFillBox}
        onUnlockBox={handleUnlockBox}
        onUnlockTraySlot={handleUnlockTraySlot}
        onCollectToBox={handleCollectToBox}
        onMoveToTray={handleMoveToTray}
        onSmartTap={handleSmartTap}
      />

      <StatusModal
        phase={phase}
        summary={summary}
        stageId={currentStage.id}
        stageTitle={currentStage.title}
        onResume={handleResume}
        onRestart={() => startStage(currentStage.id)}
        onNextStage={() => startStage(Math.min(STAGES.length, currentStage.id + 1))}
        onReturnTitle={handleReturnTitle}
      />
    </>
  );
}
