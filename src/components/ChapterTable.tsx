import { useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Minus,
  Plus,
  RotateCcw,
  Search,
  StickyNote,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteChapterPdf,
  formatFileSize,
  getPdfRecord,
  listChapterPdfs,
  saveChapterPdfs,
  type ChapterPdfMeta,
} from '../lib/pdfStore';
import {
  countChapterMilestones,
  DEFAULT_CHAPTER_STATE,
  isChapterComplete,
  MILESTONE_COLUMNS,
  SUBJECT_META,
  SYLLABUS_CHAPTERS,
} from '../data/syllabus';
import {
  FIELD_LIMITS,
  type ChapterDefinition,
  type ChapterState,
  type ConfidenceLevel,
  type CounterMilestoneKey,
  type StatusFilter,
  type SubjectKey,
} from '../types';

interface ChapterTableProps {
  subject: SubjectKey | 'all';
  onSubjectChange: (subject: SubjectKey | 'all') => void;
  chaptersState: Record<string, ChapterState>;
  onToggleTheory: (chapterId: string) => void;
  onChangeCounter: (chapterId: string, key: CounterMilestoneKey, delta: number) => void;
  onToggleChapterAll: (chapterId: string, checked: boolean) => void;
  onUpdateChapterDetails: (
    chapterId: string,
    patch: { confidence?: ConfidenceLevel; note?: string },
  ) => void;
  onBulkUpdateChapters: (chapterIds: string[], checked: boolean) => void;
  pdfCounts: Record<string, number>;
  onPdfCountChange: (chapterId: string, count: number) => void;
  onPreviewPdf: (pdf: ChapterPdfMeta) => void;
}

const CONFIDENCE_OPTIONS: { value: ConfidenceLevel; label: string }[] = [
  { value: 'none', label: 'Unrated' },
  { value: 'low', label: 'Weak' },
  { value: 'medium', label: 'Moderate' },
  { value: 'high', label: 'Strong' },
];

const CONFIDENCE_LABEL: Record<ConfidenceLevel, string> = {
  none: '',
  low: 'Weak',
  medium: 'Moderate',
  high: 'Strong',
};

const CONFIDENCE_TEXT_CLASS: Record<ConfidenceLevel, string> = {
  none: 'text-[#8C96A5]',
  low: 'text-[#FF5A36]',
  medium: 'text-[#FFD027]',
  high: 'text-[#00E599]',
};

const COUNTER_LABELS: { key: CounterMilestoneKey; label: string; sub?: string }[] = [
  { key: 'pyq26_24', label: '3 Yr PYQ', sub: '2026–24' },
  { key: 'pyq23_22', label: '2 Yr PYQ', sub: '2023–22' },
  { key: 'revision', label: 'Revision' },
];

function StampCheckbox({
  checked,
  label,
  onClick,
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      className="group inline-flex items-center justify-center w-8 h-8 hover:bg-white/[0.04] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
    >
      <span
        className={`w-[17px] h-[17px] border flex items-center justify-center transition-all ${
          checked
            ? 'bg-[#00E599] border-[#00E599] text-black v4-check-glow'
            : 'bg-[#0A0C0E] border-[#3B4252] group-hover:border-[#ECEFF4]/70 text-transparent'
        }`}
      >
        <Check className="w-3 h-3 stroke-[3.5]" />
      </span>
    </button>
  );
}

function RepeatCounterBadge({
  count,
  label,
  onIncrement,
  onDecrement,
}: {
  count: number;
  label: string;
  onIncrement: () => void;
  onDecrement: () => void;
}) {
  const isDone = count > 0;
  const isMulti = count >= 2;

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    if (e.shiftKey || e.altKey) {
      onDecrement();
      return;
    }
    onIncrement();
  }

  function handleContextMenu(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    if (count > 0) onDecrement();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      aria-label={`${label}: ${count === 0 ? 'not done' : `done ${count} time${count === 1 ? '' : 's'}`}. Click to add one, right-click to subtract.`}
      title={
        count === 0
          ? `${label} · Click to mark 1x`
          : `${label}: ${count}x · Click for ${count + 1}x · Right-click for −1`
      }
      className="group inline-flex items-center justify-center min-w-[40px] h-8 px-1 hover:bg-white/[0.04] transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
    >
      <span
        className={`min-w-[30px] px-1.5 py-[2px] border font-mono text-[10.5px] font-bold leading-tight tabular-nums inline-flex items-center justify-center transition-all ${
          isMulti
            ? 'bg-[#00E599] border-white/80 text-black v4-check-glow'
            : isDone
              ? 'bg-[#00E599] border-[#00E599] text-black v4-check-glow'
              : 'bg-[#0C0E11] border-[#242933] group-hover:border-[#3B4252] text-[#8C96A5] group-hover:text-white'
        }`}
      >
        {count}x
      </span>
    </button>
  );
}

function ChapterTags({
  chapter,
  showSubject,
}: {
  chapter: ChapterDefinition;
  showSubject: boolean;
}) {
  const parts: string[] = [];
  if (showSubject) parts.push(SUBJECT_META[chapter.subject].shortLabel);
  if (chapter.group) parts.push(chapter.group);
  if (typeof chapter.shifts === 'number') {
    parts.push(`${chapter.shifts} ${chapter.shifts === 1 ? 'shift' : 'shifts'}`);
  }
  if (chapter.expectedQuestions) {
    parts.push(chapter.expectedQuestions);
  }
  return (
    <span className="block font-mono text-[10px] text-[#717C8C] mt-0.5">
      {parts.join(' · ')}
    </span>
  );
}

function NoteEditorDrawer({
  chapterId,
  chapterName,
  state,
  onChangeCounter,
  onSaveDetails,
  onPdfCountChange,
  onPreviewPdf,
  onClose,
}: {
  chapterId: string;
  chapterName: string;
  state: ChapterState;
  onChangeCounter: (chapterId: string, key: CounterMilestoneKey, delta: number) => void;
  onSaveDetails: (chapterId: string, patch: { confidence?: ConfidenceLevel; note?: string }) => void;
  onPdfCountChange: (chapterId: string, count: number) => void;
  onPreviewPdf: (pdf: ChapterPdfMeta) => void;
  onClose: () => void;
}) {
  const [draftNote, setDraftNote] = useState(state.note);
  const [pdfs, setPdfs] = useState<ChapterPdfMeta[]>([]);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isDirty = draftNote !== state.note;

  useEffect(() => {
    let active = true;
    setPdfLoading(true);
    setPdfError(null);
    listChapterPdfs(chapterId)
      .then((items) => {
        if (!active) return;
        setPdfs(items);
        onPdfCountChange(chapterId, items.length);
      })
      .catch(() => {
        if (active) setPdfError('Could not load saved PDFs.');
      })
      .finally(() => {
        if (active) setPdfLoading(false);
      });
    return () => {
      active = false;
    };
  }, [chapterId, onPdfCountChange]);

  function commitNote() {
    const trimmed = draftNote.slice(0, FIELD_LIMITS.noteMax);
    if (trimmed !== state.note) {
      onSaveDetails(chapterId, { note: trimmed });
    }
  }

  async function handleFilesSelected(files: File[]) {
    if (files.length === 0) return;
    setPdfUploading(true);
    setPdfError(null);
    try {
      await saveChapterPdfs(chapterId, files);
      const updated = await listChapterPdfs(chapterId);
      setPdfs(updated);
      onPdfCountChange(chapterId, updated.length);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Could not upload PDF files.');
    } finally {
      setPdfUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleDeletePdf(pdfId: string) {
    setPdfError(null);
    try {
      await deleteChapterPdf(pdfId);
      const updated = await listChapterPdfs(chapterId);
      setPdfs(updated);
      onPdfCountChange(chapterId, updated.length);
    } catch {
      setPdfError('Could not delete PDF file.');
    }
  }

  async function handleDownloadPdf(pdf: ChapterPdfMeta) {
    try {
      const rec = await getPdfRecord(pdf.id);
      if (!rec) {
        setPdfError('PDF file could not be found.');
        return;
      }
      const url = URL.createObjectURL(rec.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pdf.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setPdfError('Could not download PDF.');
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    void handleFilesSelected(dropped);
  }

  return (
    <div className="px-4 py-3.5 bg-[#0C0D0E] border-t border-[#242933] space-y-3">
      <div className="flex flex-wrap items-center gap-2.5 pb-3 border-b border-[#242933]">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#8C96A5] mr-1">
          Adjust counts
        </span>
        {COUNTER_LABELS.map((col) => {
          const val = state[col.key];
          return (
            <div
              key={col.key}
              className="inline-flex items-center gap-2 bg-[#131518] border border-[#242933] px-2.5 py-1"
            >
              <span className="font-mono text-[10px] text-[#8C96A5]">
                {col.label}
                {col.sub ? ` (${col.sub})` : ''}
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={val <= 0}
                  onClick={() => onChangeCounter(chapterId, col.key, -1)}
                  aria-label={`Decrease ${col.label} for ${chapterName}`}
                  className="w-5 h-5 bg-[#0E1013] border border-[#3B4252] inline-flex items-center justify-center text-[#ECEFF4] disabled:opacity-35 hover:border-white cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <span
                  className={`font-mono text-[11px] font-bold w-6 text-center tabular-nums ${
                    val > 0 ? 'text-[#00E599]' : 'text-[#8C96A5]'
                  }`}
                >
                  {val}x
                </span>
                <button
                  type="button"
                  disabled={val >= FIELD_LIMITS.maxRepeatCount}
                  onClick={() => onChangeCounter(chapterId, col.key, 1)}
                  aria-label={`Increase ${col.label} for ${chapterName}`}
                  className="w-5 h-5 bg-[#0E1013] border border-[#3B4252] inline-flex items-center justify-center text-[#ECEFF4] disabled:opacity-35 hover:border-white cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#8C96A5] mb-1.5">
            Notes · {chapterName}
          </label>
          <textarea
            rows={2}
            maxLength={FIELD_LIMITS.noteMax}
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            onBlur={commitNote}
            placeholder="Add weak formulas, important PYQ numbers, or revision reminders..."
            className="w-full px-3 py-2 text-xs font-mono bg-[#131518] border border-[#3B4252] text-white placeholder:text-[#6C7685] focus:outline-none focus:border-[#FF5A36] resize-none"
          />
          <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-[#8C96A5]">
            <span className="tabular-nums">
              {draftNote.length}/{FIELD_LIMITS.noteMax}
            </span>
            <div className="flex items-center gap-2">
              {isDirty && (
                <button
                  type="button"
                  onClick={commitNote}
                  className="px-2.5 py-1 text-[10px] font-bold uppercase text-white bg-[#FF5A36] hover:bg-[#FF6B4A] transition-colors cursor-pointer"
                >
                  Save note
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-2 py-1 text-[10px] uppercase text-[#8C96A5] hover:text-white transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#8C96A5] mb-1.5">
            Confidence
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#131518] border border-[#242933]">
            {CONFIDENCE_OPTIONS.map((opt) => {
              const active = state.confidence === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSaveDetails(chapterId, { confidence: opt.value })}
                  className={`px-2.5 py-1 text-[10.5px] font-mono font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FF5A36] text-white'
                      : 'text-[#8C96A5] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chapter PDFs Upload & List */}
      <div className="pt-3 border-t border-[#242933]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#8C96A5]">
              PDF Notes ({pdfs.length})
            </span>
            <span className="font-mono text-[10px] text-[#6C7685]">
              · Stored in this browser
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              onChange={(e) => void handleFilesSelected(Array.from(e.target.files ?? []))}
              className="sr-only"
              aria-label={`Upload PDF files for ${chapterName}`}
            />
            <button
              type="button"
              disabled={pdfUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#15181E] hover:bg-[#1C212A] border border-[#3B4252] hover:border-[#FF5A36] font-mono text-[10.5px] font-bold uppercase text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3 h-3 text-[#FF5A36]" />
              {pdfUploading ? 'Uploading...' : 'Upload PDF(s)'}
            </button>
          </div>
        </div>

        {pdfError && (
          <div className="mb-2 px-2.5 py-1.5 bg-[#FF5A36]/12 border border-[#FF5A36]/40 font-mono text-[10.5px] text-[#FF5A36]">
            {pdfError}
          </div>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border border-dashed p-2.5 transition-colors ${
            isDragging
              ? 'border-[#FF5A36] bg-[#FF5A36]/10'
              : 'border-[#242933] bg-[#0E1013]'
          }`}
        >
          {pdfLoading ? (
            <div className="py-2 text-center font-mono text-[10.5px] text-[#6C7685]">
              Loading attached PDFs...
            </div>
          ) : pdfs.length === 0 ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer group"
            >
              <span className="font-mono text-[11px] text-[#8C96A5] group-hover:text-white transition-colors">
                Drop PDF files here or click to upload
              </span>
              <span className="font-mono text-[9.5px] text-[#6C7685]">
                Multiple PDFs supported · Up to 50 MB each
              </span>
            </button>
          ) : (
            <ul className="space-y-1.5">
              {pdfs.map((pdf) => (
                <li
                  key={pdf.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-2.5 py-2 bg-[#131518] border border-[#242933]"
                >
                  <button
                    type="button"
                    onClick={() => onPreviewPdf(pdf)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#FF5A36] shrink-0" />
                    <span className="font-mono text-[11px] font-semibold text-white group-hover:text-[#FF5A36] truncate transition-colors">
                      {pdf.name}
                    </span>
                    <span className="font-mono text-[10px] text-[#6C7685] shrink-0 tabular-nums">
                      {formatFileSize(pdf.size)}
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewPdf(pdf)}
                      aria-label={`View ${pdf.name}`}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-[#0E1013] hover:bg-[#1C212A] border border-[#242933] hover:border-[#3B4252] font-mono text-[10px] text-[#ECEFF4] cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownloadPdf(pdf)}
                      aria-label={`Download ${pdf.name}`}
                      className="inline-flex items-center justify-center w-7 h-7 bg-[#0E1013] hover:bg-[#1C212A] border border-[#242933] hover:border-[#3B4252] text-[#8C96A5] hover:text-white cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePdf(pdf.id)}
                      aria-label={`Delete ${pdf.name}`}
                      className="inline-flex items-center justify-center w-7 h-7 bg-[#0E1013] hover:bg-[#FF5A36]/15 border border-[#242933] hover:border-[#FF5A36]/50 text-[#8C96A5] hover:text-[#FF5A36] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export function ChapterTable({
  subject,
  onSubjectChange,
  chaptersState,
  onToggleTheory,
  onChangeCounter,
  onToggleChapterAll,
  onUpdateChapterDetails,
  onBulkUpdateChapters,
  pdfCounts,
  onPdfCountChange,
  onPreviewPdf,
}: ChapterTableProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const subjectScopedChapters = useMemo(() => {
    if (subject === 'all') return SYLLABUS_CHAPTERS;
    return SYLLABUS_CHAPTERS.filter((ch) => ch.subject === subject);
  }, [subject]);

  const availableGroups = useMemo(() => {
    if (subject === 'all') return [];
    const set = new Set<string>();
    for (const ch of subjectScopedChapters) {
      if (ch.group) set.add(ch.group);
    }
    return Array.from(set);
  }, [subject, subjectScopedChapters]);

  const activeGroup =
    groupFilter !== 'all' && availableGroups.includes(groupFilter) ? groupFilter : 'all';

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subjectScopedChapters.filter((ch) => {
      if (activeGroup !== 'all' && ch.group !== activeGroup) return false;
      if (q && !ch.name.toLowerCase().includes(q) && !ch.group.toLowerCase().includes(q)) {
        return false;
      }
      const st = chaptersState[ch.id] ?? DEFAULT_CHAPTER_STATE;
      const doneCount = countChapterMilestones(st);
      if (statusFilter === 'not_started' && doneCount !== 0) return false;
      if (
        statusFilter === 'in_progress' &&
        (doneCount === 0 || doneCount === MILESTONE_COLUMNS.length)
      ) {
        return false;
      }
      if (statusFilter === 'done' && doneCount !== MILESTONE_COLUMNS.length) return false;
      return true;
    });
  }, [subjectScopedChapters, activeGroup, searchQuery, statusFilter, chaptersState]);

  const allFilteredDone =
    filteredChapters.length > 0 &&
    filteredChapters.every((ch) => isChapterComplete(chaptersState[ch.id] ?? DEFAULT_CHAPTER_STATE));

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Filter Strip */}
      <div className="px-3 py-2.5 border-b border-[#242933] bg-[#101216] flex flex-col gap-2 shrink-0">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2">
          {/* Subject filter buttons */}
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { key: 'all', label: 'All (35)' },
                { key: 'physics', label: 'Physics (11)' },
                { key: 'chemistry', label: 'Chemistry (19)' },
                { key: 'maths', label: 'Maths (5)' },
              ] as { key: SubjectKey | 'all'; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  onSubjectChange(opt.key);
                  setGroupFilter('all');
                }}
                className={`h-[30px] px-2.5 font-mono text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  subject === opt.key
                    ? 'bg-[#FF5A36] text-white border-[#FF5A36]'
                    : 'bg-[#15181E] text-[#ECEFF4] border-[#242933] hover:border-[#3B4252]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search & bulk action */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-[#8C96A5] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chapters..."
                className="relative w-full sm:w-[215px] h-[34px] pl-8 pr-7 py-0 bg-[#0B0D10] border border-[#3B4252] text-[11.5px] font-mono leading-[34px] text-white placeholder:text-[#8C96A5]/70 focus:outline-none focus:border-[#FF5A36]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-10 text-[#8C96A5] hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {filteredChapters.length > 0 && !confirmReset && (
              <button
                type="button"
                onClick={() => {
                  if (allFilteredDone) {
                    setConfirmReset(true);
                  } else {
                    onBulkUpdateChapters(
                      filteredChapters.map((c) => c.id),
                      true,
                    );
                  }
                }}
                className="h-[34px] inline-flex items-center gap-1.5 px-2.5 bg-[#15181E] border border-[#242933] hover:border-[#3B4252] font-mono text-[11px] font-semibold text-[#ECEFF4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {allFilteredDone ? (
                  <>
                    <RotateCcw className="w-3 h-3" />
                    Uncheck shown
                  </>
                ) : (
                  <>
                    <Check className="w-3 h-3" />
                    Mark shown done
                  </>
                )}
              </button>
            )}

            {confirmReset && (
              <div className="h-[34px] inline-flex items-center gap-2 px-2.5 bg-[#0B0D10] border border-[#3B4252] font-mono text-[10.5px]">
                <span className="text-[#8C96A5]">Clear {filteredChapters.length}?</span>
                <button
                  type="button"
                  onClick={() => {
                    onBulkUpdateChapters(
                      filteredChapters.map((c) => c.id),
                      false,
                    );
                    setConfirmReset(false);
                  }}
                  className="font-bold text-[#FF5A36] hover:underline cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-[#8C96A5] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Status + topic row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { key: 'all', label: 'All status' },
                { key: 'not_started', label: 'Not started' },
                { key: 'in_progress', label: 'In progress' },
                { key: 'done', label: 'Done' },
              ] as { key: StatusFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className={`px-2 py-0.5 font-mono text-[10.5px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === opt.key
                    ? 'bg-[#FFD027]/12 text-[#FFD027] border-[#FFD027]/35'
                    : 'bg-[#15181E] text-[#ECEFF4]/70 border-[#242933] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {availableGroups.length > 1 && (
              <>
                <span className="mx-1 text-[#242933] select-none" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => setGroupFilter('all')}
                  className={`px-2 py-0.5 font-mono text-[10.5px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeGroup === 'all'
                      ? 'bg-[#1F242C] text-white border-[#3B4252]'
                      : 'bg-transparent text-[#8C96A5] border-transparent hover:text-white'
                  }`}
                >
                  All topics
                </button>
                {availableGroups.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setGroupFilter(grp)}
                    className={`px-2 py-0.5 font-mono text-[10.5px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeGroup === grp
                        ? 'bg-[#1F242C] text-white border-[#3B4252]'
                        : 'bg-transparent text-[#8C96A5] border-transparent hover:text-white'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </>
            )}
          </div>

          <span className="font-mono text-[10px] text-[#8C96A5] tabular-nums whitespace-nowrap">
            Click PYQ/Revision to +1x · Right-click to −1 · {filteredChapters.length}/
            {subjectScopedChapters.length} shown
          </span>
        </div>
      </div>

      {/* Table Box */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {filteredChapters.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-sm font-bold text-white">No matching chapters</p>
            <p className="mt-1 font-mono text-xs text-[#8C96A5]">
              Adjust your search or status filter to view syllabus chapters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setGroupFilter('all');
              }}
              className="mt-4 px-3 py-1.5 font-mono text-[11px] font-bold uppercase bg-[#15181E] border border-[#3B4252] text-white hover:border-[#FF5A36] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Ledger Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">
                <thead className="sticky top-0 z-10 bg-[#171B21] border-b border-[#3B4252]">
                  <tr className="font-mono text-[10px] font-bold uppercase tracking-[0.05em] text-[#A3AFBF]">
                    <th
                      className="py-2 px-2 w-10 text-center border-r border-[#242933]"
                      scope="col"
                    >
                      All
                    </th>
                    <th
                      className="py-2 px-2 w-9 text-center border-r border-[#242933]"
                      scope="col"
                    >
                      #
                    </th>
                    <th
                      className="py-2 px-3 text-left border-r border-[#242933]"
                      scope="col"
                    >
                      Chapter
                    </th>
                    <th
                      className="py-2 px-2 w-[78px] text-center border-r border-[#242933]"
                      scope="col"
                    >
                      Theory
                    </th>
                    <th
                      className="py-2 px-2 w-[96px] text-center border-r border-[#242933]"
                      scope="col"
                      title="Click to count 1x, 2x, 3x… Right-click to subtract"
                    >
                      <span className="block leading-tight">3 Yr PYQ</span>
                      <span className="block text-[9px] font-normal opacity-70 mt-0.5">
                        2026–24
                      </span>
                    </th>
                    <th
                      className="py-2 px-2 w-[96px] text-center border-r border-[#242933]"
                      scope="col"
                      title="Click to count 1x, 2x, 3x… Right-click to subtract"
                    >
                      <span className="block leading-tight">2 Yr PYQ</span>
                      <span className="block text-[9px] font-normal opacity-70 mt-0.5">
                        2023–22
                      </span>
                    </th>
                    <th
                      className="py-2 px-2 w-[84px] text-center border-r border-[#242933]"
                      scope="col"
                      title="Click to count 1x, 2x, 3x… Right-click to subtract"
                    >
                      Revision
                    </th>
                    <th
                      className="py-2 px-2.5 w-[56px] text-center border-r border-[#242933]"
                      scope="col"
                    >
                      Prog
                    </th>
                    <th className="py-2 px-2 w-[42px] text-center" scope="col">
                      Note
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredChapters.map((chapter, idx) => {
                    const state = chaptersState[chapter.id] ?? DEFAULT_CHAPTER_STATE;
                    const doneCount = countChapterMilestones(state);
                    const complete = isChapterComplete(state);
                    const isExpanded = expandedId === chapter.id;
                    const hasNote = state.note.trim().length > 0;
                    const displayIdx = String(subject === 'all' ? idx + 1 : chapter.sNo).padStart(
                      2,
                      '0',
                    );

                    return (
                      <DesktopRowGroup
                        key={chapter.id}
                        chapter={chapter}
                        displayIdx={displayIdx}
                        isEven={idx % 2 === 1}
                        showSubject={subject === 'all'}
                        state={state}
                        doneCount={doneCount}
                        complete={complete}
                        isExpanded={isExpanded}
                        hasNote={hasNote}
                        pdfCount={pdfCounts[chapter.id] ?? 0}
                        onToggleTheory={onToggleTheory}
                        onChangeCounter={onChangeCounter}
                        onToggleChapterAll={onToggleChapterAll}
                        onToggleExpand={() => setExpandedId(isExpanded ? null : chapter.id)}
                        onUpdateChapterDetails={onUpdateChapterDetails}
                        onPdfCountChange={onPdfCountChange}
                        onPreviewPdf={onPreviewPdf}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Stacked Cards */}
            <div className="lg:hidden divide-y divide-[#242933]">
              {filteredChapters.map((chapter, idx) => {
                const state = chaptersState[chapter.id] ?? DEFAULT_CHAPTER_STATE;
                const doneCount = countChapterMilestones(state);
                const complete = isChapterComplete(state);
                const isExpanded = expandedId === chapter.id;
                const hasNote = state.note.trim().length > 0;
                const pdfCount = pdfCounts[chapter.id] ?? 0;
                const displayIdx = String(subject === 'all' ? idx + 1 : chapter.sNo).padStart(
                  2,
                  '0',
                );

                return (
                  <div
                    key={chapter.id}
                    className={
                      doneCount > 0 ? 'bg-[#00E599]/[0.05]' : 'bg-[#131518]'
                    }
                  >
                    <div className="p-3.5">
                      <div className="flex items-start gap-2">
                        <StampCheckbox
                          checked={complete}
                          label={`Mark all milestones done for ${chapter.name}`}
                          onClick={() => onToggleChapterAll(chapter.id, !complete)}
                        />
                        <div className="flex-1 min-w-0 pt-0.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3
                              className={`font-display text-[13.5px] font-bold leading-snug ${
                                complete
                                  ? 'text-[#00E599] line-through'
                                  : doneCount > 0
                                    ? 'text-[#00E599]'
                                    : 'text-white'
                              }`}
                            >
                              <span className="font-mono text-[10.5px] text-[#8C96A5] mr-1.5 tabular-nums">
                                {displayIdx}
                              </span>
                              {chapter.name}
                            </h3>
                            <span
                              className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                                doneCount > 0 ? 'text-[#00E599]' : 'text-[#C3C9D2]'
                              }`}
                            >
                              {doneCount}/{MILESTONE_COLUMNS.length}
                            </span>
                          </div>
                          <ChapterTags chapter={chapter} showSubject={subject === 'all'} />
                          {state.confidence !== 'none' && (
                            <span
                              className={`inline-block mt-1 font-mono text-[10px] font-bold uppercase ${
                                CONFIDENCE_TEXT_CLASS[state.confidence]
                              }`}
                            >
                              {CONFIDENCE_LABEL[state.confidence]} confidence
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={state.theory}
                          onClick={() => onToggleTheory(chapter.id)}
                          className={`min-h-[42px] px-3 py-2 border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            state.theory
                              ? 'bg-[#00E599]/12 border-[#00E599]/50 text-[#00E599]'
                              : 'bg-[#0E1013] border-[#242933] text-[#C3C9D2] hover:text-white'
                          }`}
                        >
                          <span className="font-mono text-[11px] font-bold">Theory</span>
                          <span
                            className={`w-4 h-4 border flex items-center justify-center shrink-0 ${
                              state.theory
                                ? 'bg-[#00E599] border-[#00E599] text-black v4-check-glow'
                                : 'bg-[#0A0C0E] border-[#3B4252] text-transparent'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                          </span>
                        </button>

                        {COUNTER_LABELS.map((col) => {
                          const val = state[col.key];
                          return (
                            <button
                              key={col.key}
                              type="button"
                              onClick={() => onChangeCounter(chapter.id, col.key, 1)}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                if (val > 0) onChangeCounter(chapter.id, col.key, -1);
                              }}
                              className={`min-h-[42px] px-3 py-2 border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                val > 0
                                  ? 'bg-[#00E599]/12 border-[#00E599]/50 text-[#00E599]'
                                  : 'bg-[#0E1013] border-[#242933] text-[#C3C9D2] hover:text-white'
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="block font-mono text-[11px] font-bold leading-tight">
                                  {col.label}
                                </span>
                                {col.sub && (
                                  <span className="block font-mono text-[9.5px] opacity-75">
                                    {col.sub}
                                  </span>
                                )}
                              </div>
                              <span
                                className={`min-w-[26px] px-1.5 py-[2px] border font-mono text-[10px] font-bold tabular-nums text-center shrink-0 ${
                                  val > 0
                                    ? 'bg-[#00E599] border-[#00E599] text-black'
                                    : 'bg-[#0C0E11] border-[#242933] text-[#8C96A5]'
                                }`}
                              >
                                {val}x
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : chapter.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10.5px] font-semibold cursor-pointer ${
                            hasNote || pdfCount > 0 || isExpanded
                              ? 'text-[#FF5A36] hover:bg-[#FF5A36]/10'
                              : 'text-[#8C96A5] hover:text-white hover:bg-white/[0.04]'
                          }`}
                        >
                          <StickyNote className="w-3 h-3" />
                          {pdfCount > 0
                            ? `Notes & ${pdfCount} PDF${pdfCount === 1 ? '' : 's'}`
                            : hasNote
                              ? 'Edit note & PDFs'
                              : 'Notes & PDFs'}
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <NoteEditorDrawer
                        chapterId={chapter.id}
                        chapterName={chapter.name}
                        state={state}
                        onChangeCounter={onChangeCounter}
                        onSaveDetails={onUpdateChapterDetails}
                        onPdfCountChange={onPdfCountChange}
                        onPreviewPdf={onPreviewPdf}
                        onClose={() => setExpandedId(null)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface DesktopRowProps {
  chapter: ChapterDefinition;
  displayIdx: string;
  isEven: boolean;
  showSubject: boolean;
  state: ChapterState;
  doneCount: number;
  complete: boolean;
  isExpanded: boolean;
  hasNote: boolean;
  pdfCount: number;
  onToggleTheory: (chapterId: string) => void;
  onChangeCounter: (chapterId: string, key: CounterMilestoneKey, delta: number) => void;
  onToggleChapterAll: (chapterId: string, checked: boolean) => void;
  onToggleExpand: () => void;
  onUpdateChapterDetails: (
    chapterId: string,
    patch: { confidence?: ConfidenceLevel; note?: string },
  ) => void;
  onPdfCountChange: (chapterId: string, count: number) => void;
  onPreviewPdf: (pdf: ChapterPdfMeta) => void;
}

function DesktopRowGroup({
  chapter,
  displayIdx,
  isEven,
  showSubject,
  state,
  doneCount,
  complete,
  isExpanded,
  hasNote,
  pdfCount,
  onToggleTheory,
  onChangeCounter,
  onToggleChapterAll,
  onToggleExpand,
  onUpdateChapterDetails,
  onPdfCountChange,
  onPreviewPdf,
}: DesktopRowProps) {
  const hasProgress = doneCount > 0;
  const rowBgClass = hasProgress
    ? 'bg-[#00E599]/[0.05] hover:bg-[#00E599]/[0.08]'
    : isEven
      ? 'bg-[#111316] hover:bg-[#1A1E26]'
      : 'bg-[#131518] hover:bg-[#1A1E26]';

  return (
    <>
      <tr className={`border-b border-[#1A1E24] transition-colors ${rowBgClass}`}>
        <td className="py-1.5 px-2 text-center align-middle border-r border-[#1C2027]">
          <StampCheckbox
            checked={complete}
            label={`Mark all milestones done for ${chapter.name}`}
            onClick={() => onToggleChapterAll(chapter.id, !complete)}
          />
        </td>
        <td
          className={`py-1.5 px-2 text-center font-mono text-[11px] font-bold tabular-nums align-middle border-r border-[#1C2027] ${
            hasProgress ? 'text-[#00E599]' : 'text-[#C3C9D2]'
          }`}
        >
          {displayIdx}
        </td>
        <td className="py-1.5 px-3 align-middle border-r border-[#1C2027]">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={`font-display text-[13.5px] font-bold leading-snug ${
                complete
                  ? 'text-[#00E599] line-through'
                  : hasProgress
                    ? 'text-[#00E599]'
                    : 'text-white'
              }`}
            >
              {chapter.name}
            </span>
            {state.confidence !== 'none' && (
              <span
                className={`font-mono text-[9.5px] font-bold uppercase shrink-0 ${
                  CONFIDENCE_TEXT_CLASS[state.confidence]
                }`}
              >
                {CONFIDENCE_LABEL[state.confidence]}
              </span>
            )}
          </div>
          <ChapterTags chapter={chapter} showSubject={showSubject} />
        </td>
        <td className="py-1.5 px-2 text-center align-middle border-r border-[#1C2027]">
          <StampCheckbox
            checked={state.theory}
            label={`${chapter.name}: Theory`}
            onClick={() => onToggleTheory(chapter.id)}
          />
        </td>
        <td className="py-1.5 px-2 text-center align-middle border-r border-[#1C2027]">
          <RepeatCounterBadge
            count={state.pyq26_24}
            label={`${chapter.name}: 3 Yr PYQ (2026–24)`}
            onIncrement={() => onChangeCounter(chapter.id, 'pyq26_24', 1)}
            onDecrement={() => onChangeCounter(chapter.id, 'pyq26_24', -1)}
          />
        </td>
        <td className="py-1.5 px-2 text-center align-middle border-r border-[#1C2027]">
          <RepeatCounterBadge
            count={state.pyq23_22}
            label={`${chapter.name}: 2 Yr PYQ (2023–22)`}
            onIncrement={() => onChangeCounter(chapter.id, 'pyq23_22', 1)}
            onDecrement={() => onChangeCounter(chapter.id, 'pyq23_22', -1)}
          />
        </td>
        <td className="py-1.5 px-2 text-center align-middle border-r border-[#1C2027]">
          <RepeatCounterBadge
            count={state.revision}
            label={`${chapter.name}: Revision`}
            onIncrement={() => onChangeCounter(chapter.id, 'revision', 1)}
            onDecrement={() => onChangeCounter(chapter.id, 'revision', -1)}
          />
        </td>
        <td
          className={`py-1.5 px-2 text-right font-mono text-[11px] font-bold tabular-nums align-middle border-r border-[#1C2027] ${
            hasProgress ? 'text-[#00E599]' : 'text-[#C3C9D2]'
          }`}
        >
          {doneCount}/{MILESTONE_COLUMNS.length}
        </td>
        <td className="py-1.5 px-1.5 text-center align-middle">
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={`${isExpanded ? 'Collapse' : 'Open'} notes and PDFs for ${chapter.name}${pdfCount > 0 ? ` (${pdfCount} PDF${pdfCount === 1 ? '' : 's'})` : ''}`}
            title={
              pdfCount > 0
                ? `${pdfCount} PDF${pdfCount === 1 ? '' : 's'} attached`
                : 'Open notes & upload PDFs'
            }
            className={`relative inline-flex items-center justify-center w-8 h-7 transition-colors cursor-pointer ${
              isExpanded || hasNote || pdfCount > 0
                ? 'text-[#FF5A36] bg-[#FF5A36]/15 hover:bg-[#FF5A36]/25'
                : 'text-[#8C96A5]/70 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            {pdfCount > 0 && (
              <span className="ml-0.5 font-mono text-[9.5px] font-bold leading-none tabular-nums">
                {pdfCount}
              </span>
            )}
          </button>
        </td>
      </tr>
      {isExpanded && (
        <tr>
          <td colSpan={9} className="p-0">
            <NoteEditorDrawer
              chapterId={chapter.id}
              chapterName={chapter.name}
              state={state}
              onChangeCounter={onChangeCounter}
              onSaveDetails={onUpdateChapterDetails}
              onPdfCountChange={onPdfCountChange}
              onPreviewPdf={onPreviewPdf}
              onClose={onToggleExpand}
            />
          </td>
        </tr>
      )}
    </>
  );
}
