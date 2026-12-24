import type { User } from 'firebase/auth';
import { LogOut, Zap } from 'lucide-react';
import type { ExamTarget, NavTab } from '../types';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  target: ExamTarget;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { key: NavTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'physics', label: 'Physics' },
  { key: 'chemistry', label: 'Chemistry' },
  { key: 'maths', label: 'Maths' },
  { key: 'tests', label: 'Tests' },
];

function formatBadgeDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate.toUpperCase();
  return parsed
    .toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    .toUpperCase();
}

export function Header({
  activeTab,
  onSelectTab,
  target,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const sessionLabel = target.examLabel.toLowerCase().includes('session 2')
    ? 'SESSION 2'
    : 'SESSION 1';

  return (
    <header className="shrink-0 bg-[#111418] border-b border-[#242933] z-30">
      <div className="px-3 sm:px-4 py-2 flex items-center justify-between gap-3">
        {/* Brand stamp + yellow session tag */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="v4-logo-stamp font-display font-extrabold text-[14px] sm:text-[15.5px] tracking-[-0.02em] text-white px-2.5 py-1 inline-flex items-center gap-1.5 border border-white/20 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD027]"
          >
            <Zap className="w-3.5 h-3.5 fill-white stroke-white shrink-0" />
            <span>JEE 2027 TRACKER</span>
          </button>
          <span className="hidden xl:inline-block font-mono text-[10.5px] font-bold tracking-[0.08em] border border-[#FFD027]/40 bg-[#FFD027]/12 text-[#FFD027] px-2 py-0.5 whitespace-nowrap shrink-0">
            {sessionLabel} · {formatBadgeDate(target.examDate)}
          </span>
        </div>

        {/* Framed Nav Tabs */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 bg-[#090B0D] p-[3px] border border-[#242933]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={`px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                  isActive
                    ? 'bg-[#131518] text-white border border-[#3B4252] shadow-[0_2px_8px_rgba(0,0,0,0.4)]'
                    : 'text-[#ECEFF4]/50 border border-transparent hover:text-[#ECEFF4]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Auth badge */}
        <div className="flex items-center shrink-0">
          {authLoading ? (
            <div className="h-7 w-28 bg-[#15181E] border border-[#242933] animate-pulse" />
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email ?? 'Student'}. Click to sign out.`}
              className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#15181E] hover:bg-[#1C212A] border border-[#242933] hover:border-[#3B4252] font-mono text-[11px] font-semibold text-[#ECEFF4] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
            >
              <span className="max-w-[130px] truncate">
                {user.displayName ? user.displayName.split(' ')[0] : 'Account'}
              </span>
              <LogOut className="w-3 h-3 text-[#FF5A36] shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="v4-logo-stamp px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-white border border-white/20 hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD027]"
            >
              Sign in to sync
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 px-3 pb-2 overflow-x-auto border-t border-[#242933] pt-1.5 bg-[#090B0D]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#131518] text-white border border-[#3B4252]'
                  : 'text-[#ECEFF4]/50 border border-transparent hover:text-[#ECEFF4]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
