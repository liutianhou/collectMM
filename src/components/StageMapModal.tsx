import React, { useState } from 'react';
import { X, Lock, Star, Play } from 'lucide-react';
import { CHAPTERS, STAGES, getStagesByChapter } from '../game/stages';
import type { ProgressSave } from '../game/types';

interface StageMapModalProps {
  open: boolean;
  selectedStageId: number;
  progress: ProgressSave;
  onSelectAndStart: (stageId: number) => void;
  onClose: () => void;
}

export const StageMapModal: React.FC<StageMapModalProps> = ({
  open,
  selectedStageId,
  progress,
  onSelectAndStart,
  onClose,
}) => {
  const initialChapter = Math.min(4, Math.max(1, Math.ceil(selectedStageId / 10)));
  const [activeChapter, setActiveChapter] = useState<number>(initialChapter);

  if (!open) return null;

  const totalStars = Object.values(progress.bestStars).reduce((sum, s) => sum + s, 0);
  const maxStars = STAGES.length * 3;
  const chapterMeta = CHAPTERS.find((c) => c.id === activeChapter) ?? CHAPTERS[0];
  const chapterStages = getStagesByChapter(activeChapter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="40关房间地图"
      data-testid="stage-map-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A160A]/65 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-[540px] flex-col rounded-[26px] border-[3.5px] border-[#4A311E] bg-[#F0C674] p-2 shadow-2xl">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] border-2 border-[#C9953F] bg-[#FAF7F0] text-[#4A311E]">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#E4D1B0] bg-[#FFF5DC] px-4 py-3 sm:px-5">
            <div>
              <h2 className="text-lg font-black tracking-wide sm:text-xl">房间关卡地图</h2>
              <div className="mt-0.5 flex items-center gap-3 text-xs font-bold text-[#7C5336]">
                <span>
                  已解锁 <span className="font-display-num text-[#D95724]">{Math.min(progress.highestUnlockedStage, STAGES.length)}</span> / {STAGES.length} 关
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Star className="h-3.5 w-3.5 fill-[#F2B51D] text-[#A86908]" />
                  <span className="font-display-num">{totalStars}/{maxStars}</span>
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭关卡地图"
              className="comic-btn-cream flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#4A311E]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 4 Chapter Tabs */}
          <div className="grid grid-cols-4 gap-1.5 border-b-2 border-[#E4D1B0] bg-[#F5ECDA] px-3 py-2.5" role="tablist" aria-label="章节切换">
            {CHAPTERS.map((ch) => {
              const active = ch.id === activeChapter;
              const unlockedInChapter = progress.highestUnlockedStage >= ch.startStage;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveChapter(ch.id)}
                  className={`flex cursor-pointer flex-col items-center rounded-xl border-2 px-1.5 py-1.5 text-center transition-all ${
                    active
                      ? 'border-[#4A311E] bg-[#FFFDF7] text-[#4A311E] shadow-[0_3px_0_#D95724]'
                      : 'border-[#CBB38D] bg-[#EFE3CC] text-[#7A5536] hover:bg-[#FAF2E1]'
                  }`}
                >
                  <span className="text-xs font-black">第{ch.id}章</span>
                  <span className="font-display-num text-[10px] font-bold opacity-80">
                    {ch.startStage}-{ch.endStage}关{!unlockedInChapter ? ' 🔒' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Chapter Banner */}
          <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
            <span className="text-sm font-black text-[#4A311E]">{chapterMeta.title}</span>
            <span className="text-xs font-bold text-[#8C5B2E]">{chapterMeta.subtitle}</span>
          </div>

          {/* 10 Stage Grid */}
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto px-4 pb-4 pt-1 sm:grid-cols-2">
            {chapterStages.map((stage) => {
              const locked = stage.id > progress.highestUnlockedStage;
              const isSelected = stage.id === selectedStageId;
              const stars = progress.bestStars[stage.id] ?? 0;
              const bestScore = progress.bestScores[stage.id] ?? 0;
              const itemCount = stage.categories.reduce((s, c) => s + c.count, 0);

              return (
                <button
                  key={stage.id}
                  type="button"
                  disabled={locked}
                  data-testid={`map-stage-${stage.id}`}
                  onClick={() => onSelectAndStart(stage.id)}
                  aria-label={locked ? `第${stage.id}关 ${stage.title} 未解锁` : `开始第${stage.id}关 ${stage.title}`}
                  className={`group flex flex-col justify-between rounded-2xl border-[2.5px] p-3 text-left transition-transform ${
                    locked
                      ? 'cursor-not-allowed border-[#D4C3A6] bg-[#EFE6D4]/80 text-[#9B856E] opacity-75'
                      : isSelected
                        ? 'cursor-pointer border-[#4A311E] bg-[#FFF8E2] shadow-[0_4px_0_#D95724] hover:-translate-y-0.5'
                        : 'cursor-pointer border-[#9D7144] bg-[#FFFDF7] shadow-[0_3px_0_rgba(74,49,30,0.18)] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span
                      className={`font-display-num rounded-lg border px-2 py-0.5 text-[11px] font-black ${
                        locked
                          ? 'border-[#C7B596] bg-[#E5DAC5] text-[#8E7963]'
                          : 'border-[#4A311E] bg-[#8AD6C4] text-[#231910]'
                      }`}
                    >
                      第 {stage.id} 关
                    </span>
                    {locked ? (
                      <Lock className="h-4 w-4 text-[#9B856E]" />
                    ) : (
                      <div className="flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${
                              n <= stars ? 'fill-[#F2B51D] text-[#A86908]' : 'fill-[#E5D7BF] text-[#C8B494]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-2">
                    <div className="text-sm font-black text-[#4A311E]">{stage.title}</div>
                    <div className="mt-0.5 text-[11px] font-medium text-[#7C5336]">
                      {stage.categories.length}类 · {itemCount}件杂物
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] font-bold">
                    <span className="font-display-num text-[#8C5B2E]">
                      {bestScore > 0 ? `最高 ${bestScore}` : locked ? '通关前关解锁' : '待挑战'}
                    </span>
                    {!locked && (
                      <span className="inline-flex items-center gap-0.5 text-[#D95724]">
                        <Play className="h-3 w-3 fill-current" />
                        进入
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
