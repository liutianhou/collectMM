import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Star,
  Map,
  Gift,
  Coins,
  ChevronLeft,
  ChevronRight,
  Trophy,
} from 'lucide-react';
import { STAGES, getStageById } from '../game/stages';
import { countClaimableRewards, getTodayDateKey } from '../game/progression';
import type { ProgressSave } from '../game/types';
import type { RewardsTab } from './RewardsHubModal';
import titleBgImg from '../assets/images/title_bg_1796179346560.jpg';

interface TitleScreenProps {
  selectedStageId: number;
  progress: ProgressSave;
  muted: boolean;
  onSelectStage: (stageId: number) => void;
  onOpenStageMap: () => void;
  onOpenRewards: (tab: RewardsTab) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

const TITLE_BG_SRC = titleBgImg;

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedStageId,
  progress,
  muted,
  onSelectStage,
  onOpenStageMap,
  onOpenRewards,
  onStart,
  onToggleMute,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const stage = getStageById(selectedStageId);
  const maxUnlocked = Math.min(STAGES.length, Math.max(1, progress.highestUnlockedStage));
  const stageStars = progress.bestStars[stage.id] ?? 0;
  const totalStars = Object.values(progress.bestStars).reduce((sum, s) => sum + s, 0);
  const claimCounts = countClaimableRewards(progress, getTodayDateKey());

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#EFE4D0]">
      {!imgFailed ? (
        <img
          src={TITLE_BG_SRC}
          alt="温馨日式杂货房间插画背景"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-right md:object-center"
        />
      ) : (
        <div className="studio-backdrop absolute inset-0" />
      )}

      {/* Calm warm scrim over left negative space for high contrast */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(255, 247, 226, 0.93) 0%, rgba(255, 247, 226, 0.82) 44%, rgba(255, 247, 226, 0.16) 70%, rgba(61, 35, 20, 0.08) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
        style={{
          background: 'linear-gradient(180deg, rgba(61, 35, 20, 0) 0%, rgba(45, 24, 11, 0.62) 100%)',
        }}
      />

      {/* Top-right Compact Meta Bar: Coins, Daily Rewards/Tasks/Achievements, Sound */}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-2 sm:right-6 sm:top-5">
        <div
          data-testid="title-coins"
          className="flex h-10 items-center gap-1.5 rounded-xl border-[2.5px] border-[#4A311E] bg-[#FFFDF7]/95 px-3 text-xs font-black text-[#4A311E] shadow-[0_3px_0_#9D7144] sm:h-11 sm:text-sm"
        >
          <Coins className="h-4 w-4 text-[#E59C1B]" />
          <span className="font-display-num">{progress.coins}</span>
        </div>

        <button
          type="button"
          data-testid="open-rewards-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenRewards(claimCounts.login > 0 ? 'login' : claimCounts.tasks > 0 ? 'tasks' : 'achievements');
          }}
          aria-label={claimCounts.total > 0 ? `福利与成就中心，有${claimCounts.total}项奖励可领取` : '福利与成就中心'}
          className="comic-btn-cream relative flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-black text-[#4A311E] sm:h-11 sm:px-3.5 sm:text-sm"
        >
          <Gift className="h-4 w-4 text-[#D95724]" />
          <span>福利</span>
          {claimCounts.total > 0 && (
            <span className="font-display-num absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#FFFDF7] bg-[#E0432F] px-1 text-[10px] font-black text-white shadow-sm">
              {claimCounts.total}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? '开启音效' : '关闭音效'}
          title={muted ? '开启音效 (M)' : '关闭音效 (M)'}
          className="comic-btn-cream flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#4A311E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95724] sm:h-11 sm:w-11"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Left Negative-Space Lockup */}
      <main className="relative z-10 flex h-full w-full flex-col justify-between px-5 pb-5 pt-16 sm:px-12 sm:pt-14 md:px-16">
        <div className="my-auto flex max-w-[460px] flex-col items-start gap-5">
          {/* Bespoke Inline SVG Cartoon Storage-Sign Title Lockup */}
          <div className="w-full max-w-[380px]">
            <svg
              viewBox="0 0 420 148"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full drop-shadow-[0_12px_20px_rgba(74,40,18,0.22)]"
              role="img"
              aria-label="疯狂收杂物"
            >
              <path d="M110 24L210 5L310 24" stroke="#8C542A" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="210" cy="7" r="4.5" fill="#EFC46E" stroke="#4A311E" strokeWidth="2.2" />

              <rect x="14" y="22" width="392" height="114" rx="22" fill="#EFC46E" stroke="#4A311E" strokeWidth="4.5" />
              <rect x="23" y="31" width="374" height="96" rx="15" fill="#FAF7F0" stroke="#C9953F" strokeWidth="2.5" />

              <circle cx="38" cy="46" r="4" fill="#8AD6C4" stroke="#4A311E" strokeWidth="1.8" />
              <circle cx="382" cy="46" r="4" fill="#8AD6C4" stroke="#4A311E" strokeWidth="1.8" />
              <circle cx="38" cy="112" r="4" fill="#8AD6C4" stroke="#4A311E" strokeWidth="1.8" />
              <circle cx="382" cy="112" r="4" fill="#8AD6C4" stroke="#4A311E" strokeWidth="1.8" />

              <text
                x="210"
                y="92"
                textAnchor="middle"
                fill="#4A311E"
                fontSize="54"
                fontWeight="900"
                letterSpacing="4"
                fontFamily="'PingFang SC', 'Noto Sans SC', sans-serif"
                style={{ paintOrder: 'stroke fill' }}
                stroke="#FFFDF7"
                strokeWidth="7"
              >
                疯狂收杂物
              </text>
              <text
                x="210"
                y="117"
                textAnchor="middle"
                fill="#8C5B2E"
                fontSize="13.5"
                fontWeight="700"
                letterSpacing="4"
                fontFamily="'PingFang SC', 'Noto Sans SC', sans-serif"
              >
                40关治愈收纳 · 分类装箱大作战
              </text>
            </svg>
          </div>

          {/* Compact 40-Stage Room Selector Card */}
          <div className="w-full max-w-[396px] rounded-2xl border-[2.5px] border-[#4A311E] bg-[#FAF7F0]/95 p-3.5 shadow-[0_4px_0_rgba(74,49,30,0.22)]">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#7C5336]">
              <span>{stage.chapterTitle}</span>
              <div className="flex items-center gap-2.5">
                <span className="font-display-num">
                  进度 {maxUnlocked}/{STAGES.length}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#A86908]">
                  <Star className="h-3.5 w-3.5 fill-[#F2B51D] text-[#A86908]" />
                  <span className="font-display-num">{totalStars}</span>
                </span>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={selectedStageId <= 1}
                onClick={() => onSelectStage(Math.max(1, selectedStageId - 1))}
                aria-label="上一关"
                className="comic-btn-cream flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#4A311E] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="min-w-0 flex-1 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="font-display-num rounded-md border border-[#4A311E] bg-[#8AD6C4] px-1.5 py-0.5 text-[11px] font-black text-[#231910]">
                    第 {stage.id} 关
                  </span>
                  <span className="truncate text-base font-black text-[#4A311E]">{stage.title}</span>
                </div>
                <div className="mt-1 flex items-center justify-center gap-1" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${
                        n <= stageStars ? 'fill-[#F2B51D] text-[#A86908]' : 'fill-[#E3D5BC] text-[#C8B494]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={selectedStageId >= maxUnlocked}
                onClick={() => onSelectStage(Math.min(maxUnlocked, selectedStageId + 1))}
                aria-label="下一关"
                className="comic-btn-cream flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#4A311E] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 truncate text-center text-xs font-medium text-[#7C5336]">{stage.subtitle}</p>
          </div>

          {/* Primary Start CTA + Compact 40-Stage Map & Achievements Buttons */}
          <div className="flex w-full max-w-[396px] flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="comic-btn-primary min-h-[54px] flex-1 cursor-pointer rounded-2xl px-7 py-3 text-lg font-black tracking-wider text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A311E] sm:text-xl"
            >
              开始收纳
            </button>

            <button
              type="button"
              data-testid="open-stage-map-btn"
              onClick={onOpenStageMap}
              aria-label="打开40关房间地图"
              className="comic-btn-cream flex min-h-[54px] cursor-pointer items-center gap-1.5 rounded-2xl px-4 py-3 text-sm font-black text-[#4A311E]"
            >
              <Map className="h-4 w-4 text-[#4C78A8]" />
              <span>选关</span>
            </button>

            <button
              type="button"
              data-testid="open-achievements-btn"
              onClick={() => onOpenRewards('achievements')}
              aria-label="查看成就殿堂"
              className="comic-btn-cream flex min-h-[54px] cursor-pointer items-center gap-1.5 rounded-2xl px-3.5 py-3 text-sm font-black text-[#4A311E]"
            >
              <Trophy className="h-4 w-4 text-[#D98C16]" />
              <span className="hidden sm:inline">成就</span>
            </button>
          </div>
        </div>

        {/* Single flat borderless control hint */}
        <footer className="text-center text-xs font-medium tracking-wide text-[#FFF7E8]/95 drop-shadow-[0_1px_2px_rgba(30,15,5,0.75)] sm:text-left sm:text-sm">
          拖拽或点击杂物放入对应收纳箱 · 挡路杂物可先放暂存格 · 按 H 提示 · Esc 暂停
        </footer>
      </main>
    </div>
  );
};
