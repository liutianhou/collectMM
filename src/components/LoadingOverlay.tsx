import React from 'react';
import { Sparkles } from 'lucide-react';
import type { RoomStageConfig } from '../game/types';

interface LoadingOverlayProps {
  stage: RoomStageConfig;
}

const LOADING_TIPS = [
  '小贴士：挡住目标的杂物可以先点进暂存格，对应箱子出现会自动飞入！',
  '小贴士：连续把杂物装入收纳箱可触发高额连击加分！',
  '小贴士：遇到藏得深的杂物，点左上角提示灯泡可高亮定位！',
  '小贴士：完成每日签到与任务可获得免费「装满」和「提示」道具！',
];

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ stage }) => {
  const tip = LOADING_TIPS[(stage.id - 1) % LOADING_TIPS.length];

  return (
    <div
      data-testid="loading-overlay"
      role="status"
      aria-live="polite"
      aria-label={`正在进入第${stage.id}关 ${stage.title}`}
      className="studio-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center p-6"
    >
      <div className="w-full max-w-[360px] rounded-[28px] border-[3.5px] border-[#4A311E] bg-[#F0C674] p-2.5 shadow-[0_14px_34px_rgba(74,49,30,0.28)]">
        <div className="flex flex-col items-center rounded-[20px] border-2 border-[#C9953F] bg-[#FAF7F0] px-6 py-7 text-center text-[#4A311E]">
          {/* Animated Bouncing Cartoon Storage Bin SVG */}
          <div className="relative mb-4 flex h-24 w-28 items-center justify-center">
            {/* Floating sparkle stars */}
            <Sparkles className="anim-loading-float-1 absolute -left-2 top-1 h-5 w-5 text-[#F0A52B]" />
            <Sparkles className="anim-loading-float-2 absolute -right-1 top-3 h-4 w-4 text-[#58A67D]" />

            <svg
              viewBox="0 0 120 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="anim-loading-box h-22 w-26 drop-shadow-[0_6px_0_rgba(74,49,30,0.18)]"
              aria-hidden="true"
            >
              {/* Little jumping items peeking out of box */}
              <circle cx="42" cy="30" r="11" fill="#F29B7E" stroke="#4A311E" strokeWidth="3" />
              <rect x="60" y="18" width="18" height="24" rx="5" fill="#8AD6C4" stroke="#4A311E" strokeWidth="3" />
              {/* Open storage bin body */}
              <rect x="14" y="34" width="92" height="56" rx="12" fill="#FAF7F0" stroke="#4A311E" strokeWidth="3.5" />
              <rect x="20" y="40" width="80" height="12" rx="4" fill="#E4DFD3" stroke="#75583D" strokeWidth="2" />
              {/* Mint badge */}
              <rect x="42" y="66" width="36" height="14" rx="5" fill="#8AD6C4" stroke="#4A311E" strokeWidth="2.2" />
            </svg>
          </div>

          <div className="rounded-full border-2 border-[#C9953F] bg-[#FFF4D4] px-3 py-0.5 text-xs font-extrabold text-[#8C5B2E]">
            {stage.chapterTitle}
          </div>

          <h2 className="mt-2.5 text-2xl font-black tracking-wide text-[#4A311E]">
            第 {stage.id} 关 · {stage.title}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#7C5336]">{stage.subtitle}</p>

          {/* Smooth GPU Progress Bar */}
          <div className="mt-5 h-3.5 w-full overflow-hidden rounded-full border-2 border-[#4A311E] bg-[#E8DEC9] p-0.5">
            <div className="anim-loading-bar h-full w-full origin-left rounded-full bg-gradient-to-r from-[#8AD6C4] via-[#5CC79B] to-[#F0A52B]" />
          </div>
          <div className="mt-2 text-xs font-extrabold tracking-wider text-[#8C5B2E]">正在布置房间杂物...</div>

          <p className="mt-4 rounded-xl border border-[#DFC7A2] bg-[#FFF8E6] px-3 py-2 text-[11px] font-bold leading-relaxed text-[#6E4427]">
            {tip}
          </p>
        </div>
      </div>
    </div>
  );
};
