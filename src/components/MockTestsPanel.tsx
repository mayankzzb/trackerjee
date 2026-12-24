import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { TOTAL_MOCK_TESTS } from '../data/syllabus';
import { FIELD_LIMITS, type MockTestState } from '../types';

interface MockTestsPanelProps {
  testsState: Record<number, MockTestState>;
  onUpdateTest: (next: MockTestState) => void;
  variant?: 'strip' | 'full';
  onOpenFull?: () => void;
}

export function MockTestsPanel({
  testsState,
  onUpdateTest,
  variant = 'full',
  onOpenFull,
}: MockTestsPanelProps) {
  const testNumbers = Array.from({ length: TOTAL_MOCK_TESTS }, (_, i) => i + 1);
  const completedCount = testNumbers.filter((n) => testsState[n]?.completed).length;

  if (variant === 'strip') {
    return (
      <div className="shrink-0 border-t border-[#242933] bg-[#101216] px-3 py-2 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.04em] text-[#A3AFBF]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="whitespace-nowrap">21 Mock Tests Tracker</span>
            {onOpenFull && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenFull}
                  className="text-[#FF5A36] hover:underline whitespace-nowrap cursor-pointer uppercase"
                >
                  Expand
                </button>
              </>
            )}
          </div>
          <span className="tabular-nums whitespace-nowrap">
            {completedCount}/{TOTAL_MOCK_TESTS} COMPLETED
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {testNumbers.map((num) => {
            const item = testsState[num] ?? {
              number: num,
              completed: false,
              score: '',
              dateTaken: '',
            };
            return <TestChip key={num} item={item} onUpdateTest={onUpdateTest} />;
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="px-4 py-3 border-b border-[#242933] bg-[#101216] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shrink-0">
        <div>
          <h2 className="font-display text-base font-extrabold uppercase tracking-[0.01em] text-white">
            21 Mock Tests Tracker
          </h2>
          <p className="font-mono text-[11px] text-[#8C96A5] mt-0.5">
            Log each of the 21 tests listed across your Physics, Chemistry, and Mathematics plans.
          </p>
        </div>
        <div className="font-mono text-[11.5px] font-bold text-[#00E599] tabular-nums shrink-0">
          {completedCount}/{TOTAL_MOCK_TESTS} COMPLETED
        </div>
      </div>

      <div className="h-[4px] bg-[#0B0D10] w-full shrink-0 border-b border-[#242933]">
        <div
          className="h-full bg-[#00E599] transition-[width] duration-300"
          style={{ width: `${(completedCount / TOTAL_MOCK_TESTS) * 100}%` }}
        />
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 p-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
          {testNumbers.map((num) => {
            const item = testsState[num] ?? {
              number: num,
              completed: false,
              score: '',
              dateTaken: '',
            };
            return <MockTestCard key={num} item={item} onUpdateTest={onUpdateTest} />;
          })}
        </div>
      </div>
    </div>
  );
}

function TestChip({
  item,
  onUpdateTest,
}: {
  item: MockTestState;
  onUpdateTest: (next: MockTestState) => void;
}) {
  const [draftScore, setDraftScore] = useState(item.score);

  useEffect(() => {
    setDraftScore(item.score);
  }, [item.score]);

  function commitScore() {
    const clean = draftScore.trim().slice(0, FIELD_LIMITS.scoreMax);
    if (clean !== item.score) {
      onUpdateTest({ ...item, score: clean });
    }
  }

  return (
    <div
      className={`min-w-[132px] shrink-0 border px-2 py-1.5 transition-colors ${
        item.completed
          ? 'bg-[#00E599]/[0.06] border-[#00E599]/50'
          : 'bg-[#0B0D10] border-[#242933]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <button
          type="button"
          role="checkbox"
          aria-checked={item.completed}
          onClick={() => onUpdateTest({ ...item, completed: !item.completed })}
          className="inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF5A36]"
        >
          <span
            className={`w-3.5 h-3.5 border flex items-center justify-center shrink-0 transition-all ${
              item.completed
                ? 'bg-[#00E599] border-[#00E599] text-black v4-check-glow'
                : 'bg-[#15181E] border-[#3B4252] text-transparent'
            }`}
          >
            <Check className="w-2.5 h-2.5 stroke-[3.5]" />
          </span>
          <span className="font-mono text-[10.5px] font-bold text-white">
            [T{String(item.number).padStart(2, '0')}]
          </span>
        </button>
        <span
          className={`font-mono text-[9.5px] font-bold uppercase ${
            item.completed ? 'text-[#00E599]' : 'text-[#5E6977]'
          }`}
        >
          {item.completed ? 'Done' : 'Pending'}
        </span>
      </div>
      <input
        type="text"
        maxLength={FIELD_LIMITS.scoreMax}
        value={draftScore}
        onChange={(e) => setDraftScore(e.target.value)}
        onBlur={commitScore}
        placeholder="Score: 210/300"
        className="w-full h-8 px-2 py-0 bg-[#15181E] border border-[#3B4252] font-mono text-[10.5px] leading-8 text-white placeholder:text-[#8C96A5]/65 focus:outline-none focus:border-[#FF5A36] tabular-nums"
      />
    </div>
  );
}

function MockTestCard({
  item,
  onUpdateTest,
}: {
  item: MockTestState;
  onUpdateTest: (next: MockTestState) => void;
}) {
  const [draftScore, setDraftScore] = useState(item.score);
  const [draftDate, setDraftDate] = useState(item.dateTaken);

  useEffect(() => {
    setDraftScore(item.score);
    setDraftDate(item.dateTaken);
  }, [item.score, item.dateTaken]);

  function commitScore() {
    const clean = draftScore.trim().slice(0, FIELD_LIMITS.scoreMax);
    if (clean !== item.score) {
      onUpdateTest({ ...item, score: clean });
    }
  }

  function commitDate(val: string) {
    setDraftDate(val);
    const safe = FIELD_LIMITS.optionalDatePattern.test(val) ? val : '';
    if (safe !== item.dateTaken) {
      onUpdateTest({ ...item, dateTaken: safe });
    }
  }

  return (
    <div
      className={`p-3 border transition-colors ${
        item.completed
          ? 'bg-[#00E599]/[0.05] border-[#00E599]/45'
          : 'bg-[#0B0D10] border-[#242933]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          role="checkbox"
          aria-checked={item.completed}
          onClick={() => onUpdateTest({ ...item, completed: !item.completed })}
          className="inline-flex items-center gap-2 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] py-0.5 pr-1"
        >
          <span
            className={`w-[17px] h-[17px] border flex items-center justify-center transition-all ${
              item.completed
                ? 'bg-[#00E599] border-[#00E599] text-black v4-check-glow'
                : 'bg-[#15181E] border-[#3B4252] group-hover:border-white text-transparent'
            }`}
          >
            <Check className="w-3 h-3 stroke-[3.5]" />
          </span>
          <span className="font-mono text-xs font-bold text-white">
            [TEST {String(item.number).padStart(2, '0')}]
          </span>
        </button>

        <span
          className={`font-mono text-[10px] font-bold uppercase ${
            item.completed ? 'text-[#00E599]' : 'text-[#5E6977]'
          }`}
        >
          {item.completed ? 'Done' : 'Pending'}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <label className="block">
          <span className="sr-only">Score for Test {item.number}</span>
          <input
            type="text"
            maxLength={FIELD_LIMITS.scoreMax}
            value={draftScore}
            onChange={(e) => setDraftScore(e.target.value)}
            onBlur={commitScore}
            placeholder="Score (210/300)"
            className="w-full h-8 px-2 font-mono text-[11px] bg-[#15181E] border border-[#3B4252] text-white placeholder:text-[#8C96A5]/65 focus:outline-none focus:border-[#FF5A36] tabular-nums"
          />
        </label>
        <label className="block">
          <span className="sr-only">Date taken for Test {item.number}</span>
          <input
            type="date"
            value={draftDate}
            onChange={(e) => commitDate(e.target.value)}
            className="w-full h-8 px-2 font-mono text-[11px] bg-[#15181E] border border-[#3B4252] text-white focus:outline-none focus:border-[#FF5A36]"
          />
        </label>
      </div>
    </div>
  );
}
