import type {
  AuthResponse,
  DeleteNoteResponse,
  NoteResponse,
  NotesListResponse,
  NoteViewFilter,
} from '../types/index.ts';

// Keep JWT strictly in JS module memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;
let sessionExpiredHandler: ((message: string) => void) | null = null;

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function registerSessionExpiredHandler(handler: ((message: string) => void) | null): void {
  sessionExpiredHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  skipAuthExpiryNotify?: boolean;
}

async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, skipAuthExpiryNotify = false } = options;

  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method,
      headers,
      credentials: 'same-origin',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please check your connection and try again.', 0);
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    const errorMessage =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}.`;
    const code = typeof data.code === 'string' ? data.code : undefined;

    if (
      response.status === 401 &&
      !skipAuthExpiryNotify &&
      (code === 'TOKEN_EXPIRED' || code === 'TOKEN_INVALID' || code === 'AUTH_REQUIRED')
    ) {
      inMemoryToken = null;
      if (sessionExpiredHandler) {
        sessionExpiredHandler(
          code === 'TOKEN_EXPIRED'
            ? 'Your session has expired. Please sign in again.'
            : errorMessage,
        );
      }
    }

    throw new ApiError(errorMessage, response.status, code);
  }

  return data as T;
}

export const authApi = {
  signup(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: payload,
      skipAuthExpiryNotify: true,
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
      skipAuthExpiryNotify: true,
    });
  },

  me(): Promise<{ user: AuthResponse['user']; token?: string }> {
    return apiRequest<{ user: AuthResponse['user']; token?: string }>('/api/auth/me', {
      method: 'GET',
      skipAuthExpiryNotify: true,
    });
  },

  logout(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
      skipAuthExpiryNotify: true,
    });
  },
};

export const notesApi = {
  list(params?: { search?: string; view?: NoteViewFilter }): Promise<NotesListResponse> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (params?.view && params.view !== 'all') {
      query.set('view', params.view);
    }
    const qs = query.toString();
    return apiRequest<NotesListResponse>(`/api/notes${qs ? `?${qs}` : ''}`);
  },

  getById(id: string): Promise<NoteResponse> {
    return apiRequest<NoteResponse>(`/api/notes/${encodeURIComponent(id)}`);
  },

  create(payload: { title: string; content: string }): Promise<NoteResponse> {
    return apiRequest<NoteResponse>('/api/notes', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: { title: string; content: string }): Promise<NoteResponse> {
    return apiRequest<NoteResponse>(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  remove(id: string): Promise<DeleteNoteResponse> {
    return apiRequest<DeleteNoteResponse>(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
