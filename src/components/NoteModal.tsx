import { AlertCircle, Loader2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { Note } from '../types/index.ts';

interface NoteModalProps {
  note: Note | null;
  isSaving: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSave: (payload: { title: string; content: string }) => Promise<void>;
}

function formatFullTimestamp(isoDate: string): string {
  return new Date(isoDate).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function NoteModal({ note, isSaving, errorMessage, onClose, onSave }: NoteModalProps) {
  const isEditing = Boolean(note);
  const [title, setTitle] = useState(note?.title ?? '');
  const [content, setContent] = useState(note?.content ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleEscape(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isSaving, onClose]);

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  async function submitForm() {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      setValidationError('Please enter a title for your note.');
      return;
    }
    if (trimmedTitle.length > 160) {
      setValidationError('Title cannot exceed 160 characters.');
      return;
    }
    if (!trimmedContent) {
      setValidationError('Please add some content to your note.');
      return;
    }
    if (trimmedContent.length > 20000) {
      setValidationError('Content cannot exceed 20,000 characters.');
      return;
    }

    setValidationError(null);
    await onSave({ title: trimmedTitle, content: trimmedContent });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitForm();
  }

  function handleTextareaKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isSaving) {
      e.preventDefault();
      void submitForm();
    }
  }

  const displayedError = validationError || errorMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#171622]/40 backdrop-blur-[2px]"
        onClick={() => {
          if (!isSaving) onClose();
        }}
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E6E6EE] bg-white shadow-2xl shadow-[#171622]/15"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E6EE] px-6 py-4">
          <h2
            id="note-modal-title"
            className="font-display text-lg font-bold tracking-[-0.015em] text-[#171622]"
          >
            {isEditing ? 'Edit Note' : 'Create New Note'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-1.5 text-[#848299] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622] disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex-1 space-y-5 p-6">
            {displayedError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                <span>{displayedError}</span>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="note-title" className="text-sm font-medium text-[#171622]">
                  Title
                </label>
                <span className="font-mono text-xs text-[#848299] tabular-nums">
                  {title.length}/160
                </span>
              </div>
              <input
                ref={titleInputRef}
                id="note-title"
                type="text"
                maxLength={160}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g., Q4 Product Roadmap Ideas"
                className="w-full rounded-lg border border-[#E6E6EE] bg-white px-3.5 py-2.5 text-[15px] font-medium text-[#171622] placeholder:font-normal placeholder:text-[#9C9AAF] transition-colors focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="note-content" className="text-sm font-medium text-[#171622]">
                  Description
                </label>
                <span className="font-mono text-xs text-[#848299] tabular-nums">
                  {wordCount} {wordCount === 1 ? 'word' : 'words'}
                </span>
              </div>
              <textarea
                id="note-content"
                rows={9}
                maxLength={20000}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                onKeyDown={handleTextareaKeyDown}
                placeholder="Write your note here..."
                className="w-full resize-y rounded-lg border border-[#E6E6EE] bg-white px-3.5 py-3 text-[15px] leading-relaxed text-[#171622] placeholder:text-[#9C9AAF] transition-colors focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            {note && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#848299] tabular-nums">
                <span>Created {formatFullTimestamp(note.createdAt)}</span>
                <span aria-hidden="true">·</span>
                <span>Last updated {formatFullTimestamp(note.updatedAt)}</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E6E6EE] bg-[#FAFAFD] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-[#E6E6EE] bg-white px-4 py-2 text-sm font-medium text-[#5A586E] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622] disabled:opacity-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>
                {isSaving
                  ? isEditing
                    ? 'Saving...'
                    : 'Creating...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Save Note'}
              </span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
