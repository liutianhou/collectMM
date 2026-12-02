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
import {
  claimAchievement,
  claimDailyLogin,
  claimDailyTask,
  countClaimableRewards,
  getTodayDateKey,
  recordGameplayProgress,
  type GameplayProgressDelta,
} from './game/progression';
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
import { LoadingOverlay } from './components/LoadingOverlay';
import { OnboardingGuide, type TutorialStep } from './components/OnboardingGuide';
import { StageMapModal } from './components/StageMapModal';
import { RewardsHubModal, type RewardsTab } from './components/RewardsHubModal';

const COMBO_WINDOW_SEC = 4.8;
const LOADING_TRANSITION_MS = 900;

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

  const [selectedStageId, setSelectedStageId] = useState<number>(() =>
    Math.min(STAGES.length, Math.max(1, loadProgress().highestUnlockedStage)),
  );
  const [phase, setPhase] = useState<GamePhase>(() => (hasAutostartParam() ? 'playing' : 'title'));
  const [loadingStageId, setLoadingStageId] = useState<number>(1);
  const [board, setBoard] = useState<CollectionBoardState>(() => createRoomState(getStageById(1)));
  const [tools, setTools] = useState<ToolCharges>({ ...DEFAULT_TOOLS });
  const [timeLeftSec, setTimeLeftSec] = useState<number>(() => getStageById(1).timeLimitSec);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const [tutorialStep, setTutorialStep] = useState<TutorialStep | null>(null);
  const [stageMapOpen, setStageMapOpen] = useState<boolean>(false);
  const [rewardsOpen, setRewardsOpen] = useState<boolean>(false);
  const [rewardsTab, setRewardsTab] = useState<RewardsTab>('login');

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
  const tutorialStepRef = useRef<TutorialStep | null>(tutorialStep);
  const burstIdRef = useRef<number>(1);
  const visualIdRef = useRef<number>(1);
  const toastTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const loadingTimerRef = useRef<number | null>(null);
  const animTimersRef = useRef<Set<number>>(new Set());

  phaseRef.current = phase;
  boardRef.current = board;
  progressRef.current = progress;
  boxVisualsRef.current = boxVisuals;
  tutorialStepRef.current = tutorialStep;

  const currentStage = getStageById(board.stageId);
  const claimCounts = countClaimableRewards(progress, getTodayDateKey());

  useEffect(() => {
    document.body.dataset.state = phase;
    document.body.dataset.outcome = summary?.outcome ?? '';
    document.body.dataset.stage = String(board.stageId);
    document.body.dataset.tutorial = tutorialStep ? String(tutorialStep) : '';
  }, [phase, summary, board.stageId, tutorialStep]);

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
    if (loadingTimerRef.current) {
      window.clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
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
      if (loadingTimerRef.current) {
        window.clearTimeout(loadingTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2000);
  }, []);

  const applyMetaProgress = useCallback(
    (delta: GameplayProgressDelta) => {
      const { progress: next, newlyUnlockedAchievements } = recordGameplayProgress(
        progressRef.current,
        delta,
        getTodayDateKey(),
      );
      progressRef.current = next;
      setProgress(next);
      saveProgress(next);

      if (newlyUnlockedAchievements.length > 0) {
        const first = newlyUnlockedAchievements[0];
        showToast(`成就达成「${first.title}」，回福利中心领奖！`);
      }
    },
    [showToast],
  );

  const consumeBonusToolIfPresent = useCallback((toolKey: 'autoFill' | 'undo' | 'hint') => {
    const cur = progressRef.current;
    if (cur.bonusTools[toolKey] > 0) {
      const next: ProgressSave = {
        ...cur,
        bonusTools: {
          ...cur.bonusTools,
          [toolKey]: Math.max(0, cur.bonusTools[toolKey] - 1),
        },
      };
      progressRef.current = next;
      setProgress(next);
      saveProgress(next);
    }
  }, []);

  const completeTutorial = useCallback(() => {
    setTutorialStep(null);
    if (!progressRef.current.tutorialCompleted) {
      const updated: ProgressSave = { ...progressRef.current, tutorialCompleted: true };
      progressRef.current = updated;
      setProgress(updated);
      saveProgress(updated);
    }
    soundEngine.playButtonClick();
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
      const curProg = progressRef.current;
      const prevBest = curProg.bestScores[stage.id] ?? 0;
      const bonusTimeScore = outcome === 'victory' ? Math.round(remainingSec * 4) : 0;
      const totalScore = finalBoard.score + bonusTimeScore;
      const isNewBest = totalScore > prevBest;
      const stars = outcome === 'victory' ? calculateStars(remainingSec, stage) : 0;
      const coinsEarned = outcome === 'victory' ? 40 + stars * 20 : 0;

      if (outcome === 'victory') {
        soundEngine.playVictory();
        const nextHighest = Math.min(STAGES.length, Math.max(curProg.highestUnlockedStage, stage.id + 1));
        const baseUpdated: ProgressSave = {
          ...curProg,
          highestUnlockedStage: nextHighest,
          coins: curProg.coins + coinsEarned,
          bestScores: {
            ...curProg.bestScores,
            [stage.id]: Math.max(prevBest, totalScore),
          },
          bestStars: {
            ...curProg.bestStars,
            [stage.id]: Math.max(curProg.bestStars[stage.id] ?? 0, stars),
          },
        };
        const { progress: withAch } = recordGameplayProgress(
          baseUpdated,
          { stageClearedId: stage.id, starsEarned: stars, combo: finalBoard.maxCombo },
          getTodayDateKey(),
        );
        progressRef.current = withAch;
        setProgress(withAch);
        saveProgress(withAch);
        setSelectedStageId(nextHighest);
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
        coinsEarned,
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

      if (autoSweptItems.length > 0) {
        launchAutoSweepFlights(autoSweptItems, trayRectMap, combo, 960);
      }

      scheduleAnimTimer(() => {
        setBoxVisuals((prev) => {
          if (prev[boxIndex]?.id !== visualSeqId) return prev;
          const copy = { ...prev };
          delete copy[boxIndex];
          return copy;
        });
      }, 1150);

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

  /**
   * Transitions smoothly through the cozy LoadingOverlay scene into the selected stage,
   * injecting any bonus tools earned from Daily Login / Tasks / Achievements and
   * starting the interactive 3-step onboarding guide on first visit to Stage 1.
   */
  const startStage = useCallback(
    (stageId: number, options?: { skipLoading?: boolean; forceTutorial?: boolean }) => {
      const stage = getStageById(stageId);
      const freshBoard = createRoomState(stage);
      const bonus = progressRef.current.bonusTools;

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      resetAllAnimations();
      soundEngine.playButtonClick();
      setStageMapOpen(false);
      setRewardsOpen(false);
      setSelectedStageId(stage.id);
      setLoadingStageId(stage.id);
      setBoard(freshBoard);
      setTools({
        autoFill: DEFAULT_TOOLS.autoFill + Math.min(3, bonus.autoFill),
        unlockBox: DEFAULT_TOOLS.unlockBox,
        unlockTray: DEFAULT_TOOLS.unlockTray,
        undo: DEFAULT_TOOLS.undo + Math.min(3, bonus.undo),
        hint: DEFAULT_TOOLS.hint + Math.min(3, bonus.hint),
      });
      timeLeftRef.current = stage.timeLimitSec;
      elapsedRef.current = 0;
      comboTimerRef.current = 0;
      setTimeLeftSec(stage.timeLimitSec);
      setSummary(null);
      setHintItemUid(null);
      setToastMessage(null);

      const shouldShowGuide =
        Boolean(options?.forceTutorial) ||
        (stage.id === 1 && !progressRef.current.tutorialCompleted && !hasAutostartParam());

      const prefersReducedMotion =
        typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (options?.skipLoading || prefersReducedMotion) {
        setTutorialStep(shouldShowGuide ? 1 : null);
        setPhase('playing');
        return;
      }

      setTutorialStep(null);
      setPhase('loading');
      loadingTimerRef.current = window.setTimeout(() => {
        loadingTimerRef.current = null;
        setTutorialStep(shouldShowGuide ? 1 : null);
        setPhase('playing');
      }, LOADING_TRANSITION_MS);
    },
    [resetAllAnimations],
  );

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) soundEngine.playButtonClick();
      const updated = { ...prev, muted: nextMuted };
      progressRef.current = updated;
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
    setTutorialStep(null);
    setSummary(null);
    setPhase('title');
  }, [resetAllAnimations]);

  const handleReplayTutorial = useCallback(() => {
    soundEngine.playButtonClick();
    setPhase('playing');
    setTutorialStep(1);
  }, []);

  const handleClaimDailyLogin = useCallback(() => {
    const res = claimDailyLogin(progressRef.current, getTodayDateKey());
    if (!res.claimed || !res.reward) {
      soundEngine.playInvalid();
      return;
    }
    soundEngine.playBoxComplete();
    progressRef.current = res.progress;
    setProgress(res.progress);
    saveProgress(res.progress);
    showToast(`签到成功！获得 ${res.reward.coins} 金币与道具奖励`);
  }, [showToast]);

  const handleClaimDailyTask = useCallback(
    (taskId: string) => {
      const res = claimDailyTask(progressRef.current, taskId, getTodayDateKey());
      if (!res.claimed || !res.reward) {
        soundEngine.playInvalid();
        return;
      }
      soundEngine.playUnlock();
      progressRef.current = res.progress;
      setProgress(res.progress);
      saveProgress(res.progress);
      showToast(`任务领奖成功！+${res.reward.coins} 金币`);
    },
    [showToast],
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string) => {
      const res = claimAchievement(progressRef.current, achievementId);
      if (!res.claimed || !res.reward) {
        soundEngine.playInvalid();
        return;
      }
      soundEngine.playBoxComplete();
      progressRef.current = res.progress;
      setProgress(res.progress);
      saveProgress(res.progress);
      showToast(`成就领奖成功！+${res.reward.coins} 金币`);
    },
    [showToast],
  );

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

      // Advance interactive onboarding steps naturally upon player's real actions!
      if (tutorialStepRef.current === 1 && result.action === 'box') {
        setTutorialStep(2);
      } else if (tutorialStepRef.current === 2 && (result.action === 'tray' || result.action === 'box')) {
        setTutorialStep(3);
      }

      // ========== CASE 1: COLLECT INTO STORAGE BOX ==========
      if (result.action === 'box' && result.targetBoxIndex !== null) {
        const boxIndex = result.targetBoxIndex;
        const completing = result.completedBoxIndex === boxIndex && result.completedCategoryId !== null;
        comboTimerRef.current = COMBO_WINDOW_SEC;

        // Track daily task & lifetime achievement progress
        const boxesDoneDelta = Math.max(0, result.state.completedBoxes - prevBoard.completedBoxes);
        applyMetaProgress({
          itemsCollected: 1 + result.autoSweptCount,
          boxesCompleted: boxesDoneDelta,
          combo: result.state.combo,
          autoSweeps: result.autoSweptCount,
        });

        if (!fromDrag) {
          soundEngine.playLaunchWhoosh(mat);
        }

        const activeVisual = boxVisualsRef.current[boxIndex];
        const waitForOldBoxDelay =
          !completing &&
          activeVisual &&
          (activeVisual.phase === 'sealing' || activeVisual.phase === 'exiting')
            ? 320
            : 0;

        let visualSeqId = 0;
        if (completing && result.completedCategoryId) {
          visualSeqId = visualIdRef.current++;
          const prevBox = prevBoard.boxes[boxIndex];
          const preCount = Math.max(0, prevBox?.collected ?? result.completedTarget - 1);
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
    [
      adjustPendingBox,
      applyMetaProgress,
      scheduleAnimTimer,
      showToast,
      triggerBoxBurst,
      triggerBoxSealAndReplace,
    ],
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
      consumeBonusToolIfPresent('autoFill');
      applyMetaProgress({
        itemsCollected: res.pulledItems.length + res.autoSweptCount,
        boxesCompleted: Math.max(1, res.state.completedBoxes - cur.completedBoxes),
        combo: res.state.combo,
        autoSweeps: res.autoSweptCount,
        toolsUsed: 1,
      });

      setHintItemUid(null);

      const visualSeqId = visualIdRef.current++;
      const preCount = prevBox.collected;
      const completedCategoryId = res.completedCategoryId;
      const completedTarget = res.completedTarget;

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
    [
      adjustPendingBox,
      applyMetaProgress,
      captureTrayRectMap,
      consumeBonusToolIfPresent,
      tools.autoFill,
      triggerBoxBurst,
      triggerBoxSealAndReplace,
    ],
  );

  const handleUnlockBox = useCallback(() => {
    if (phaseRef.current !== 'playing' || tools.unlockBox <= 0) return;
    const trayRectMap = captureTrayRectMap();
    const res = applyUnlockThirdBox(boardRef.current);
    if (!res.applied) return;

    soundEngine.playUnlock();
    setTools((prev) => ({ ...prev, unlockBox: prev.unlockBox - 1 }));
    if (tutorialStepRef.current === 3) {
      completeTutorial();
    }
    applyMetaProgress({
      itemsCollected: res.autoSweptCount,
      autoSweeps: res.autoSweptCount,
      toolsUsed: 1,
    });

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
    applyMetaProgress,
    captureTrayRectMap,
    completeTutorial,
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
    consumeBonusToolIfPresent('undo');
    applyMetaProgress({ toolsUsed: 1 });
    setBoard(res.state);
  }, [applyMetaProgress, consumeBonusToolIfPresent, resetAllAnimations, tools.undo]);

  const handleHint = useCallback(() => {
    if (phaseRef.current !== 'playing' || tools.hint <= 0) return;
    const uid = findHintItemUid(boardRef.current);
    if (!uid) {
      soundEngine.playInvalid();
      return;
    }
    soundEngine.playTool('hint');
    setTools((prev) => ({ ...prev, hint: prev.hint - 1 }));
    consumeBonusToolIfPresent('hint');
    applyMetaProgress({ toolsUsed: 1 });
    setHintItemUid(uid);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintItemUid(null), 3200);
  }, [applyMetaProgress, consumeBonusToolIfPresent, tools.hint]);

  // 60fps Clamped Timer & Combo Fever Loop (gently paused while onboarding guide is active)
  useEffect(() => {
    if (phase !== 'playing') return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastSec = Math.ceil(timeLeftRef.current);

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      lastTime = now;

      if (tutorialStepRef.current === null) {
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
      if (stageMapOpen || rewardsOpen) {
        if (e.key === 'Escape') {
          setStageMapOpen(false);
          setRewardsOpen(false);
        }
        return;
      }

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
  }, [
    stageMapOpen,
    rewardsOpen,
    selectedStageId,
    startStage,
    handleToggleMute,
    handlePause,
    handleResume,
    handleHint,
    handleUndo,
  ]);

  if (phase === 'title') {
    return (
      <>
        <TitleScreen
          selectedStageId={selectedStageId}
          progress={progress}
          muted={progress.muted}
          onSelectStage={(id) => {
            soundEngine.playButtonClick();
            setSelectedStageId(id);
          }}
          onOpenStageMap={() => {
            soundEngine.playButtonClick();
            setStageMapOpen(true);
          }}
          onOpenRewards={(tab) => {
            soundEngine.playButtonClick();
            setRewardsTab(tab);
            setRewardsOpen(true);
          }}
          onStart={() => startStage(selectedStageId)}
          onToggleMute={handleToggleMute}
        />

        <StageMapModal
          open={stageMapOpen}
          selectedStageId={selectedStageId}
          progress={progress}
          onSelectAndStart={(id) => startStage(id)}
          onClose={() => {
            soundEngine.playButtonClick();
            setStageMapOpen(false);
          }}
        />

        <RewardsHubModal
          open={rewardsOpen}
          initialTab={rewardsTab}
          progress={progress}
          onClaimDailyLogin={handleClaimDailyLogin}
          onClaimDailyTask={handleClaimDailyTask}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => {
            soundEngine.playButtonClick();
            setRewardsOpen(false);
          }}
        />

        {toastMessage && (
          <div className="pointer-events-none fixed left-1/2 top-5 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full border-[2.5px] border-[#4A2E1A] bg-[#3B2618]/95 px-4 py-1.5 text-xs font-extrabold text-[#FFFDF5] shadow-lg">
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  if (phase === 'loading') {
    return <LoadingOverlay stage={getStageById(loadingStageId)} />;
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
        toastMessage={rewardsOpen ? null : toastMessage}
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

      {phase === 'playing' && tutorialStep !== null && (
        <OnboardingGuide
          step={tutorialStep}
          board={board}
          onAdvanceManual={() => {
            soundEngine.playButtonClick();
            setTutorialStep((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : null));
          }}
          onComplete={completeTutorial}
        />
      )}

      <StatusModal
        phase={phase}
        summary={summary}
        stageId={currentStage.id}
        stageTitle={currentStage.title}
        claimableRewardCount={claimCounts.total}
        onResume={handleResume}
        onRestart={() => startStage(currentStage.id)}
        onNextStage={() => startStage(Math.min(STAGES.length, currentStage.id + 1))}
        onReturnTitle={handleReturnTitle}
        onReplayTutorial={handleReplayTutorial}
        onOpenRewards={() => {
          soundEngine.playButtonClick();
          setRewardsTab(claimCounts.tasks > 0 ? 'tasks' : claimCounts.achievements > 0 ? 'achievements' : 'login');
          setRewardsOpen(true);
        }}
      />

      <RewardsHubModal
        open={rewardsOpen}
        initialTab={rewardsTab}
        progress={progress}
        onClaimDailyLogin={handleClaimDailyLogin}
        onClaimDailyTask={handleClaimDailyTask}
        onClaimAchievement={handleClaimAchievement}
        onClose={() => {
          soundEngine.playButtonClick();
          setRewardsOpen(false);
        }}
      />

      {rewardsOpen && toastMessage && (
        <div className="pointer-events-none fixed left-1/2 top-5 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full border-[2.5px] border-[#4A2E1A] bg-[#3B2618]/95 px-4 py-1.5 text-xs font-extrabold text-[#FFFDF5] shadow-lg">
          {toastMessage}
        </div>
      )}
    </>
  );
}
