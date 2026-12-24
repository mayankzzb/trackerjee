import {
  countChapterMilestones,
  isChapterComplete,
  MILESTONE_COLUMNS,
  SUBJECT_META,
  SYLLABUS_CHAPTERS,
} from '../data/syllabus';
import type { ChapterState, SubjectKey } from '../types';

interface SubjectSummaryRowProps {
  chaptersState: Record<string, ChapterState>;
  selectedSubject: SubjectKey | 'all';
  onSelectSubject: (subject: SubjectKey) => void;
}

const SUBJECTS: SubjectKey[] = ['physics', 'chemistry', 'maths'];

export function SubjectSummaryRow({
  chaptersState,
  selectedSubject,
  onSelectSubject,
}: SubjectSummaryRowProps) {
  return (
    <section
      aria-label="Discipline distribution"
      className="bg-[#131518] border border-[#242933] p-3.5 flex-1 v4-card-shadow"
    >
      <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.04em] text-white mb-2.5">
        Discipline Distribution
      </div>

      <div className="flex flex-col gap-1.5">
        {SUBJECTS.map((subject) => {
          const meta = SUBJECT_META[subject];
          const subjectChapters = SYLLABUS_CHAPTERS.filter((c) => c.subject === subject);
          const doneCount = subjectChapters.filter(
            (c) => chaptersState[c.id] && isChapterComplete(chaptersState[c.id]),
          ).length;
          const tickedMilestones = subjectChapters.reduce(
            (acc, c) =>
              acc + (chaptersState[c.id] ? countChapterMilestones(chaptersState[c.id]) : 0),
            0,
          );
          const totalMilestones = subjectChapters.length * MILESTONE_COLUMNS.length;
          const pct = totalMilestones > 0 ? Math.round((tickedMilestones / totalMilestones) * 100) : 0;
          const isSelected = selectedSubject === subject;

          return (
            <button
              key={subject}
              type="button"
              onClick={() => onSelectSubject(subject)}
              className={`w-full text-left bg-[#0E1013] hover:bg-[#181B20] border px-2.5 py-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                isSelected ? 'border-[#FF5A36]' : 'border-[#242933]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2 mb-1.5 font-display text-[14px] font-bold">
                <span className="text-[#ECEFF4]">{meta.label}</span>
                <span
                  className={`font-mono text-[12px] font-bold tabular-nums ${
                    pct > 0 ? meta.textAccentClass : 'text-[#ECEFF4]'
                  }`}
                >
                  {pct}%
                </span>
              </div>

              <div className="h-[5px] w-full bg-[#1B1E24] border border-[#282E38] overflow-hidden mb-1.5">
                <div
                  className={`h-full ${meta.barClass} transition-[width] duration-300`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#717C8C] tabular-nums">
                <span>
                  {doneCount}/{subjectChapters.length} done · {tickedMilestones}/{totalMilestones}
                </span>
                <span className="truncate">{meta.pdfSummary}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
