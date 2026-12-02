import React, { useEffect, useState } from 'react';
import { Hand, Sparkles, X, Check } from 'lucide-react';
import { CATEGORIES } from '../game/categories';
import type { CollectionBoardState } from '../game/types';

export type TutorialStep = 1 | 2 | 3;

interface OnboardingGuideProps {
  step: TutorialStep;
  board: CollectionBoardState;
  onAdvanceManual: () => void;
  onComplete: () => void;
}

interface PointerPos {
  x: number;
  y: number;
  label: string;
}

/**
 * Interactive 3-step live tutorial overlay for first-time players:
 * Step 1: Points directly at an uncovered item matching Box 0 (tap or drag to collect!)
 * Step 2: Points directly at a non-matching item + explains the Holding Tray auto-sweep
 * Step 3: Highlights the "装满" & "解锁第3箱" helpers, then launches freely into play
 */
export const OnboardingGuide: React.FC<OnboardingGuideProps> = ({
  step,
  board,
  onAdvanceManual,
  onComplete,
}) => {
  const [pointer, setPointer] = useState<PointerPos | null>(null);

  const box0Cat = board.boxes[0]?.categoryId ?? 'handbag';
  const box0Label = CATEGORIES[box0Cat]?.label ?? '手提包';

  useEffect(() => {
    const locateTarget = () => {
      if (step === 1 || step === 2) {
        const activeCats = new Set(
          board.boxes.filter((b) => !b.locked && b.categoryId).map((b) => b.categoryId!),
        );
        const buttons = Array.from(
          document.querySelectorAll<HTMLButtonElement>('[data-testid^="room-item-"]'),
        );
        // Prefer highest zIndex unobstructed item
        buttons.sort((a, b) => Number(getComputedStyle(b).zIndex || 0) - Number(getComputedStyle(a).zIndex || 0));

        let targetBtn: HTMLButtonElement | null = null;
        for (const btn of buttons) {
          const cat = btn.getAttribute('data-category');
          const matchesStep = step === 1 ? cat === box0Cat : Boolean(cat && !activeCats.has(cat as typeof box0Cat));
          if (!matchesStep) continue;
          const r = btn.getBoundingClientRect();
          if (r.width < 10 || r.height < 10) continue;
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const hit = document.elementFromPoint(cx, cy);
          if (hit && (hit === btn || btn.contains(hit))) {
            targetBtn = btn;
            break;
          }
        }
        // Fallback: any matching button
        if (!targetBtn) {
          targetBtn =
            buttons.find((btn) => {
              const cat = btn.getAttribute('data-category');
              return step === 1 ? cat === box0Cat : Boolean(cat && !activeCats.has(cat as typeof box0Cat));
            }) ?? null;
        }

        if (targetBtn) {
          const r = targetBtn.getBoundingClientRect();
          setPointer({
            x: r.left + r.width / 2,
            y: r.top + r.height / 2,
            label: step === 1 ? `点选这个${box0Label}` : '点选移入暂存格',
          });
          return;
        }
      } else if (step === 3) {
        const box2 = document.querySelector<HTMLElement>('[data-testid="storage-box-2"]');
        if (box2) {
          const r = box2.getBoundingClientRect();
          setPointer({
            x: r.left + r.width / 2,
            y: r.top + r.height / 2 + 12,
            label: '可免费开启第3箱',
          });
          return;
        }
      }
      setPointer(null);
    };

    const raf = window.requestAnimationFrame(locateTarget);
    const tid = window.setTimeout(locateTarget, 160);
    window.addEventListener('resize', locateTarget);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(tid);
      window.removeEventListener('resize', locateTarget);
    };
  }, [step, board.roomItems.length, board.boxes, box0Cat, box0Label]);

  const stepContent =
    step === 1
      ? {
          badge: '新手引导 1 / 3',
          title: `点击或拖拽「${box0Label}」装箱`,
          desc: `上方收纳箱正在收集【${box0Label}】，点一下高亮的${box0Label}，看它飞进收纳箱！`,
        }
      : step === 2
        ? {
            badge: '新手引导 2 / 3',
            title: '挡路杂物先放「暂存格」',
            desc: '点选其他品类的杂物会飞入中间暂存格，等对应收纳箱出现时会自动飞入哦！',
          }
        : {
            badge: '新手引导 3 / 3',
            title: '巧用「装满」与「第3收纳箱」',
            desc: '卡关时可点箱子左上角「装满」一键吸齐，或点右上角免费开启第 3 个收纳箱！',
          };

  return (
    <div
      data-testid="onboarding-guide"
      data-step={step}
      className="pointer-events-none fixed inset-0 z-40"
    >
      {/* Live Bouncing Target Ring & Viewport-Clamped Hand Pointer on the actual item/box */}
      {pointer && (() => {
        const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
        const clampedLabelX = Math.min(Math.max(pointer.x, 86), vw - 86);
        return (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-40 -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${pointer.x}px`,
                top: `${pointer.y}px`,
              }}
            >
              <div className="anim-hint-pulse h-20 w-20 rounded-full border-[3.5px] border-[#FF7A2F] bg-[#FFE478]/25 shadow-[0_0_20px_rgba(255,168,38,0.85)]" />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-40 -translate-x-1/2"
              style={{
                left: `${clampedLabelX}px`,
                top: `${pointer.y + 38}px`,
              }}
            >
              <div className="anim-guide-hand flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#4A311E] bg-[#FFFDF7] px-2.5 py-1 text-xs font-black text-[#D95724] shadow-md">
                <Hand className="h-4 w-4 -rotate-12 fill-[#FFD19C] text-[#4A311E]" />
                <span>{pointer.label}</span>
              </div>
            </div>
          </>
        );
      })()}

      {/* Compact Non-Blocking Bottom Coaching Banner */}
      <div className="pointer-events-auto fixed inset-x-0 bottom-3 z-50 mx-auto w-[calc(100%-24px)] max-w-[460px]">
        <div className="rounded-2xl border-[3px] border-[#4A311E] bg-[#F0C674] p-1.5 shadow-[0_10px_28px_rgba(42,22,10,0.36)]">
          <div className="rounded-xl border-2 border-[#C9953F] bg-[#FFFDF7] px-4 py-3 text-[#4A311E]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#4A311E] bg-[#8AD6C4] px-2.5 py-0.5 text-[11px] font-black text-[#231910]">
                  <Sparkles className="h-3 w-3" />
                  {stepContent.badge}
                </span>
                {/* Progress dots */}
                <div className="flex items-center gap-1" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className={`h-2 rounded-full transition-all ${
                        n === step ? 'w-5 bg-[#D95724]' : n < step ? 'w-2 bg-[#58A67D]' : 'w-2 bg-[#DFC7A2]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onComplete}
                aria-label="跳过新手引导"
                className="flex cursor-pointer items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold text-[#8C5B2E] hover:bg-[#F5ECDA]"
              >
                <span>跳过</span>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <h3 className="mt-2 text-base font-black leading-snug text-[#4A311E]">{stepContent.title}</h3>
            <p className="mt-1 text-xs font-medium leading-relaxed text-[#6E4427]">{stepContent.desc}</p>

            <div className="mt-3 flex items-center justify-end gap-2">
              {step < 3 ? (
                <button
                  type="button"
                  data-testid="guide-next-btn"
                  onClick={onAdvanceManual}
                  className="comic-btn-cream cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-[#4A311E]"
                >
                  下一步
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="guide-finish-btn"
                  onClick={onComplete}
                  className="comic-btn-primary flex cursor-pointer items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-black text-white"
                >
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                  <span>我知道了，开始整理</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
