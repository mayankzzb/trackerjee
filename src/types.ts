export type SubjectKey = 'physics' | 'chemistry' | 'maths';

export type NavTab = 'overview' | 'physics' | 'chemistry' | 'maths' | 'tests';

export type MilestoneKey = 'theory' | 'pyq26_24' | 'pyq23_22' | 'revision';

export type CounterMilestoneKey = 'pyq26_24' | 'pyq23_22' | 'revision';

export type ConfidenceLevel = 'none' | 'low' | 'medium' | 'high';

export type StatusFilter = 'all' | 'not_started' | 'in_progress' | 'done';

export interface ChapterDefinition {
  id: string;
  subject: SubjectKey;
  sNo: number;
  name: string;
  group: string;
  shifts?: number;
  expectedQuestions?: string;
}

export interface ChapterState {
  theory: boolean;
  pyq26_24: number;
  pyq23_22: number;
  revision: number;
  confidence: ConfidenceLevel;
  note: string;
}

export interface MockTestState {
  number: number;
  completed: boolean;
  score: string;
  dateTaken: string;
}

export interface ExamTarget {
  examDate: string; // YYYY-MM-DD
  examLabel: string;
}

export interface TrackerSnapshot {
  target: ExamTarget;
  chapters: Record<string, ChapterState>;
  tests: Record<number, MockTestState>;
}

// Validation limits synced with firebase-blueprint.json
export const FIELD_LIMITS = {
  examLabelMax: 80,
  noteMax: 280,
  scoreMax: 16,
  maxRepeatCount: 99,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  optionalDatePattern: /^(|[0-9]{4}-[0-9]{2}-[0-9]{2})$/,
  chapterIdPattern: /^(math|phys|chem)-([1-9]|1[0-9])$/,
  testIdPattern: /^test-([1-9]|1[0-9]|2[0-1])$/,
} as const;
