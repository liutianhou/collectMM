import React, { useState } from 'react';
import { Volume2, VolumeX, Lock, Star } from 'lucide-react';
import { STAGES } from '../game/stages';
import type { ProgressSave } from '../game/types';
import titleBgImg from '../assets/images/title_bg_1796179346560.jpg';

interface TitleScreenProps {
  selectedStageId: number;
  progress: ProgressSave;
  muted: boolean;
  onSelectStage: (stageId: number) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

const TITLE_BG_SRC = titleBgImg;

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedStageId,
  progress,
  muted,
  onSelectStage,
  onStart,
  onToggleMute,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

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
            'linear-gradient(95deg, rgba(255, 247, 226, 0.92) 0%, rgba(255, 247, 226, 0.80) 40%, rgba(255, 247, 226, 0.14) 68%, rgba(61, 35, 20, 0.08) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
        style={{
          background: 'linear-gradient(180deg, rgba(61, 35, 20, 0) 0%, rgba(45, 24, 11, 0.62) 100%)',
        }}
      />

      {/* Top-right Sound Toggle */}
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? '开启音效' : '关闭音效'}
          title={muted ? '开启音效 (M)' : '关闭音效 (M)'}
          className="comic-btn-cream flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[#4A311E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95724]"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Left Negative-Space Lockup */}
      <main className="relative z-10 flex h-full w-full flex-col justify-between px-6 pb-5 pt-10 sm:px-12 sm:pt-12 md:px-16">
        <div className="my-auto flex max-w-[470px] flex-col items-start gap-6">
          {/* Bespoke Inline SVG Cartoon Storage-Sign Title Lockup */}
          <div className="w-full max-w-[400px]">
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
                fontFamily="'Noto Sans SC', 'Outfit', sans-serif"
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
                fontFamily="'Noto Sans SC', sans-serif"
              >
                找齐分类装箱 · 清理凌乱房间
              </text>
            </svg>
          </div>

          {/* Room Stage Selector */}
          <div className="w-full max-w-[400px]">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#6E4427]">
              <span>选择房间关卡</span>
              <span className="font-display-num">
                已解锁 {Math.min(progress.highestUnlockedStage, STAGES.length)} / {STAGES.length}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="房间关卡选择">
              {STAGES.map((stage) => {
                const locked = stage.id > progress.highestUnlockedStage;
                const active = selectedStageId === stage.id;
                const stars = progress.bestStars[stage.id] ?? 0;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    disabled={locked}
                    onClick={() => onSelectStage(stage.id)}
                    aria-label={locked ? `第${stage.id}关 未解锁` : `第${stage.id}关 ${stage.title}`}
                    aria-pressed={active}
                    className={`flex min-h-[66px] flex-col items-center justify-center rounded-xl border-[2.5px] px-2 py-2 transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D95724] ${
                      locked
                        ? 'cursor-not-allowed border-[#C4B299] bg-[#E8DEC9]/80 text-[#9B856E] opacity-75'
                        : active
                          ? 'cursor-pointer border-[#4A311E] bg-[#FFFDF7] text-[#4A311E] shadow-[0_4px_0_#D95724] -translate-y-0.5'
                          : 'cursor-pointer border-[#9D7144] bg-[#FAF7F0]/95 text-[#5C351C] hover:-translate-y-0.5 hover:bg-white'
                    }`}
                  >
                    {locked ? (
                      <Lock className="h-4 w-4 text-[#9B856E]" />
                    ) : (
                      <>
                        <span className="whitespace-nowrap text-xs font-black sm:text-sm">{stage.title}</span>
                        <div className="mt-1 flex items-center gap-0.5" aria-hidden="true">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`h-3 w-3 ${
                                n <= stars ? 'fill-[#F2B51D] text-[#A86908]' : 'fill-[#E3D5BC] text-[#C8B494]'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-sm font-bold text-[#5C351C]">
              第 {selectedStageId} 关 · {STAGES.find((s) => s.id === selectedStageId)?.title}
              <span aria-hidden="true" className="mx-1.5 text-[#A47148]">—</span>
              <span className="font-medium text-[#7C5336]">
                {STAGES.find((s) => s.id === selectedStageId)?.subtitle}
              </span>
            </p>
          </div>

          {/* Primary Start CTA */}
          <div>
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="comic-btn-primary min-h-[56px] min-w-[210px] cursor-pointer rounded-2xl px-8 py-3.5 text-xl font-black tracking-wider text-[#FFFDF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A311E]"
            >
              开始收纳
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
