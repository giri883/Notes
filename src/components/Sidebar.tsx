import { Clock, FileText, LogOut, X } from 'lucide-react';
import { useEffect } from 'react';
import type { NoteViewFilter, User } from '../types/index.ts';
import { Logo } from './Logo.tsx';

interface SidebarProps {
  user: User;
  activeView: NoteViewFilter;
  totalNotesCount: number;
  recentNotesCount: number;
  isOpenMobile: boolean;
  isLoggingOut: boolean;
  onSelectView: (view: NoteViewFilter) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Sidebar({
  user,
  activeView,
  totalNotesCount,
  recentNotesCount,
  isOpenMobile,
  isLoggingOut,
  onSelectView,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  useEffect(() => {
    if (!isOpenMobile) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseMobile();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpenMobile, onCloseMobile]);

  const navItems: Array<{
    id: NoteViewFilter;
    label: string;
    count: number;
    icon: typeof FileText;
  }> = [
    { id: 'all', label: 'All Notes', count: totalNotesCount, icon: FileText },
    { id: 'recent', label: 'Recent Notes', count: recentNotesCount, icon: Clock },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Row */}
      <div className="flex h-16 items-center justify-between border-b border-[#E6E6EE] px-5">
        <Logo />
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-2 text-[#5A586E] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Notes sections">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#F3EEFD] text-[#5B21B6]'
                  : 'text-[#5A586E] hover:bg-[#F6F6FA] hover:text-[#171622]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#6D28D9]' : 'text-[#848299]'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isActive ? 'text-[#5B21B6]' : 'text-[#848299]'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Profile & Logout Footer */}
      <div className="border-t border-[#E6E6EE] p-4">
        <div className="mb-3 flex items-center gap-3 px-1">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3EEFD] font-display text-xs font-bold text-[#5B21B6]"
            aria-hidden="true"
          >
            {getInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#171622]">{user.name}</p>
            <p className="truncate text-xs text-[#848299]">{user.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E6E6EE] bg-white px-3.5 py-2 text-sm font-medium text-[#5A586E] transition-colors hover:border-[#D4D2E2] hover:bg-[#F6F6FA] hover:text-[#171622] disabled:opacity-60 whitespace-nowrap"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isLoggingOut ? 'Signing out...' : 'Log out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="hidden w-[260px] shrink-0 border-r border-[#E6E6EE] lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-[#171622]/35 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[272px] max-w-[85vw] border-r border-[#E6E6EE] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
