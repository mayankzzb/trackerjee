import type {
  ChapterDefinition,
  ChapterState,
  ExamTarget,
  MilestoneKey,
  MockTestState,
  SubjectKey,
  TrackerSnapshot,
} from '../types';

export interface MilestoneColumnMeta {
  key: MilestoneKey;
  label: string;
  shortLabel: string;
  subtitle?: string;
  repeatable: boolean;
}

export const MILESTONE_COLUMNS: MilestoneColumnMeta[] = [
  {
    key: 'theory',
    label: 'Theory',
    shortLabel: 'Theory',
    repeatable: false,
  },
  {
    key: 'pyq26_24',
    label: '3 Yr PYQs (2026–24)',
    shortLabel: '2026–24 PYQ',
    subtitle: '3 yrs',
    repeatable: true,
  },
  {
    key: 'pyq23_22',
    label: '2 Yr PYQs (2023–22)',
    shortLabel: '2023–22 PYQ',
    subtitle: '2 yrs',
    repeatable: true,
  },
  {
    key: 'revision',
    label: 'Revision',
    shortLabel: 'Revision',
    repeatable: true,
  },
];

export const SUBJECT_META: Record<
  SubjectKey,
  {
    label: string;
    shortLabel: string;
    accent: string;
    accentSoft: string;
    barClass: string;
    textAccentClass: string;
    pdfSummary: string;
    totalCount: number;
  }
> = {
  physics: {
    label: 'Physics',
    shortLabel: 'Physics',
    accent: '#3E7BFA',
    accentSoft: 'rgba(62, 123, 250, 0.14)',
    barClass: 'bg-[#3E7BFA]',
    textAccentClass: 'text-[#3E7BFA]',
    pdfSummary: '11 units · 21 tests',
    totalCount: 11,
  },
  chemistry: {
    label: 'Chemistry',
    shortLabel: 'Chemistry',
    accent: '#00E599',
    accentSoft: 'rgba(0, 229, 153, 0.12)',
    barClass: 'bg-[#00E599]',
    textAccentClass: 'text-[#00E599]',
    pdfSummary: '19 ch · 31 shifts',
    totalCount: 19,
  },
  maths: {
    label: 'Mathematics',
    shortLabel: 'Maths',
    accent: '#FFD027',
    accentSoft: 'rgba(255, 208, 39, 0.12)',
    barClass: 'bg-[#FFD027]',
    textAccentClass: 'text-[#FFD027]',
    pdfSummary: '5 chapters · 21 tests',
    totalCount: 5,
  },
};

export const EXAM_PRESETS: ExamTarget[] = [
  { examDate: '2027-01-21', examLabel: 'JEE Main 2027 (Session 1)' },
  { examDate: '2027-04-02', examLabel: 'JEE Main 2027 (Session 2)' },
];

export const DEFAULT_EXAM_TARGET: ExamTarget = EXAM_PRESETS[0];

export const SYLLABUS_CHAPTERS: ChapterDefinition[] = [
  // ---- Physics (11 Units) ----
  {
    id: 'phys-1',
    subject: 'physics',
    sNo: 1,
    name: 'Kinematics',
    group: 'Mechanics',
  },
  {
    id: 'phys-2',
    subject: 'physics',
    sNo: 2,
    name: "Newton's Laws of Motion",
    group: 'Mechanics',
  },
  {
    id: 'phys-3',
    subject: 'physics',
    sNo: 3,
    name: 'Work, Power & Energy',
    group: 'Mechanics',
  },
  {
    id: 'phys-4',
    subject: 'physics',
    sNo: 4,
    name: 'Electrostatics + Capacitance + Gravitation',
    group: 'Electromagnetism',
  },
  {
    id: 'phys-5',
    subject: 'physics',
    sNo: 5,
    name: 'Current Electricity',
    group: 'Electromagnetism',
  },
  {
    id: 'phys-6',
    subject: 'physics',
    sNo: 6,
    name: 'EMI + AC',
    group: 'Electromagnetism',
  },
  {
    id: 'phys-7',
    subject: 'physics',
    sNo: 7,
    name: 'Geometrical Optics',
    group: 'Optics & Waves',
  },
  {
    id: 'phys-8',
    subject: 'physics',
    sNo: 8,
    name: 'Electromagnetic Waves + Wave Optics',
    group: 'Optics & Waves',
  },
  {
    id: 'phys-9',
    subject: 'physics',
    sNo: 9,
    name: 'Modern Physics',
    group: 'Modern Physics',
  },
  {
    id: 'phys-10',
    subject: 'physics',
    sNo: 10,
    name: 'Elasticity, Heat & Thermodynamics',
    group: 'Thermal & Matter',
  },
  {
    id: 'phys-11',
    subject: 'physics',
    sNo: 11,
    name: 'Units & Dimensions',
    group: 'Foundations',
  },

  // ---- Chemistry (19 Chapters · 31 Shifts · 20–24 Questions Expected) ----
  {
    id: 'chem-1',
    subject: 'chemistry',
    sNo: 1,
    name: 'Mole Concept',
    group: 'Physical',
    shifts: 1,
    expectedQuestions: '1–2 Qs',
  },
  {
    id: 'chem-2',
    subject: 'chemistry',
    sNo: 2,
    name: 'Structure of Atom',
    group: 'Physical',
    shifts: 1,
    expectedQuestions: '1 Q',
  },
  {
    id: 'chem-3',
    subject: 'chemistry',
    sNo: 3,
    name: 'Periodic Table',
    group: 'Inorganic',
    shifts: 1,
    expectedQuestions: '1–2 Qs',
  },
  {
    id: 'chem-4',
    subject: 'chemistry',
    sNo: 4,
    name: 'Chemical Bonding',
    group: 'Inorganic',
    shifts: 2,
    expectedQuestions: '1–2 Qs',
  },
  {
    id: 'chem-5',
    subject: 'chemistry',
    sNo: 5,
    name: 'Coordination Compounds',
    group: 'Inorganic',
    shifts: 2,
    expectedQuestions: '2–3 Qs',
  },
  {
    id: 'chem-6',
    subject: 'chemistry',
    sNo: 6,
    name: 'Redox Reaction',
    group: 'Physical',
    shifts: 1,
    expectedQuestions: '0–1 Q',
  },
  {
    id: 'chem-7',
    subject: 'chemistry',
    sNo: 7,
    name: 'Solutions',
    group: 'Physical',
    shifts: 2,
    expectedQuestions: '1 Q',
  },
  {
    id: 'chem-8',
    subject: 'chemistry',
    sNo: 8,
    name: 'Electrochemistry',
    group: 'Physical',
    shifts: 2,
    expectedQuestions: '1–2 Qs',
  },
  {
    id: 'chem-9',
    subject: 'chemistry',
    sNo: 9,
    name: 'Chemical Kinetics',
    group: 'Physical',
    shifts: 2,
    expectedQuestions: '1–2 Qs',
  },
  {
    id: 'chem-10',
    subject: 'chemistry',
    sNo: 10,
    name: 'Nomenclature & Isomerism',
    group: 'Organic',
    shifts: 2,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-11',
    subject: 'chemistry',
    sNo: 11,
    name: 'General Organic Chemistry',
    group: 'Organic',
    shifts: 2,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-12',
    subject: 'chemistry',
    sNo: 12,
    name: 'Hydrocarbons',
    group: 'Organic',
    shifts: 2,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-13',
    subject: 'chemistry',
    sNo: 13,
    name: 'Haloalkanes & Haloarenes',
    group: 'Organic',
    shifts: 2,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-14',
    subject: 'chemistry',
    sNo: 14,
    name: 'Alcohol, Ethers & Phenols',
    group: 'Organic',
    shifts: 2,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-15',
    subject: 'chemistry',
    sNo: 15,
    name: 'Aldehydes, Ketones & Carboxylic Acids',
    group: 'Organic',
    shifts: 2,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-16',
    subject: 'chemistry',
    sNo: 16,
    name: 'Amines',
    group: 'Organic',
    shifts: 2,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-17',
    subject: 'chemistry',
    sNo: 17,
    name: 'Biomolecules',
    group: 'Organic',
    shifts: 1,
    expectedQuestions: '9–10 (Total OC)',
  },
  {
    id: 'chem-18',
    subject: 'chemistry',
    sNo: 18,
    name: 'p-Block Elements',
    group: 'Inorganic',
    shifts: 1,
    expectedQuestions: '0–1 Q',
  },
  {
    id: 'chem-19',
    subject: 'chemistry',
    sNo: 19,
    name: 'd & f-Block Elements',
    group: 'Inorganic',
    shifts: 1,
    expectedQuestions: '0–2 Qs',
  },

  // ---- Mathematics (5 Chapters · 6–8 Questions Expected) ----
  {
    id: 'math-1',
    subject: 'maths',
    sNo: 1,
    name: 'Quadratic Equation',
    group: 'Easy & Small',
    expectedQuestions: '2–3 (Group)',
  },
  {
    id: 'math-2',
    subject: 'maths',
    sNo: 2,
    name: 'Statistics',
    group: 'Easy & Small',
    expectedQuestions: '2–3 (Group)',
  },
  {
    id: 'math-3',
    subject: 'maths',
    sNo: 3,
    name: 'Straight Lines',
    group: 'Easy & Small',
    expectedQuestions: '2–3 (Group)',
  },
  {
    id: 'math-4',
    subject: 'maths',
    sNo: 4,
    name: 'Matrices & Determinants',
    group: 'High Scoring',
    expectedQuestions: '4–5 (Group)',
  },
  {
    id: 'math-5',
    subject: 'maths',
    sNo: 5,
    name: 'Vectors & 3D Geometry',
    group: 'High Scoring',
    expectedQuestions: '4–5 (Group)',
  },
];

export const TOTAL_MOCK_TESTS = 21;

export const DEFAULT_CHAPTER_STATE: ChapterState = {
  theory: false,
  pyq26_24: 0,
  pyq23_22: 0,
  revision: 0,
  confidence: 'none',
  note: '',
};

export function createInitialChapters(): Record<string, ChapterState> {
  const map: Record<string, ChapterState> = {};
  for (const ch of SYLLABUS_CHAPTERS) {
    // Structure of Atom (chem-2) carries a checkmark in the attached Chemistry PDF
    map[ch.id] =
      ch.id === 'chem-2'
        ? { ...DEFAULT_CHAPTER_STATE, theory: true }
        : { ...DEFAULT_CHAPTER_STATE };
  }
  return map;
}

export function createInitialTests(): Record<number, MockTestState> {
  const map: Record<number, MockTestState> = {};
  for (let i = 1; i <= TOTAL_MOCK_TESTS; i += 1) {
    map[i] = {
      number: i,
      completed: false,
      score: '',
      dateTaken: '',
    };
  }
  return map;
}

export function createInitialSnapshot(): TrackerSnapshot {
  return {
    target: { ...DEFAULT_EXAM_TARGET },
    chapters: createInitialChapters(),
    tests: createInitialTests(),
  };
}

export function isMilestoneDone(state: ChapterState, key: MilestoneKey): boolean {
  if (key === 'theory') return state.theory;
  return state[key] > 0;
}

export function countChapterMilestones(state: ChapterState): number {
  let count = 0;
  for (const col of MILESTONE_COLUMNS) {
    if (isMilestoneDone(state, col.key)) count += 1;
  }
  return count;
}

export function isChapterComplete(state: ChapterState): boolean {
  return countChapterMilestones(state) === MILESTONE_COLUMNS.length;
}
