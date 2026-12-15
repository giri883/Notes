export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export type NoteViewFilter = 'all' | 'recent';

export interface AuthResponse {
  message?: string;
  token: string;
  user: User;
}

export interface NotesListResponse {
  notes: Note[];
  totalCount: number;
}

export interface NoteResponse {
  message?: string;
  note: Note;
}

export interface DeleteNoteResponse {
  message: string;
  deletedId: string;
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}
