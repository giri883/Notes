import { Pencil, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { Note } from '../types/index.ts';

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
}

function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
  const wasEdited =
    Math.abs(new Date(note.updatedAt).getTime() - new Date(note.createdAt).getTime()) > 2000;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col justify-between rounded-xl border border-[#E6E6EE] bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#CFCBE3] hover:shadow-md hover:shadow-[#6D28D9]/5"
    >
      {/* Clickable Content Region */}
      <button
        type="button"
        onClick={() => onEdit(note)}
        className="w-full text-left focus-visible:rounded-md"
      >
        <h3 className="font-display line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.015em] text-[#171622] transition-colors group-hover:text-[#5B21B6]">
          {note.title}
        </h3>
        <p className="mt-2.5 line-clamp-4 whitespace-pre-wrap text-[14px] leading-relaxed text-[#5A586E]">
          {note.content}
        </p>
      </button>

      {/* Footer Metadata & Actions */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F0EFF5] pt-3.5">
        <div className="min-w-0 truncate text-xs text-[#848299] tabular-nums">
          <span>
            {wasEdited ? `Updated ${formatRelativeDate(note.updatedAt)}` : formatRelativeDate(note.createdAt)}
          </span>
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          <span>Created {formatShortDate(note.createdAt)}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(note)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#5A586E] transition-colors hover:bg-[#F3EEFD] hover:text-[#5B21B6] whitespace-nowrap"
            aria-label={`Edit note "${note.title}"`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(note)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#5A586E] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626] whitespace-nowrap"
            aria-label={`Delete note "${note.title}"`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
