import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createInitialChapters,
  createInitialTests,
  DEFAULT_EXAM_TARGET,
  SYLLABUS_CHAPTERS,
  TOTAL_MOCK_TESTS,
} from '../data/syllabus';
import {
  FIELD_LIMITS,
  type ChapterState,
  type ExamTarget,
  type MockTestState,
  type TrackerSnapshot,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeChapterState, sanitizeTestState } from './storage';

function sanitizeTarget(target: ExamTarget): ExamTarget {
  const safeDate = FIELD_LIMITS.datePattern.test(target.examDate)
    ? target.examDate
    : DEFAULT_EXAM_TARGET.examDate;
  const trimmedLabel = target.examLabel.trim();
  const safeLabel =
    trimmedLabel.length > 0
      ? trimmedLabel.slice(0, FIELD_LIMITS.examLabelMax)
      : DEFAULT_EXAM_TARGET.examLabel;
  return { examDate: safeDate, examLabel: safeLabel };
}

export async function ensureUserSettingsDoc(
  uid: string,
  preferredTarget: ExamTarget = DEFAULT_EXAM_TARGET,
): Promise<{ target: ExamTarget; isNewUser: boolean }> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        target: sanitizeTarget({
          examDate: typeof data.examDate === 'string' ? data.examDate : DEFAULT_EXAM_TARGET.examDate,
          examLabel:
            typeof data.examLabel === 'string' ? data.examLabel : DEFAULT_EXAM_TARGET.examLabel,
        }),
        isNewUser: false,
      };
    }

    const clean = sanitizeTarget(preferredTarget);
    await setDoc(userRef, {
      uid,
      examDate: clean.examDate,
      examLabel: clean.examLabel,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { target: clean, isNewUser: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserSnapshot(
  uid: string,
  seedFromGuest?: TrackerSnapshot,
): Promise<TrackerSnapshot> {
  const userPath = `users/${uid}`;
  const chaptersPath = `users/${uid}/chapters`;
  const testsPath = `users/${uid}/tests`;

  const { target, isNewUser } = await ensureUserSettingsDoc(
    uid,
    seedFromGuest?.target ?? DEFAULT_EXAM_TARGET,
  );

  if (isNewUser && seedFromGuest) {
    try {
      const batch = writeBatch(db);
      for (const ch of SYLLABUS_CHAPTERS) {
        const clean = sanitizeChapterState(
          seedFromGuest.chapters[ch.id] as unknown as Record<string, unknown>,
        );
        const hasActivity =
          clean.theory ||
          clean.pyq26_24 > 0 ||
          clean.pyq23_22 > 0 ||
          clean.revision > 0 ||
          clean.confidence !== 'none' ||
          clean.note.length > 0;
        if (hasActivity) {
          const chRef = doc(db, 'users', uid, 'chapters', ch.id);
          batch.set(chRef, {
            uid,
            chapterId: ch.id,
            ...clean,
            updatedAt: serverTimestamp(),
          });
        }
      }
      for (let i = 1; i <= TOTAL_MOCK_TESTS; i += 1) {
        const clean = sanitizeTestState(i, seedFromGuest.tests[i]);
        if (clean.completed || clean.score.length > 0 || clean.dateTaken.length > 0) {
          const testId = `test-${i}`;
          const tRef = doc(db, 'users', uid, 'tests', testId);
          batch.set(tRef, {
            uid,
            testId,
            number: i,
            completed: clean.completed,
            score: clean.score,
            dateTaken: clean.dateTaken,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      return {
        target,
        chapters: { ...seedFromGuest.chapters },
        tests: { ...seedFromGuest.tests },
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }

  const chapters = createInitialChapters();
  try {
    const chQuery = query(
      collection(db, 'users', uid, 'chapters'),
      where('uid', '==', uid),
      limit(50),
    );
    const chSnap = await getDocs(chQuery);
    chSnap.forEach((docSnap) => {
      const id = docSnap.id;
      if (id in chapters) {
        chapters[id] = sanitizeChapterState(docSnap.data() as Record<string, unknown>);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chaptersPath);
  }

  const tests = createInitialTests();
  try {
    const tQuery = query(
      collection(db, 'users', uid, 'tests'),
      where('uid', '==', uid),
      limit(25),
    );
    const tSnap = await getDocs(tQuery);
    tSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const num =
        typeof data.number === 'number'
          ? data.number
          : Number(docSnap.id.replace('test-', ''));
      if (Number.isInteger(num) && num >= 1 && num <= TOTAL_MOCK_TESTS) {
        tests[num] = sanitizeTestState(num, data as Partial<MockTestState>);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, testsPath);
  }

  return { target, chapters, tests };
}

export async function saveExamTarget(uid: string, target: ExamTarget): Promise<void> {
  const path = `users/${uid}`;
  const clean = sanitizeTarget(target);
  try {
    await ensureUserSettingsDoc(uid, clean);
    await updateDoc(doc(db, 'users', uid), {
      examDate: clean.examDate,
      examLabel: clean.examLabel,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveChapterState(
  uid: string,
  chapterId: string,
  state: ChapterState,
): Promise<void> {
  if (!FIELD_LIMITS.chapterIdPattern.test(chapterId)) {
    throw new Error(`Invalid chapter ID: ${chapterId}`);
  }
  const path = `users/${uid}/chapters/${chapterId}`;
  const clean = sanitizeChapterState(state as unknown as Record<string, unknown>);
  const chRef = doc(db, 'users', uid, 'chapters', chapterId);

  // Full setDoc guarantees any legacy fields from older docs are cleanly replaced
  try {
    await setDoc(chRef, {
      uid,
      chapterId,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveChaptersBatch(
  uid: string,
  updates: Record<string, ChapterState>,
): Promise<void> {
  const entries = Object.entries(updates).filter(([id]) => FIELD_LIMITS.chapterIdPattern.test(id));
  if (entries.length === 0) return;

  const path = `users/${uid}/chapters`;
  try {
    const batch = writeBatch(db);
    for (const [chapterId, state] of entries) {
      const clean = sanitizeChapterState(state as unknown as Record<string, unknown>);
      const chRef = doc(db, 'users', uid, 'chapters', chapterId);
      batch.set(chRef, {
        uid,
        chapterId,
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMockTestState(
  uid: string,
  test: MockTestState,
): Promise<void> {
  const num = test.number;
  if (!Number.isInteger(num) || num < 1 || num > TOTAL_MOCK_TESTS) {
    throw new Error(`Invalid mock test number: ${num}`);
  }
  const testId = `test-${num}`;
  const path = `users/${uid}/tests/${testId}`;
  const clean = sanitizeTestState(num, test);
  const tRef = doc(db, 'users', uid, 'tests', testId);

  try {
    const snap = await getDoc(tRef);
    if (snap.exists()) {
      await updateDoc(tRef, {
        completed: clean.completed,
        score: clean.score,
        dateTaken: clean.dateTaken,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(tRef, {
        uid,
        testId,
        number: num,
        completed: clean.completed,
        score: clean.score,
        dateTaken: clean.dateTaken,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
