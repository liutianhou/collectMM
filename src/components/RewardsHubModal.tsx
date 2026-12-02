import React, { useState } from 'react';
import { X, CalendarDays, ClipboardList, Trophy, Check, Coins, Sparkles, Gift } from 'lucide-react';
import {
  ACHIEVEMENT_DEFS,
  DAILY_LOGIN_REWARDS,
  DAILY_TASK_DEFS,
  canClaimDailyLogin,
  countClaimableRewards,
  getDailyTaskProgressValue,
  getNextLoginDay,
  getTodayDateKey,
  isAchievementUnlocked,
} from '../game/progression';
import type { ProgressSave } from '../game/types';

export type RewardsTab = 'login' | 'tasks' | 'achievements';

interface RewardsHubModalProps {
  open: boolean;
  initialTab?: RewardsTab;
  progress: ProgressSave;
  onClaimDailyLogin: () => void;
  onClaimDailyTask: (taskId: string) => void;
  onClaimAchievement: (achievementId: string) => void;
  onClose: () => void;
}

export const RewardsHubModal: React.FC<RewardsHubModalProps> = ({
  open,
  initialTab = 'login',
  progress,
  onClaimDailyLogin,
  onClaimDailyTask,
  onClaimAchievement,
  onClose,
}) => {
  const [tab, setTab] = useState<RewardsTab>(initialTab);

  // Sync tab when modal re-opens with a requested initialTab
  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const todayKey = getTodayDateKey();
  const counts = countClaimableRewards(progress, todayKey);
  const canSignToday = canClaimDailyLogin(progress, todayKey);
  const nextDay = getNextLoginDay(progress, todayKey);
  const claimedCountThisCycle = progress.dailyLogin.cycleCount;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="福利中心：每日签到、每日任务与成就"
      data-testid="rewards-hub-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A160A]/65 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-[520px] flex-col rounded-[26px] border-[3.5px] border-[#4A311E] bg-[#F0C674] p-2 shadow-2xl">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] border-2 border-[#C9953F] bg-[#FAF7F0] text-[#4A311E]">
          {/* Header & Coin/Bonus-Tool Inventory */}
          <div className="flex items-center justify-between border-b-2 border-[#E4D1B0] bg-[#FFF5DC] px-4 py-3 sm:px-5">
            <div>
              <h2 className="text-lg font-black tracking-wide sm:text-xl">福利与成就中心</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-[#7A5536]">
                <span
                  data-testid="hub-coins-value"
                  className="inline-flex items-center gap-1 rounded-full border border-[#C9953F] bg-[#FFFDF7] px-2.5 py-0.5 text-[#9A5B13]"
                >
                  <Coins className="h-3.5 w-3.5 text-[#E59C1B]" />
                  <span className="font-display-num font-black">{progress.coins}</span> 金币
                </span>
                <span className="rounded-full border border-[#D4BFA0] bg-[#FFFDF7] px-2 py-0.5 text-[11px]">
                  道具库：装满+{progress.bonusTools.autoFill} · 提示+{progress.bonusTools.hint} · 撤回+{progress.bonusTools.undo}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭福利中心"
              className="comic-btn-cream flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#4A311E]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 3 Tab Switcher */}
          <div className="grid grid-cols-3 gap-2 border-b-2 border-[#E4D1B0] bg-[#F5ECDA] px-3 py-2.5" role="tablist">
            {(
              [
                { id: 'login', label: '每日签到', icon: CalendarDays, badge: counts.login },
                { id: 'tasks', label: '每日任务', icon: ClipboardList, badge: counts.tasks },
                { id: 'achievements', label: '成就殿堂', icon: Trophy, badge: counts.achievements },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`rewards-tab-${item.id}`}
                  onClick={() => setTab(item.id)}
                  className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-xs font-black transition-all sm:text-sm ${
                    active
                      ? 'border-[#4A311E] bg-[#FFFDF7] text-[#4A311E] shadow-[0_3px_0_#D95724]'
                      : 'border-[#CBB38D] bg-[#EFE3CC] text-[#7A5536] hover:bg-[#FAF2E1]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="font-display-num absolute -right-1 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#FFFDF7] bg-[#E0432F] px-1 text-[10px] font-black text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content Body */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {/* ========= TAB 1: 7-DAY DAILY LOGIN ========= */}
            {tab === 'login' && (
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between rounded-xl border-2 border-[#DFC7A2] bg-[#FFF8E6] px-3.5 py-2.5 text-xs font-bold text-[#6E4427]">
                  <span>累计签到 {progress.lifetimeStats.totalLoginDays} 天 · 奖励道具将在下一局自动生效</span>
                  <Gift className="h-4 w-4 shrink-0 text-[#D95724]" />
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {DAILY_LOGIN_REWARDS.map((item) => {
                    const isDay7 = item.day === 7;
                    const alreadyClaimed = canSignToday
                      ? item.day <= (claimedCountThisCycle % 7)
                      : item.day <= claimedCountThisCycle;
                    const isTodayTarget = canSignToday && item.day === nextDay;

                    return (
                      <div
                        key={item.day}
                        data-testid={`login-day-${item.day}`}
                        className={`relative flex flex-col items-center justify-between rounded-2xl border-2 p-2.5 text-center ${
                          isDay7 ? 'col-span-2' : ''
                        } ${
                          alreadyClaimed
                            ? 'border-[#78B99B] bg-[#ECFBF3]'
                            : isTodayTarget
                              ? 'border-[#D95724] bg-[#FFF4DC] ring-2 ring-[#F0A52B]/65'
                              : 'border-[#D7C2A0] bg-[#FFFDF7]'
                        }`}
                      >
                        <span className="text-[11px] font-black text-[#6E4427]">{item.label}</span>
                        <div className="my-1.5 flex items-center justify-center gap-1 text-base font-black text-[#C47C10]">
                          <Coins className="h-4 w-4 text-[#E59C1B]" />
                          <span className="font-display-num">{item.reward.coins}</span>
                        </div>
                        <span className="text-[10px] font-bold leading-tight text-[#7C5336]">{item.rewardText}</span>

                        {alreadyClaimed && (
                          <span className="mt-1.5 inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-[#58A67D] px-1.5 py-0.5 text-[10px] font-black text-white">
                            <Check className="h-2.5 w-2.5 shrink-0 stroke-[3]" />
                            已领
                          </span>
                        )}
                        {isTodayTarget && (
                          <span className="mt-1.5 whitespace-nowrap rounded-full bg-[#D95724] px-1.5 py-0.5 text-[10px] font-black text-white">
                            今日可领
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!canSignToday}
                  data-testid="claim-daily-login-btn"
                  onClick={onClaimDailyLogin}
                  className={`mt-1 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-black ${
                    canSignToday
                      ? 'comic-btn-primary cursor-pointer text-white'
                      : 'cursor-not-allowed border-2 border-[#CBB99B] bg-[#E8DEC9] text-[#8E7963]'
                  }`}
                >
                  {canSignToday ? (
                    <>
                      <Sparkles className="h-5 w-5" />
                      <span>领取第 {nextDay} 天签到奖励</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-5 w-5" />
                      <span>今日已签到，明天再来哦</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* ========= TAB 2: DAILY TASKS ========= */}
            {tab === 'tasks' && (
              <div className="flex flex-col gap-2.5">
                {DAILY_TASK_DEFS.map((task) => {
                  const curVal = Math.min(task.target, getDailyTaskProgressValue(progress, task.id, todayKey));
                  const ratio = Math.min(1, curVal / task.target);
                  const claimed = progress.dailyTasks.claimedIds.includes(task.id);
                  const ready = curVal >= task.target && !claimed;

                  return (
                    <div
                      key={task.id}
                      data-testid={`daily-task-${task.id}`}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3 ${
                        claimed
                          ? 'border-[#B6D8C5] bg-[#F1FBF5]'
                          : ready
                            ? 'border-[#D95724] bg-[#FFF6E3]'
                            : 'border-[#DFC7A2] bg-[#FFFDF7]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-black text-[#4A311E]">{task.title}</span>
                          <span className="font-display-num text-xs font-extrabold text-[#7C5336]">
                            {curVal}/{task.target}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EAE0CE]">
                          <div
                            className={`h-full w-full origin-left rounded-full transition-transform ${
                              claimed || ready ? 'bg-[#58A67D]' : 'bg-[#F0A52B]'
                            }`}
                            style={{ transform: `scaleX(${ratio.toFixed(3)})` }}
                          />
                        </div>
                        <div className="mt-1.5 text-[11px] font-bold text-[#9A5B13]">奖励：{task.rewardText}</div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimDailyTask(task.id)}
                        className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-black ${
                          ready
                            ? 'comic-btn-primary cursor-pointer text-white'
                            : claimed
                              ? 'cursor-default border-2 border-[#78B99B] bg-[#DFF6EA] text-[#26734D]'
                              : 'cursor-not-allowed border-2 border-[#D4C3A6] bg-[#EFE6D4] text-[#9B856E]'
                        }`}
                      >
                        {claimed ? '已领取' : ready ? '领取' : '进行中'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ========= TAB 3: ACHIEVEMENTS ========= */}
            {tab === 'achievements' && (
              <div className="flex flex-col gap-2.5">
                {ACHIEVEMENT_DEFS.map((ach) => {
                  const curVal = Math.min(ach.target, progress.lifetimeStats[ach.statKey]);
                  const ratio = Math.min(1, curVal / ach.target);
                  const unlocked = isAchievementUnlocked(progress, ach);
                  const claimed = progress.claimedAchievementIds.includes(ach.id);
                  const ready = unlocked && !claimed;

                  return (
                    <div
                      key={ach.id}
                      data-testid={`achievement-${ach.id}`}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3 ${
                        claimed
                          ? 'border-[#B6D8C5] bg-[#F1FBF5]'
                          : ready
                            ? 'border-[#D95724] bg-[#FFF6E3]'
                            : 'border-[#DFC7A2] bg-[#FFFDF7]'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 ${
                            unlocked
                              ? 'border-[#A86908] bg-[#FFE484] text-[#8F5304]'
                              : 'border-[#CBB99B] bg-[#EFE6D4] text-[#9B856E]'
                          }`}
                        >
                          <Trophy className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-black text-[#4A311E]">{ach.title}</span>
                            <span className="font-display-num text-xs font-extrabold text-[#7C5336]">
                              {curVal}/{ach.target}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] font-medium text-[#7C5336]">{ach.description}</p>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EAE0CE]">
                            <div
                              className={`h-full w-full origin-left rounded-full transition-transform ${
                                unlocked ? 'bg-[#58A67D]' : 'bg-[#8AD6C4]'
                              }`}
                              style={{ transform: `scaleX(${ratio.toFixed(3)})` }}
                            />
                          </div>
                          <div className="mt-1 text-[11px] font-bold text-[#9A5B13]">奖励：{ach.rewardText}</div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimAchievement(ach.id)}
                        className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-black ${
                          ready
                            ? 'comic-btn-primary cursor-pointer text-white'
                            : claimed
                              ? 'cursor-default border-2 border-[#78B99B] bg-[#DFF6EA] text-[#26734D]'
                              : 'cursor-not-allowed border-2 border-[#D4C3A6] bg-[#EFE6D4] text-[#9B856E]'
                        }`}
                      >
                        {claimed ? '已领取' : ready ? '领取' : '未达成'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
