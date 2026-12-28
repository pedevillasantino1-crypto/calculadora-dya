import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { announceChange, api, ApiError } from '../lib/api';
import { nameOf, ORDER_STATUSES, PAYMENT_STATUSES } from '../lib/shared';
import type { OrderStatus, PaymentStatus } from '../lib/types';
import { Dialog } from '../components/ui';
import { useToast } from '../state/Toast';

export function useResource<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => api<T>('GET', path).then((d) => { setData(d); setError(''); }, (e) => setError(e.message)), [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload, setData };
}

/** Ejecuta una acción, avisa el resultado y refresca la tienda en las otras pestañas. */
export function useAction() {
  const toast = useToast();
  return async (fn: () => Promise<unknown>, ok?: string): Promise<ApiError | null> => {
    try { await fn(); announceChange(); if (ok) toast(ok); return null; }
    catch (e) { toast((e as Error).message, 'error'); return e as ApiError; }
  };
}
export const send = api;

export const StatusChip = ({ s }: { s: OrderStatus }) => <span className={`pill s-${s}`}>{nameOf(ORDER_STATUSES, s)}</span>;
export const PayChip = ({ s }: { s: PaymentStatus }) => <span className={`pill p-${s}`}>{nameOf(PAYMENT_STATUSES, s)}</span>;

export const Head = ({ title, children }: { title: string; children?: ReactNode }) => <header className="a-head"><h1>{title}</h1>{children}</header>;

export const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className="toggle" onClick={() => onChange(!on)}><i /></button>
);

export function State({ error, reload }: { error: string; reload: () => void }) {
  return error ? <div className="a-card a-empty" role="alert"><p>{error}</p><button className="btn small" onClick={reload}>Reintentar</button></div> : <div className="a-skeleton" aria-busy="true"><span className="sr">Cargando</span></div>;
}

export interface ConfirmState { title: string; text: string; action: string; run: () => void }
export function Confirm({ state, close }: { state: ConfirmState | null; close: () => void }) {
  return (
    <Dialog open={!!state} onClose={close} title={state?.title ?? ''} className="modal">
      <p>{state?.text}</p>
      <div className="a-actions"><button className="btn ghost small" onClick={close}>Volver</button><button className="btn small danger" onClick={() => { state?.run(); close(); }}>{state?.action}</button></div>
    </Dialog>
  );
}
