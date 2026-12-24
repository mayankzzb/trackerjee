import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { ChapterTable } from './components/ChapterTable';
import { CountdownHero } from './components/CountdownHero';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { MockTestsPanel } from './components/MockTestsPanel';
import { PdfViewerModal } from './components/PdfViewerModal';
import { SubjectSummaryRow } from './components/SubjectSummaryRow';
import { listAllPdfCounts, type ChapterPdfMeta } from './lib/pdfStore';
import {
  countChapterMilestones,
  DEFAULT_CHAPTER_STATE,
  isChapterComplete,
  MILESTONE_COLUMNS,
  SYLLABUS_CHAPTERS,
  TOTAL_MOCK_TESTS,
} from './data/syllabus';
import { auth, googleProvider } from './lib/firebase';
import {
  clearGuestSnapshot,
  loadGuestSnapshot,
  saveGuestSnapshot,
} from './lib/storage';
import {
  loadUserSnapshot,
  saveChaptersBatch,
  saveChapterState,
  saveExamTarget,
  saveMockTestState,
} from './lib/trackerService';
import {
  FIELD_LIMITS,
  type ChapterState,
  type ConfidenceLevel,
  type CounterMilestoneKey,
  type ExamTarget,
  type MockTestState,
  type NavTab,
  type SubjectKey,
  type TrackerSnapshot,
} from './types';

function TrackerApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncState, setSyncState] = useState<'local' | 'saving' | 'saved' | 'error'>('local');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [snapshot, setSnapshot] = useState<TrackerSnapshot>(() => loadGuestSnapshot());
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [tableSubject, setTableSubject] = useState<SubjectKey | 'all'>('all');
  const [pdfCounts, setPdfCounts] = useState<Record<string, number>>({});
  const [previewPdf, setPreviewPdf] = useState<ChapterPdfMeta | null>(null);

  useEffect(() => {
    listAllPdfCounts()
      .then(setPdfCounts)
      .catch(() => {
        // Ignore IndexedDB unavailability in restricted environments
      });
  }, []);

  const handlePdfCountChange = useCallback((chapterId: string, count: number) => {
    setPdfCounts((prev) => {
      if ((prev[chapterId] ?? 0) === count) return prev;
      return { ...prev, [chapterId]: count };
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setErrorBanner(null);

      if (!nextUser) {
        setAuthReady(true);
        setSyncState('local');
        setSnapshot(loadGuestSnapshot());
        return;
      }

      setDataLoading(true);
      setSyncState('saving');
      try {
        const guestSeed = loadGuestSnapshot();
        const remoteSnapshot = await loadUserSnapshot(nextUser.uid, guestSeed);
        setSnapshot(remoteSnapshot);
        clearGuestSnapshot();
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not load your saved cloud progress. Please try signing in again.');
      } finally {
        setDataLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || user) return;
    saveGuestSnapshot(snapshot);
  }, [snapshot, authReady, user]);

  const handleSelectNavTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    if (tab === 'physics' || tab === 'chemistry' || tab === 'maths') {
      setTableSubject(tab);
    } else if (tab === 'overview') {
      setTableSubject('all');
    }
  }, []);

  const handleSelectSubject = useCallback((subject: SubjectKey) => {
    setTableSubject(subject);
    setActiveTab(subject);
  }, []);

  const handleSignIn = useCallback(async () => {
    setErrorBanner(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorBanner('Sign-in could not be completed. Please allow popups and try again.');
      }
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setErrorBanner(null);
    try {
      await signOut(auth);
    } catch (err) {
      console.error(err);
      setErrorBanner('Could not sign out right now.');
    }
  }, []);

  const handleUpdateTarget = useCallback(
    async (nextTarget: ExamTarget) => {
      setSnapshot((prev) => ({ ...prev, target: nextTarget }));
      if (!user) return;
      setSyncState('saving');
      setErrorBanner(null);
      try {
        await saveExamTarget(user.uid, nextTarget);
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not save your exam date. Check your connection and try again.');
      }
    },
    [user],
  );

  const handleToggleTheory = useCallback(
    async (chapterId: string) => {
      const prev = snapshotRef.current.chapters[chapterId] ?? DEFAULT_CHAPTER_STATE;
      const next: ChapterState = { ...prev, theory: !prev.theory };

      setSnapshot((curr) => ({
        ...curr,
        chapters: { ...curr.chapters, [chapterId]: next },
      }));

      if (!user) return;
      setSyncState('saving');
      setErrorBanner(null);
      try {
        await saveChapterState(user.uid, chapterId, next);
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not save chapter progress to cloud.');
      }
    },
    [user],
  );

  const handleChangeCounter = useCallback(
    async (chapterId: string, key: CounterMilestoneKey, delta: number) => {
      const prev = snapshotRef.current.chapters[chapterId] ?? DEFAULT_CHAPTER_STATE;
      const nextVal = Math.max(0, Math.min(FIELD_LIMITS.maxRepeatCount, prev[key] + delta));
      if (nextVal === prev[key]) return;
      const next: ChapterState = { ...prev, [key]: nextVal };

      setSnapshot((curr) => ({
        ...curr,
        chapters: { ...curr.chapters, [chapterId]: next },
      }));

      if (!user) return;
      setSyncState('saving');
      setErrorBanner(null);
      try {
        await saveChapterState(user.uid, chapterId, next);
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not save chapter count to cloud.');
      }
    },
    [user],
  );

  const handleToggleChapterAll = useCallback(
    async (chapterId: string, checked: boolean) => {
      const prev = snapshotRef.current.chapters[chapterId] ?? DEFAULT_CHAPTER_STATE;
      const next: ChapterState = checked
        ? {
            ...prev,
            theory: true,
            pyq26_24: prev.pyq26_24 > 0 ? prev.pyq26_24 : 1,
            pyq23_22: prev.pyq23_22 > 0 ? prev.pyq23_22 : 1,
            revision: prev.revision > 0 ? prev.revision : 1,
          }
        : {
            ...prev,
            theory: false,
            pyq26_24: 0,
            pyq23_22: 0,
            revision: 0,
          };

      setSnapshot((curr) => ({
        ...curr,
        chapters: { ...curr.chapters, [chapterId]: next },
      }));

      if (!user) return;
      setSyncState('saving');
      setErrorBanner(null);
      try {
        await saveChapterState(user.uid, chapterId, next);
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not save chapter update to cloud.');
      }
    },
    [user],
  );

  const handleUpdateChapterDetails = useCallback(
    async (
      chapterId: string,
      patch: { confidence?: ConfidenceLevel; note?: string },
    ) => {
      const prev = snapshotRef.current.chapters[chapterId] ?? DEFAULT_CHAPTER_STATE;
      const next: ChapterState = {
        ...prev,
        ...(patch.confidence !== undefined ? { confidence: patch.confidence } : {}),
        ...(patch.note !== undefined ? { note: patch.note } : {}),
      };

      setSnapshot((curr) => ({
        ...curr,
        chapters: { ...curr.chapters, [chapterId]: next },
      }));

      if (!user) return;
      setSyncState('saving');
      setErrorBanner(null);
      try {
        await saveChapterState(user.uid, chapterId, next);
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not save your chapter note.');
      }
    },
    [user],
  );

  const handleBulkUpdateChapters = useCallback(
    async (chapterIds: string[], checked: boolean) => {
      if (chapterIds.length === 0) return;
      const batchUpdates: Record<string, ChapterState> = {};
      for (const id of chapterIds) {
        const prev = snapshotRef.current.chapters[id] ?? DEFAULT_CHAPTER_STATE;
        batchUpdates[id] = checked
          ? {
              ...prev,
              theory: true,
              pyq26_24: prev.pyq26_24 > 0 ? prev.pyq26_24 : 1,
              pyq23_22: prev.pyq23_22 > 0 ? prev.pyq23_22 : 1,
              revision: prev.revision > 0 ? prev.revision : 1,
            }
          : {
              ...prev,
              theory: false,
              pyq26_24: 0,
              pyq23_22: 0,
              revision: 0,
            };
      }

      setSnapshot((curr) => ({
        ...curr,
        chapters: { ...curr.chapters, ...batchUpdates },
      }));

      if (!user) return;
      setSyncState('saving');
      setErrorBanner(null);
      try {
        await saveChaptersBatch(user.uid, batchUpdates);
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not save bulk chapter update.');
      }
    },
    [user],
  );

  const handleUpdateTest = useCallback(
    async (nextTest: MockTestState) => {
      setSnapshot((curr) => ({
        ...curr,
        tests: { ...curr.tests, [nextTest.number]: nextTest },
      }));

      if (!user) return;
      setSyncState('saving');
      setErrorBanner(null);
      try {
        await saveMockTestState(user.uid, nextTest);
        setSyncState('saved');
      } catch (err) {
        console.error(err);
        setSyncState('error');
        setErrorBanner('Could not save mock test record.');
      }
    },
    [user],
  );

  const stats = useMemo(() => {
    const totalChapters = SYLLABUS_CHAPTERS.length;
    const totalMilestones = totalChapters * MILESTONE_COLUMNS.length;
    let completedChapters = 0;
    let completedMilestones = 0;

    for (const ch of SYLLABUS_CHAPTERS) {
      const st = snapshot.chapters[ch.id] ?? DEFAULT_CHAPTER_STATE;
      if (isChapterComplete(st)) completedChapters += 1;
      completedMilestones += countChapterMilestones(st);
    }

    let completedTests = 0;
    for (let i = 1; i <= TOTAL_MOCK_TESTS; i += 1) {
      if (snapshot.tests[i]?.completed) completedTests += 1;
    }

    return {
      totalChapters,
      totalMilestones,
      completedChapters,
      completedMilestones,
      completedTests,
    };
  }, [snapshot.chapters, snapshot.tests]);

  const syncLabel = !user
    ? 'LOCAL STORAGE'
    : syncState === 'saving'
      ? 'SAVING...'
      : syncState === 'error'
        ? 'SYNC ERROR'
        : 'SYNCED TO CLOUD';

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden p-0 lg:p-2.5 flex flex-col">
      <div className="app-shell flex-1 min-h-0 flex flex-col bg-[#0E1013] lg:border border-[#3B4252] lg:overflow-hidden v4-shell-shadow">
        <Header
          activeTab={activeTab}
          onSelectTab={handleSelectNavTab}
          target={snapshot.target}
          user={user}
          authLoading={!authReady}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        {errorBanner && (
          <div
            role="alert"
            className="mx-2.5 mt-2.5 px-3 py-2 bg-[#FF5A36]/12 border border-[#FF5A36]/45 text-white text-xs font-mono flex items-center justify-between gap-4 shrink-0"
          >
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-[#FF5A36] font-bold uppercase hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-2.5 p-2.5 lg:overflow-hidden">
          {/* Left Rail */}
          <aside className="flex flex-col gap-2.5 lg:overflow-y-auto lg:min-h-0 lg:pr-0.5">
            <CountdownHero
              target={snapshot.target}
              onUpdateTarget={handleUpdateTarget}
              completedChapters={stats.completedChapters}
              totalChapters={stats.totalChapters}
              completedMilestones={stats.completedMilestones}
              totalMilestones={stats.totalMilestones}
              completedTests={stats.completedTests}
              totalTests={TOTAL_MOCK_TESTS}
              syncLabel={syncLabel}
            />

            <SubjectSummaryRow
              chaptersState={snapshot.chapters}
              selectedSubject={activeTab === 'overview' || activeTab === 'tests' ? 'all' : tableSubject}
              onSelectSubject={handleSelectSubject}
            />
          </aside>

          {/* Right Ledger Column */}
          <section className="flex flex-col bg-[#131518] border border-[#242933] overflow-hidden min-h-[520px] lg:min-h-0">
            {dataLoading ? (
              <div className="p-5 space-y-3 flex-1">
                <div className="h-5 w-48 bg-[#181B20] animate-pulse" />
                <div className="space-y-2">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="h-8 w-full bg-[#181B20] animate-pulse" />
                  ))}
                </div>
              </div>
            ) : activeTab === 'tests' ? (
              <MockTestsPanel
                variant="full"
                testsState={snapshot.tests}
                onUpdateTest={handleUpdateTest}
              />
            ) : (
              <>
                <ChapterTable
                  subject={tableSubject}
                  onSubjectChange={(next) => {
                    setTableSubject(next);
                    setActiveTab(next === 'all' ? 'overview' : next);
                  }}
                  chaptersState={snapshot.chapters}
                  onToggleTheory={handleToggleTheory}
                  onChangeCounter={handleChangeCounter}
                  onToggleChapterAll={handleToggleChapterAll}
                  onUpdateChapterDetails={handleUpdateChapterDetails}
                  onBulkUpdateChapters={handleBulkUpdateChapters}
                  pdfCounts={pdfCounts}
                  onPdfCountChange={handlePdfCountChange}
                  onPreviewPdf={setPreviewPdf}
                />

                <MockTestsPanel
                  variant="strip"
                  testsState={snapshot.tests}
                  onUpdateTest={handleUpdateTest}
                  onOpenFull={() => setActiveTab('tests')}
                />
              </>
            )}
          </section>
        </main>

        <footer className="shrink-0 h-[28px] bg-[#080A0C] border-t border-[#242933] px-4 flex items-center justify-between gap-4 font-mono text-[10px] tracking-[0.05em] text-[#717C8C]">
          <span className="truncate">JEE Main 2027 Tracker · 35 chapters · 21 tests</span>
          {user ? (
            <span className="truncate">
              {syncLabel} · {user.email}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="text-[#FF5A36] font-bold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in to sync
            </button>
          )}
        </footer>
      </div>

      <PdfViewerModal pdf={previewPdf} onClose={() => setPreviewPdf(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TrackerApp />
    </ErrorBoundary>
  );
}
