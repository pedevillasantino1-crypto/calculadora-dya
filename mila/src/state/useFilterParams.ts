import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Filtros guardados en la dirección. El router la actualiza con un instante de demora, así que
 * la pantalla responde desde una copia local; si no, al tildar o escribir rápido se perdían cambios.
 */
export function useFilterParams(): [URLSearchParams, (next: URLSearchParams) => void] {
  const [urlParams, setUrl] = useSearchParams();
  const url = urlParams.toString();
  const [local, setLocal] = useState(url);
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (sent.current !== null && sent.current !== url) return; // todavía viaja un cambio más nuevo
    sent.current = null;
    setLocal(url);
  }, [url]);
  const params = useMemo(() => new URLSearchParams(local), [local]);
  return [params, (next) => {
    const text = next.toString();
    setLocal(text);
    sent.current = text === url ? null : text;
    setUrl(next, { replace: true });
  }];
}
