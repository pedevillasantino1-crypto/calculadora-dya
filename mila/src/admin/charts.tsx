import { useEffect, useRef, useState } from 'react';
import { money } from '../lib/shared';

const compact = (n: number) => n >= 1e6 ? `${(n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} M` : n >= 1000 ? `${Math.round(n / 1000)} mil` : String(n);
const label = (day: string, long = false) => new Date(`${day}T12:00:00Z`).toLocaleDateString('es-AR', { timeZone: 'UTC', day: 'numeric', month: long ? 'long' : 'short' });
function niceStep(max: number) {
  const raw = Math.max(max, 1) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * pow).find((s) => s >= raw)!;
}

/** Ventas por día: una sola serie, con cursor que sigue al mouse, al dedo o a las flechas. */
export function SalesChart({ days }: { days: { day: string; total: number; orders: number }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const H = 248; const L = 58; const R = 14; const T = 14; const B = 30;
  const step = niceStep(Math.max(...days.map((d) => d.total)));
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const x = (i: number) => L + (i * (w - L - R)) / (days.length - 1);
  const y = (v: number) => H - B - (v / (step * 4)) * (H - B - T);
  const line = days.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.total).toFixed(1)}`).join('');
  const every = w < 480 ? 9 : 5;
  const d = at === null ? null : days[at];
  return (
    <div className="chart" ref={box} tabIndex={0} role="group" aria-label="Ventas por día de los últimos 30 días. Usá las flechas para recorrerlos."
      onKeyDown={(e) => {
        const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (move) { e.preventDefault(); setAt((c) => Math.max(0, Math.min(days.length - 1, (c ?? days.length - 1) + move))); }
        if (e.key === 'Escape') setAt(null);
      }}
      onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(days.length - 1, Math.round(((e.clientX - r.left - L) / (w - L - R)) * (days.length - 1))))); }}>
      <svg width={w} height={H} aria-hidden="true">
        {ticks.map((t) => <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} className="grid-line" /><text x={L - 10} y={y(t) + 4} textAnchor="end">{t ? `$${compact(t)}` : '$0'}</text></g>)}
        {days.map((p, i) => (days.length - 1 - i) % every === 0 && <text key={p.day} x={x(i)} y={H - 8} textAnchor={i === days.length - 1 ? 'end' : 'middle'}>{label(p.day)}</text>)}
        <path d={`${line}L${x(days.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} className="area" />
        <path d={line} className="line" />
        {at !== null && <><line x1={x(at)} x2={x(at)} y1={T} y2={y(0)} className="cursor" /><circle cx={x(at)} cy={y(days[at].total)} r={5} className="dot" /></>}
      </svg>
      {d && <div className="tip" role="status" style={{ left: Math.max(70, Math.min(w - 80, x(at!))), top: Math.max(0, y(d.total) - 74) }}><strong>{money(d.total)}</strong>{label(d.day, true)}, {d.orders} {d.orders === 1 ? 'pedido' : 'pedidos'}</div>}
    </div>
  );
}

/** Barras horizontales con el valor en la punta. */
export function Bars({ rows }: { rows: { id: string; label: string; value: number; title?: string; image?: React.ReactNode }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <ul className="bars">{rows.map((r) => (
    <li key={r.id} title={r.title}>{r.image}<span>{r.label}</span><div><i style={{ width: `${(r.value / max) * 100}%` }} /><b>{r.value}</b></div></li>
  ))}</ul>;
}
