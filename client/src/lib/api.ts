/** Thin fetch wrapper. Every failure becomes an ApiError with a plain-language message (never "Error 500"). */

export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string>;
  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const TOKEN_KEY = 'cofound.token';
export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string | null) => {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* private mode: session lasts until the tab closes */
    }
  },
};

/** The session layer listens for this to show the "Session expired" dialog. */
export const sessionEvents = new EventTarget();

async function request<T>(method: string, path: string, body?: unknown, opts: { raw?: boolean } = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    if (!navigator.onLine) throw new ApiError(0, 'OFFLINE', 'No internet. Check your connection and try again. Your saved work is safe.');
    throw new ApiError(0, 'UNREACHABLE', 'We can’t reach CoFound right now. Check your connection, then try again in a moment.');
  }
  if (opts.raw && res.ok) return res as unknown as T;
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const e = (data as { error?: { code?: string; message?: string; fields?: Record<string, string> } })?.error;
    const err = new ApiError(
      res.status,
      e?.code ?? 'SERVER',
      e?.message ?? 'Something went wrong on our side. Your saved work is safe. Try again in a moment.',
      e?.fields ?? {},
    );
    if (res.status === 401 && (err.code === 'SESSION_EXPIRED' || err.code === 'NO_SESSION')) {
      sessionEvents.dispatchEvent(new CustomEvent('expired', { detail: err }));
    }
    throw err;
  }
  return data as T;
}

export const api = {
  get: <T>(p: string) => request<T>('GET', p),
  post: <T>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
  put: <T>(p: string, b: unknown) => request<T>('PUT', p, b),
  patch: <T>(p: string, b: unknown) => request<T>('PATCH', p, b),
  del: <T>(p: string) => request<T>('DELETE', p),
  raw: (p: string) => request<Response>('GET', p, undefined, { raw: true }),
};
