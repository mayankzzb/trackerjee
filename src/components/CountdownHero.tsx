import { useEffect, useState } from 'react';
import { Calendar, Check, X } from 'lucide-react';
import { EXAM_PRESETS } from '../data/syllabus';
import { FIELD_LIMITS, type ExamTarget } from '../types';

interface CountdownHeroProps {
  target: ExamTarget;
  onUpdateTarget: (next: ExamTarget) => void;
  completedChapters: number;
  totalChapters: number;
  completedMilestones: number;
  totalMilestones: number;
  completedTests: number;
  totalTests: number;
  syncLabel: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function computeTimeLeft(examDate: string): TimeLeft {
  const targetMs = new Date(`${examDate}T09:00:00`).getTime();
  const diff = targetMs - Date.now();
  if (Number.isNaN(targetMs) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownHero({
  target,
  onUpdateTarget,
  completedChapters,
  totalChapters,
  completedMilestones,
  totalMilestones,
  completedTests,
  totalTests,
  syncLabel,
}: CountdownHeroProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => computeTimeLeft(target.examDate));
  const [editingDate, setEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState(target.examDate);
  const [draftLabel, setDraftLabel] = useState(target.examLabel);

  useEffect(() => {
    setDraftDate(target.examDate);
    setDraftLabel(target.examLabel);
  }, [target.examDate, target.examLabel]);

  useEffect(() => {
    setTimeLeft(computeTimeLeft(target.examDate));
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(target.examDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [target.examDate]);

  const remainingChapters = Math.max(0, totalChapters - completedChapters);
  const effectiveDays = Math.max(1, timeLeft.days + (timeLeft.hours > 0 ? 1 : 0));
  const requiredPace =
    remainingChapters === 0 ? '0.0' : (remainingChapters / effectiveDays).toFixed(1);
  const overallPercent =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  function handleSaveDate() {
    if (!FIELD_LIMITS.datePattern.test(draftDate)) return;
    const cleanLabel = draftLabel.trim().slice(0, FIELD_LIMITS.examLabelMax) || target.examLabel;
    onUpdateTarget({ examDate: draftDate, examLabel: cleanLabel });
    setEditingDate(false);
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Countdown Card */}
      <section className="relative bg-[#131518] border border-[#242933] p-3.5 pt-4 v4-card-shadow">
        <span className="inline-block mb-2 bg-[#1F242C] border border-[#FFD027] text-[#FFD027] font-mono text-[9.5px] font-bold tracking-[0.08em] px-2 py-0.5 uppercase">
          Exam Countdown
        </span>

        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[#ECEFF4]/50 flex items-center gap-1.5 mb-1.5 flex-wrap">
          <span className="text-[#FF5A36]" aria-hidden="true">●</span>
          <span className="truncate">{target.examLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{syncLabel}</span>
        </div>

        <h1 className="font-display text-[1.45rem] font-extrabold tracking-[-0.02em] leading-[1.1] text-white mb-1.5">
          {timeLeft.isPast
            ? 'Exam day has arrived'
            : `${timeLeft.days} ${timeLeft.days === 1 ? 'day' : 'days'} left for JEE Main`}
        </h1>

        <p className="font-mono text-[11px] leading-[1.45] text-[#8C96A5] mb-3">
          Track theory, 3-yr & 2-yr PYQs, and revisions across Physics, Chemistry, and Maths.
        </p>

        {/* Live 4-tile Syne countdown */}
        <div
          className="grid grid-cols-4 gap-1.5 mb-2.5"
          aria-label="Live countdown timer"
        >
          {[
            { value: pad2(timeLeft.days), label: 'Days' },
            { value: pad2(timeLeft.hours), label: 'Hours' },
            { value: pad2(timeLeft.minutes), label: 'Mins' },
            { value: pad2(timeLeft.seconds), label: 'Secs' },
          ].map((unit) => (
            <div
              key={unit.label}
              className="bg-[#0E1013] border border-[#3B4252] py-2 px-1 text-center"
            >
              <span className="block font-display text-[1.35rem] font-extrabold leading-none text-[#FF5A36] tabular-nums">
                {unit.value}
              </span>
              <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-[#ECEFF4]/45 mt-1">
                {unit.label}
              </span>
            </div>
          ))}
        </div>

        {!editingDate ? (
          <button
            type="button"
            onClick={() => setEditingDate(true)}
            className="w-full py-1.5 px-3 bg-[#0E1013] border border-dashed border-[#3B4252] hover:border-[#ECEFF4]/60 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#ECEFF4] flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
          >
            <Calendar className="w-3.5 h-3.5 text-[#8C96A5]" />
            Change exam date
          </button>
        ) : (
          <div className="p-2.5 bg-[#0E1013] border border-[#3B4252] space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {EXAM_PRESETS.map((preset) => (
                <button
                  key={preset.examDate}
                  type="button"
                  onClick={() => {
                    setDraftDate(preset.examDate);
                    setDraftLabel(preset.examLabel);
                  }}
                  className={`px-2 py-1 text-[10px] font-mono font-bold uppercase border transition-colors cursor-pointer ${
                    draftDate === preset.examDate
                      ? 'bg-[#FF5A36] border-[#FF5A36] text-white'
                      : 'bg-[#131518] border-[#242933] text-[#8C96A5] hover:text-white'
                  }`}
                >
                  {preset.examLabel.includes('Session 1') ? 'Session 1 (Jan 21)' : 'Session 2 (Apr 2)'}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="block font-mono text-[9.5px] font-bold uppercase text-[#8C96A5] mb-1">
                Exam date
              </span>
              <input
                type="date"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                className="w-full h-8 px-2.5 text-xs font-mono bg-[#131518] border border-[#3B4252] text-white focus:outline-none focus:border-[#FF5A36]"
              />
            </label>
            <label className="block">
              <span className="block font-mono text-[9.5px] font-bold uppercase text-[#8C96A5] mb-1">
                Label
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.examLabelMax}
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                placeholder="JEE Main 2027 (Session 1)"
                className="w-full h-8 px-2.5 text-xs font-mono bg-[#131518] border border-[#3B4252] text-white placeholder:text-[#6C7685] focus:outline-none focus:border-[#FF5A36]"
              />
            </label>
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleSaveDate}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[10.5px] font-mono font-bold uppercase text-white bg-[#FF5A36] hover:bg-[#FF6B4A] transition-colors cursor-pointer"
              >
                <Check className="w-3 h-3" />
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftDate(target.examDate);
                  setDraftLabel(target.examLabel);
                  setEditingDate(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10.5px] font-mono uppercase text-[#8C96A5] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Target Metrics 2x2 Card */}
      <section className="bg-[#131518] border border-[#242933] p-3.5 v4-card-shadow">
        <div className="flex items-center justify-between mb-2.5">
          <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.04em] text-white">
            Target Metrics
          </span>
          <span className="font-mono text-[9.5px] font-extrabold bg-[#FFD027]/12 text-[#FFD027] border border-[#FFD027]/30 px-1.5 py-0.5">
            {overallPercent}% DONE
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="border border-[#242933] bg-[#0E1013] px-2.5 py-2">
            <span className="block font-mono text-[9.5px] font-semibold uppercase tracking-[0.05em] text-[#ECEFF4]/45">
              Chapters done
            </span>
            <div className="font-display text-[1.25rem] font-extrabold text-white tabular-nums my-0.5 leading-tight">
              {completedChapters}/{totalChapters}
            </div>
            <span className="block font-mono text-[10px] text-[#6C7685] tabular-nums">
              {remainingChapters} left
            </span>
          </div>

          <div className="border border-[#242933] bg-[#0E1013] px-2.5 py-2">
            <span className="block font-mono text-[9.5px] font-semibold uppercase tracking-[0.05em] text-[#ECEFF4]/45">
              Milestones
            </span>
            <div className="font-display text-[1.25rem] font-extrabold text-white tabular-nums my-0.5 leading-tight">
              {completedMilestones}/{totalMilestones}
            </div>
            <span className="block font-mono text-[10px] text-[#6C7685] tabular-nums">
              {overallPercent}% complete
            </span>
          </div>

          <div className="border border-[#242933] bg-[#0E1013] px-2.5 py-2">
            <span className="block font-mono text-[9.5px] font-semibold uppercase tracking-[0.05em] text-[#ECEFF4]/45">
              Mock tests
            </span>
            <div className="font-display text-[1.25rem] font-extrabold text-white tabular-nums my-0.5 leading-tight">
              {completedTests}/{totalTests}
            </div>
            <span className="block font-mono text-[10px] text-[#6C7685] tabular-nums">
              {Math.max(0, totalTests - completedTests)} remaining
            </span>
          </div>

          <div className="border border-[#242933] bg-[#0E1013] px-2.5 py-2">
            <span className="block font-mono text-[9.5px] font-semibold uppercase tracking-[0.05em] text-[#ECEFF4]/45">
              Required pace
            </span>
            <div className="font-display text-[1.25rem] font-extrabold text-[#FF5A36] tabular-nums my-0.5 leading-tight">
              {requiredPace}
            </div>
            <span className="block font-mono text-[10px] text-[#6C7685]">chapters/day</span>
          </div>
        </div>
      </section>
    </div>
  );
}
