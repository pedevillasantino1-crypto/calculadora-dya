import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { Account, Order } from '../lib/types';

interface Value { account: Account | null; orders: Order[]; reload: () => Promise<void> }
const Ctx = createContext<Value | null>(null);
export const useAccount = () => useContext(Ctx)!;

export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ account: Account | null; orders: Order[] }>({ account: null, orders: [] });
  const reload = useCallback(async () => {
    try { setState(await api('GET', '/account')); } catch { /* sin cuenta la tienda funciona igual */ }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return <Ctx.Provider value={{ ...state, reload }}>{children}</Ctx.Provider>;
}
