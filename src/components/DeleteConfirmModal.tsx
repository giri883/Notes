import { AlertTriangle, Loader2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import type { Note } from '../types/index.ts';

interface DeleteConfirmModalProps {
  note: Note;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  note,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isDeleting, onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      aria-describedby="delete-modal-description"
    >
      <div
        className="fixed inset-0 bg-[#171622]/40 backdrop-blur-[2px]"
        onClick={() => {
          if (!isDeleting) onCancel();
        }}
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 6, scale: 0.98 }}
        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[#E6E6EE] bg-white shadow-2xl shadow-[#171622]/15"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="rounded-lg p-1.5 text-[#848299] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622] disabled:opacity-50"
              aria-label="Close confirmation dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2
            id="delete-modal-title"
            className="font-display mt-4 text-lg font-bold text-[#171622]"
          >
            Delete this note?
          </h2>
          <p
            id="delete-modal-description"
            className="mt-2 text-sm leading-relaxed text-[#5A586E]"
          >
            You are about to permanently delete{' '}
            <span className="font-semibold text-[#171622]">“{note.title}”</span>. This action cannot
            be undone.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E6E6EE] bg-[#FAFAFD] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg border border-[#E6E6EE] bg-white px-4 py-2 text-sm font-medium text-[#5A586E] transition-colors hover:bg-[#F2F1F7] hover:text-[#171622] disabled:opacity-50 whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isDeleting ? 'Deleting...' : 'Delete Note'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
