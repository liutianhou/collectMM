import React from 'react';
import { Star, Play, RotateCcw, Home, ArrowRight } from 'lucide-react';
import { STAGES } from '../game/stages';
import type { GamePhase, RunSummary } from '../game/types';

interface StatusModalProps {
  phase: GamePhase;
  summary: RunSummary | null;
  stageId: number;
  stageTitle: string;
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onReturnTitle: () => void;
}

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  phase,
  summary,
  stageId,
  stageTitle,
  onResume,
  onRestart,
  onNextStage,
  onReturnTitle,
}) => {
  if (phase !== 'paused' && phase !== 'gameover') return null;

  const isPaused = phase === 'paused';
  const isVictory = phase === 'gameover' && summary?.outcome === 'victory';
  const hasNextStage = isVictory && summary && summary.stageId < STAGES.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPaused ? '游戏已暂停' : isVictory ? '房间收纳完成' : '收纳挑战结束'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A160A]/65 p-4"
    >
      <div className="w-full max-w-[390px] rounded-[26px] border-[3.5px] border-[#4A311E] bg-[#F0C674] p-2.5 shadow-2xl">
        <div className="flex flex-col items-center rounded-[18px] border-2 border-[#C9953F] bg-[#FAF7F0] px-6 py-6 text-center text-[#4A311E]">
          {isPaused ? (
            <>
              <h2 className="text-2xl font-black tracking-wide">暂停整理</h2>
              <p className="mt-1 text-sm font-medium text-[#7A5536]">
                第 {stageId} 关 · {stageTitle}
              </p>

              <div className="mt-6 flex w-full flex-col gap-3">
                <button
                  type="button"
                  onClick={onResume}
                  className="comic-btn-primary flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-black text-white"
                >
                  <Play className="h-5 w-5 fill-current" />
                  继续收纳
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={onRestart}
                    className="comic-btn-cream flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
                  >
                    <RotateCcw className="h-4 w-4" />
                    重新开始
                  </button>
                  <button
                    type="button"
                    onClick={onReturnTitle}
                    className="comic-btn-cream flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
                  >
                    <Home className="h-4 w-4" />
                    返回首页
                  </button>
                </div>
              </div>
            </>
          ) : summary ? (
            <>
              {isVictory && (
                <div className="mb-3 flex items-center justify-center gap-2" aria-label={`获得 ${summary.stars} 星评价`}>
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`h-10 w-10 ${n === 2 ? '-translate-y-1.5 h-12 w-12' : ''} ${
                        n <= summary.stars
                          ? 'fill-[#F2B51D] text-[#8F5907] drop-shadow-[0_3px_0_rgba(143,89,7,0.4)]'
                          : 'fill-[#E2D3B8] text-[#BFA886]'
                      }`}
                    />
                  ))}
                </div>
              )}

              <h2 className="text-2xl font-black tracking-wide">
                {isVictory
                  ? '房间焕然一新'
                  : summary.defeatReason === 'tray_full'
                    ? '暂存格已满'
                    : '收纳时间到'}
              </h2>
              <p className="mt-1 text-sm font-medium text-[#7A5536]">
                第 {summary.stageId} 关 · {summary.stageTitle}
                {summary.isNewBest && isVictory ? ' · 刷新最高分' : ''}
              </p>

              {/* 3 Tabular Stat Tiles */}
              <div className="mt-5 grid w-full grid-cols-3 gap-2.5">
                <div className="rounded-xl border-2 border-[#DFC7A2] bg-[#F5ECDA] px-2 py-2.5">
                  <div className="text-[11px] font-bold text-[#855A38]">本局得分</div>
                  <div className="font-display-num mt-0.5 text-lg font-extrabold">{summary.score}</div>
                </div>
                <div className="rounded-xl border-2 border-[#DFC7A2] bg-[#F5ECDA] px-2 py-2.5">
                  <div className="text-[11px] font-bold text-[#855A38]">
                    {isVictory ? '整理用时' : '完成箱数'}
                  </div>
                  <div className="font-display-num mt-0.5 text-lg font-extrabold">
                    {isVictory
                      ? formatElapsed(summary.elapsedSec)
                      : `${summary.completedBoxes}/${summary.totalCategories}`}
                  </div>
                </div>
                <div className="rounded-xl border-2 border-[#DFC7A2] bg-[#F5ECDA] px-2 py-2.5">
                  <div className="text-[11px] font-bold text-[#855A38]">
                    {isVictory ? '最高连击' : '已收杂物'}
                  </div>
                  <div className="font-display-num mt-0.5 text-lg font-extrabold">
                    {isVictory
                      ? `x${Math.max(1, summary.maxCombo)}`
                      : `${summary.collectedItems}/${summary.totalItems}`}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex w-full flex-col gap-3">
                {hasNextStage ? (
                  <button
                    type="button"
                    data-start="true"
                    onClick={onNextStage}
                    className="comic-btn-primary flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-black text-white"
                  >
                    下一关
                    <ArrowRight className="h-5 w-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    data-start="true"
                    onClick={onRestart}
                    className="comic-btn-primary flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-black text-white"
                  >
                    <RotateCcw className="h-5 w-5" />
                    {isVictory ? '再整理一次' : '重新挑战'}
                  </button>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {hasNextStage ? (
                    <button
                      type="button"
                      onClick={onRestart}
                      className="comic-btn-cream flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
                    >
                      <RotateCcw className="h-4 w-4" />
                      重玩本关
                    </button>
                  ) : (
                    <div className="flex items-center justify-center text-xs font-bold text-[#855A38]">
                      历史最高 {summary.bestScore}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={onReturnTitle}
                    className="comic-btn-cream flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
                  >
                    <Home className="h-4 w-4" />
                    返回首页
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
