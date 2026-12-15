import {
  AlertCircle,
  BookOpen,
  Menu,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { ApiError, notesApi } from '../services/api.ts';
import type { Note, NoteViewFilter } from '../types/index.ts';
import { DeleteConfirmModal } from './DeleteConfirmModal.tsx';
import { NoteCard } from './NoteCard.tsx';
import { NoteModal } from './NoteModal.tsx';
import { Sidebar } from './Sidebar.tsx';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function Dashboard() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [notes, setNotes] = useState<Note[]>([]);
  const [activeView, setActiveView] = useState<NoteViewFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingNotes, setIsLoadingNotes] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Modal state
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Delete dialog state
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [isDeletingNote, setIsDeletingNote] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const fetchNotes = useCallback(async () => {
    setIsLoadingNotes(true);
    setLoadError(null);
    try {
      const response = await notesApi.list();
      setNotes(response.notes);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to load your notes. Please try again.';
      setLoadError(msg);
    } finally {
      setIsLoadingNotes(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotes();
  }, [fetchNotes]);

  // Quick "/" keyboard shortcut to focus search bar
  useEffect(() => {
    function handleShortcut(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !isNoteModalOpen &&
        !noteToDelete &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [isNoteModalOpen, noteToDelete]);

  const recentNotesCount = useMemo(() => {
    const cutoff = Date.now() - SEVEN_DAYS_MS;
    return notes.filter((n) => new Date(n.updatedAt).getTime() >= cutoff).length;
  }, [notes]);

  // Instant search + view filtering, always sorted by latest updatedAt descending
  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const cutoff = Date.now() - SEVEN_DAYS_MS;

    return notes
      .filter((note) => {
        if (activeView === 'recent' && new Date(note.updatedAt).getTime() < cutoff) {
          return false;
        }
        if (!query) return true;
        return (
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query)
        );
      })
      .sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
  }, [notes, activeView, searchQuery]);

  function openCreateModal() {
    setEditingNote(null);
    setModalError(null);
    setIsNoteModalOpen(true);
  }

  function openEditModal(note: Note) {
    setEditingNote(note);
    setModalError(null);
    setIsNoteModalOpen(true);
  }

  function closeNoteModal() {
    setIsNoteModalOpen(false);
    setEditingNote(null);
    setModalError(null);
  }

  async function handleSaveNote(payload: { title: string; content: string }) {
    setIsSavingNote(true);
    setModalError(null);
    try {
      if (editingNote) {
        const res = await notesApi.update(editingNote.id, payload);
        setNotes((prev) =>
          prev
            .map((item) => (item.id === editingNote.id ? res.note : item))
            .sort(
              (a, b) =>
                new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
            ),
        );
        showToast('Note updated.', 'success');
      } else {
        const res = await notesApi.create(payload);
        setNotes((prev) => [res.note, ...prev]);
        showToast('Note created.', 'success');
      }
      closeNoteModal();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Could not save the note. Please try again.';
      setModalError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSavingNote(false);
    }
  }

  async function handleConfirmDelete() {
    if (!noteToDelete) return;
    setIsDeletingNote(true);
    try {
      await notesApi.remove(noteToDelete.id);
      setNotes((prev) => prev.filter((item) => item.id !== noteToDelete.id));
      setNoteToDelete(null);
      showToast('Note deleted.', 'success');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to delete the note. Please try again.';
      showToast(msg, 'error');
    } finally {
      setIsDeletingNote(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    await logout();
    setIsLoggingOut(false);
  }

  if (!user) return null;

  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const hasSearch = searchQuery.trim().length > 0;

  return (
    <div className="flex min-h-screen w-full bg-[#F6F6FA]">
      <Sidebar
        user={user}
        activeView={activeView}
        totalNotesCount={notes.length}
        recentNotesCount={recentNotesCount}
        isOpenMobile={isMobileSidebarOpen}
        isLoggingOut={isLoggingOut}
        onSelectView={setActiveView}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onLogout={() => void handleLogout()}
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[#E6E6EE] bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="rounded-lg p-2 text-[#5A586E] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search Notes Input */}
          <div className="relative flex-1 max-w-xl">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#848299]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes by title or content..."
              aria-label="Search notes"
              className="w-full rounded-lg border border-[#E6E6EE] bg-[#F6F6FA] py-2 pr-9 pl-10 text-sm text-[#171622] placeholder:text-[#848299] transition-colors focus:border-[#6D28D9] focus:bg-white focus:outline-none"
            />
            {hasSearch && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-[#848299] transition-colors hover:bg-[#E6E6EE]/60 hover:text-[#171622]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="ml-auto shrink-0">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5B21B6] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Note</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
          {/* Welcome Header */}
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#171622] sm:text-[28px]">
                Welcome back, {firstName}
              </h1>
              <p className="mt-1 text-sm text-[#5A586E] tabular-nums">
                {activeView === 'all' ? 'All Notes' : 'Recent Notes (last 7 days)'}
                <span className="mx-2 text-[#B6B4C7]" aria-hidden="true">
                  ·
                </span>
                {isLoadingNotes
                  ? 'Loading notes...'
                  : `${filteredNotes.length} ${
                      filteredNotes.length === 1 ? 'note' : 'notes'
                    } shown`}
                {hasSearch && !isLoadingNotes && (
                  <>
                    <span className="mx-2 text-[#B6B4C7]" aria-hidden="true">
                      ·
                    </span>
                    <span>Matching “{searchQuery.trim()}”</span>
                  </>
                )}
              </p>
            </div>

            {activeView === 'recent' && !isLoadingNotes && (
              <button
                type="button"
                onClick={() => setActiveView('all')}
                className="self-start text-sm font-medium text-[#6D28D9] transition-colors hover:text-[#5B21B6] sm:self-auto whitespace-nowrap"
              >
                Show all notes
              </button>
            )}
          </div>

          {/* Error State */}
          {loadError && !isLoadingNotes && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DC2626]/25 bg-white px-5 py-4"
            >
              <div className="flex items-center gap-3 text-sm text-[#991B1B]">
                <AlertCircle className="h-5 w-5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => void fetchNotes()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E6EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#171622] transition-colors hover:bg-[#F6F6FA] whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Loading Skeleton Grid */}
          {isLoadingNotes ? (
            <div
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
              aria-label="Loading notes"
            >
              {[1, 2, 3, 4, 5, 6].map((slot) => (
                <div
                  key={slot}
                  className="flex h-[204px] flex-col justify-between rounded-xl border border-[#E6E6EE] bg-white p-5"
                >
                  <div className="space-y-3">
                    <div className="h-5 w-2/3 animate-pulse rounded bg-[#ECEAF3]" />
                    <div className="space-y-2 pt-1">
                      <div className="h-3.5 w-full animate-pulse rounded bg-[#F2F1F7]" />
                      <div className="h-3.5 w-5/6 animate-pulse rounded bg-[#F2F1F7]" />
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#F2F1F7]" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F0EFF5] pt-3.5">
                    <div className="h-3 w-28 animate-pulse rounded bg-[#F2F1F7]" />
                    <div className="h-6 w-24 animate-pulse rounded bg-[#F2F1F7]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredNotes.length === 0 ? (
            /* Empty State */
            <section className="flex flex-col items-center justify-center rounded-2xl border border-[#E6E6EE] bg-white px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3EEFD] text-[#6D28D9]">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </div>

              <h2 className="font-display mt-5 text-lg font-bold text-[#171622]">
                {hasSearch
                  ? 'No matching notes found'
                  : activeView === 'recent' && notes.length > 0
                    ? 'No notes updated in the last 7 days'
                    : 'Your notes workspace is empty'}
              </h2>

              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5A586E]">
                {hasSearch
                  ? `We could not find any notes containing “${searchQuery.trim()}”. Try a different search phrase or create a new note.`
                  : activeView === 'recent' && notes.length > 0
                    ? 'Switch to All Notes to browse older entries, or start a fresh note right now.'
                    : 'Capture meeting takeaways, ideas, checklists, and drafts. Everything you write here stays private to your account.'}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {hasSearch ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="rounded-lg border border-[#E6E6EE] bg-white px-4 py-2 text-sm font-medium text-[#171622] transition-colors hover:bg-[#F6F6FA] whitespace-nowrap"
                  >
                    Clear Search
                  </button>
                ) : activeView === 'recent' && notes.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveView('all')}
                    className="rounded-lg border border-[#E6E6EE] bg-white px-4 py-2 text-sm font-medium text-[#171622] transition-colors hover:bg-[#F6F6FA] whitespace-nowrap"
                  >
                    View All Notes
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5B21B6] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{notes.length === 0 ? 'Create Your First Note' : 'Create New Note'}</span>
                </button>
              </div>
            </section>
          ) : (
            /* Populated Notes Grid */
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filteredNotes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onEdit={openEditModal}
                    onDelete={setNoteToDelete}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </main>
      </div>

      {/* Create / Edit Note Modal */}
      <AnimatePresence>
        {isNoteModalOpen && (
          <NoteModal
            key={editingNote ? editingNote.id : 'new-note'}
            note={editingNote}
            isSaving={isSavingNote}
            errorMessage={modalError}
            onClose={closeNoteModal}
            onSave={handleSaveNote}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {noteToDelete && (
          <DeleteConfirmModal
            note={noteToDelete}
            isDeleting={isDeletingNote}
            onCancel={() => setNoteToDelete(null)}
            onConfirm={() => void handleConfirmDelete()}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
