import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, onChange } from '../lib/api';
import type { Catalog, Settings } from '../lib/types';

interface StoreValue extends Catalog { refresh: () => Promise<void> }
const Ctx = createContext<StoreValue | null>(null);
export const useStore = () => useContext(Ctx)!;

/** Texto oscuro o claro según el fondo, para que cualquier color elegido se lea. */
function inkOn(hex: string, dark: string) {
  const lin = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2] > 0.3 ? dark : '#ffffff';
}
export function applyTheme({ colors }: Pick<Settings, 'colors'>) {
  const s = document.documentElement.style;
  s.setProperty('--pink', colors.primary); s.setProperty('--nude', colors.nude);
  s.setProperty('--ink', colors.ink); s.setProperty('--accent', colors.accent);
  s.setProperty('--on-pink', inkOn(colors.primary, '#181415')); s.setProperty('--on-nude', inkOn(colors.nude, '#181415'));
  s.setProperty('--on-ink', inkOn(colors.ink, '#181415')); s.setProperty('--on-accent', inkOn(colors.accent, '#181415'));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Catalog | null>(null);
  const [error, setError] = useState('');
  const last = useRef(0);
  const refresh = useCallback(async () => {
    last.current = Date.now();
    try {
      const next = await api<Catalog>('GET', '/store');
      applyTheme(next.settings);
      setData(next); setError('');
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => {
    refresh();
    const off = onChange(refresh);
    // Al volver a la pestaña se traen precios y stock al día.
    const wake = () => { if (document.visibilityState === 'visible' && Date.now() - last.current > 15000) refresh(); };
    document.addEventListener('visibilitychange', wake);
    const timer = setInterval(wake, 60000);
    return () => { off(); document.removeEventListener('visibilitychange', wake); clearInterval(timer); };
  }, [refresh]);

  if (!data) {
    return (
      <div className="splash" role="status">
        <span className="wordmark">MILA</span>
        {error ? <><p>{error}</p><button className="btn" onClick={refresh}>Reintentar</button></> : <p className="sr">Cargando la tienda</p>}
      </div>
    );
  }
  return <Ctx.Provider value={{ ...data, refresh }}>{children}</Ctx.Provider>;
}
