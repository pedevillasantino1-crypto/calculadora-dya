import { useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Minus, Plus, Star, X } from 'lucide-react';
import { COLORS, colorName, money } from '../lib/shared';
import { src, srcSet } from '../lib/images';
import type { ColorId, Settings } from '../lib/types';

export const Logo = ({ settings }: { settings: Settings }) =>
  settings.brand.logoUrl
    ? <img className="logo-img" src={src(settings.brand.logoUrl)} alt={settings.brand.name} />
    : <span className="logo"><span className="wordmark">{settings.brand.name}</span><small>{settings.brand.tagline}</small></span>;

export const Photo = ({ url, alt, sizes = '(max-width: 700px) 50vw, 25vw', eager = false }: { url: string; alt: string; sizes?: string; eager?: boolean }) =>
  <img src={src(url)} srcSet={srcSet(url)} sizes={sizes} alt={alt} width={896} height={1120} loading={eager ? 'eager' : 'lazy'} decoding="async" />;

export function Price({ price, final, big }: { price: number; final: number; big?: boolean }) {
  return (
    <p className={big ? 'price big' : 'price'}>
      {final < price && <><s><span className="sr">Precio original </span>{money(price)}</s> </>}
      <strong>{final < price && <span className="sr">Precio con descuento </span>}{money(final)}</strong>
    </p>
  );
}

export function Swatches({ colors, value, onChange, name, soldOut = [], size }: {
  colors: ColorId[]; value: ColorId; onChange: (c: ColorId) => void; name: string; soldOut?: ColorId[]; size?: 'lg';
}) {
  const id = useId();
  return (
    <div className={`swatches ${size ?? ''}`} role="radiogroup" aria-label={`Color de ${name}`}>
      {colors.map((c) => (
        <label key={c} title={colorName(c) + (soldOut.includes(c) ? ' (sin stock)' : '')} className={soldOut.includes(c) ? 'out' : ''}>
          <input type="radio" name={id} value={c} checked={c === value} onChange={() => onChange(c)} />
          <span style={{ background: COLORS.find((x) => x.id === c)?.hex }} />
          <span className="sr">{colorName(c)}{soldOut.includes(c) && ', sin stock'}</span>
        </label>
      ))}
    </div>
  );
}

export const Qty = ({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) => (
  <div className="qty" role="group" aria-label={`Cantidad de ${label}`}>
    <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Restar uno"><Minus size={15} /></button>
    <output aria-live="polite">{value}</output>
    <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Sumar uno"><Plus size={15} /></button>
  </div>
);

export const Stars = ({ n }: { n: number }) => (
  <span className="stars" role="img" aria-label={`${n} de 5 estrellas`}>
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} fill={i <= n ? 'currentColor' : 'none'} aria-hidden />)}
  </span>
);

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> { label: string; error?: string; hint?: string; children?: ReactNode }
/** Campo con etiqueta, ayuda y error asociados. Con `children` envuelve un select o textarea. */
export function Field({ label, error, hint, children, id, className, ...input }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={`field ${error ? 'bad' : ''} ${className ?? ''}`}>
      <label htmlFor={fid}>{label}</label>
      {children ?? <input id={fid} aria-invalid={!!error} aria-describedby={error || hint ? `${fid}-h` : undefined} {...input} />}
      {(error || hint) && <p id={`${fid}-h`} className={error ? 'err' : 'hint'}>{error || hint}</p>}
    </div>
  );
}

/** Diálogo accesible sobre <dialog>: atrapa el foco, cierra con Escape y al tocar afuera. */
export function Dialog({ open, onClose, title, children, className = '' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) { d.showModal(); document.documentElement.classList.add('locked'); }
    if (!open && d.open) d.close();
    return () => { if (open) document.documentElement.classList.remove('locked'); };
  }, [open]);
  return (
    <dialog ref={ref} className={className} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && <div className="dialog-in">
        <header><h2>{title}</h2><button className="icon" onClick={onClose} aria-label="Cerrar"><X size={22} /></button></header>
        {children}
      </div>}
    </dialog>
  );
}

export const Crumbs = ({ children }: { children: ReactNode }) => <nav className="crumbs" aria-label="Ubicación">{children}</nav>;
export const DemoNote = ({ children }: { children: ReactNode }) => <p className="demo-note">{children}</p>;
