import {
  createInitialChapters,
  createInitialSnapshot,
  createInitialTests,
  DEFAULT_EXAM_TARGET,
  TOTAL_MOCK_TESTS,
} from '../data/syllabus';
import {
  FIELD_LIMITS,
  type ChapterState,
  type ConfidenceLevel,
  type MockTestState,
  type TrackerSnapshot,
} from '../types';

const STORAGE_KEY = 'jee_2027_tracker_guest_v2';

const VALID_CONFIDENCE: Set<ConfidenceLevel> = new Set(['none', 'low', 'medium', 'high']);

function sanitizeCount(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  const intVal = Math.floor(val);
  if (intVal < 0) return 0;
  if (intVal > FIELD_LIMITS.maxRepeatCount) return FIELD_LIMITS.maxRepeatCount;
  return intVal;
}

export function sanitizeChapterState(raw?: Record<string, unknown>): ChapterState {
  const conf =
    typeof raw?.confidence === 'string' && VALID_CONFIDENCE.has(raw.confidence as ConfidenceLevel)
      ? (raw.confidence as ConfidenceLevel)
      : 'none';

  // Seamlessly migrate legacy `notes` checkmark into `theory`
  const theory =
    typeof raw?.theory === 'boolean' ? raw.theory : Boolean(raw?.notes);

  return {
    theory,
    pyq26_24: sanitizeCount(raw?.pyq26_24),
    pyq23_22: sanitizeCount(raw?.pyq23_22),
    revision: sanitizeCount(raw?.revision),
    confidence: conf,
    note: typeof raw?.note === 'string' ? raw.note.slice(0, FIELD_LIMITS.noteMax) : '',
  };
}

export function sanitizeTestState(num: number, raw?: Partial<MockTestState>): MockTestState {
  const rawDate = typeof raw?.dateTaken === 'string' ? raw.dateTaken : '';
  return {
    number: num,
    completed: Boolean(raw?.completed),
    score: typeof raw?.score === 'string' ? raw.score.slice(0, FIELD_LIMITS.scoreMax) : '',
    dateTaken: FIELD_LIMITS.optionalDatePattern.test(rawDate) ? rawDate : '',
  };
}

export function loadGuestSnapshot(): TrackerSnapshot {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem('jee_2027_tracker_guest_v1');
    if (!raw) return createInitialSnapshot();
    const parsed = JSON.parse(raw) as Partial<TrackerSnapshot>;

    const baseChapters = createInitialChapters();
    if (parsed.chapters && typeof parsed.chapters === 'object') {
      for (const id of Object.keys(baseChapters)) {
        if (parsed.chapters[id]) {
          baseChapters[id] = sanitizeChapterState(
            parsed.chapters[id] as unknown as Record<string, unknown>,
          );
        }
      }
    }

    const baseTests = createInitialTests();
    for (let i = 1; i <= TOTAL_MOCK_TESTS; i += 1) {
      if (parsed.tests?.[i]) {
        baseTests[i] = sanitizeTestState(i, parsed.tests[i]);
      }
    }

    const rawExamDate =
      typeof parsed.target?.examDate === 'string' &&
      FIELD_LIMITS.datePattern.test(parsed.target.examDate)
        ? parsed.target.examDate
        : DEFAULT_EXAM_TARGET.examDate;
    const rawExamLabel =
      typeof parsed.target?.examLabel === 'string' && parsed.target.examLabel.trim().length > 0
        ? parsed.target.examLabel.trim().slice(0, FIELD_LIMITS.examLabelMax)
        : DEFAULT_EXAM_TARGET.examLabel;

    return {
      target: { examDate: rawExamDate, examLabel: rawExamLabel },
      chapters: baseChapters,
      tests: baseTests,
    };
  } catch {
    return createInitialSnapshot();
  }
}

export function saveGuestSnapshot(snapshot: TrackerSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function clearGuestSnapshot(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem('jee_2027_tracker_guest_v1');
  } catch {
    // Ignore storage errors
  }
}
