import { isDemo } from './shared';

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string> = {}, public data: any = {}) { super(message); }
}

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  // La condición queda resuelta al compilar: la versión real no incluye el simulador.
  if (import.meta.env.MODE === 'demo') {
    const { demoRequest } = await import('./demoBackend');
    return demoRequest(method, path, body) as Promise<T>;
  }
  let res: Response;
  const isFile = body instanceof Blob;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': isFile ? body.type : 'application/json' },
      body: body === undefined ? undefined : isFile ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'No hay conexión con la tienda. Revisá tu internet y probá de nuevo.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && path.startsWith('/admin') && path !== '/admin/login') window.dispatchEvent(new Event('mila:sesion-vencida'));
    throw new ApiError(res.status, data?.error ?? 'No pudimos completar la acción.', data?.fields, data ?? {});
  }
  return data as T;
}

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('mila');
/** Avisa a la tienda (en esta y otras pestañas) que el panel cambió algo. */
export function announceChange() {
  window.dispatchEvent(new Event('mila:cambio'));
  channel?.postMessage('cambio');
}
export function onChange(fn: () => void) {
  window.addEventListener('mila:cambio', fn);
  channel?.addEventListener('message', fn);
  return () => { window.removeEventListener('mila:cambio', fn); channel?.removeEventListener('message', fn); };
}

export const storage = {
  get<T>(key: string, fallback: T): T {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; }
  },
  set(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } },
};
export { isDemo };
