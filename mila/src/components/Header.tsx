import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, ShoppingBag, User } from 'lucide-react';
import { CATEGORIES, money } from '../lib/shared';
import { useCart } from '../state/Cart';
import { useStore } from '../state/Store';
import { Dialog, Logo, Photo } from './ui';
import { fold } from '../lib/filter';

const NAV = [
  ['/', 'Inicio'], ['/carteras', 'Carteras'], ['/nuevos-ingresos', 'Nuevos ingresos'],
  ['/promociones', 'Promociones'], ['/sobre-nosotros', 'Sobre nosotros'], ['/contacto', 'Contacto'],
];

export function Announcement() {
  const { settings: { firstPurchase, texts, shipping } } = useStore();
  const text = firstPurchase.active
    ? texts.announcement.replace('{descuento}', String(firstPurchase.percent))
    : shipping.freeFrom ? `ENVÍO GRATIS DESDE ${money(shipping.freeFrom)}` : '';
  if (!text) return null;
  return <p className="announcement"><strong>{text}</strong>{firstPurchase.active && <span> Se aplica solo, sin cupón</span>}</p>;
}

export function Header() {
  const { settings } = useStore();
  const { count, setOpen, bump } = useCart();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setMenu(false); setSearch(false); }, [pathname]);
  return (
    <>
      <Announcement />
      <header className="header">
        <div className="wrap">
          <button className="icon only-small" onClick={() => setMenu(true)} aria-label="Abrir menú"><Menu /></button>
          <Link to="/" className="home" aria-label={`${settings.brand.name}, inicio`}><Logo settings={settings} /></Link>
          <nav className="main-nav" aria-label="Principal">
            {NAV.map(([to, label]) => to === '/carteras' ? (
              <div className="has-sub" key={to}>
                <NavLink to={to}>{label} <ChevronDown size={14} aria-hidden /></NavLink>
                <div className="sub">
                  <Link to="/carteras">Ver todas</Link>
                  {CATEGORIES.map((c) => <Link key={c.id} to={`/carteras?categoria=${c.id}`}>{c.name}</Link>)}
                </div>
              </div>
            ) : <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          </nav>
          <div className="tools">
            <button className="icon" onClick={() => setSearch(true)} aria-label="Buscar"><Search /></button>
            <Link className="icon" to="/cuenta" aria-label="Mi cuenta"><User /></Link>
            <button className="icon cart-btn" onClick={() => setOpen(true)} aria-label={`Carrito, ${count} ${count === 1 ? 'producto' : 'productos'}`}>
              <ShoppingBag key={bump} className={bump ? 'pop' : ''} />{count > 0 && <b key={`n${bump}`}>{count}</b>}
            </button>
          </div>
        </div>
      </header>
      <Dialog open={menu} onClose={() => setMenu(false)} title="Menú" className="drawer left">
        <nav className="menu" aria-label="Menú">
          {NAV.map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
          <p>Categorías</p>
          {CATEGORIES.map((c) => <Link key={c.id} to={`/carteras?categoria=${c.id}`} className="small" onClick={() => setMenu(false)}>{c.name}</Link>)}
          <p>Ayuda</p>
          <Link className="small" to="/seguimiento">Seguir mi pedido</Link>
          <Link className="small" to="/envios">Envíos</Link>
          <Link className="small" to="/mayoristas">Ventas mayoristas</Link>
        </nav>
      </Dialog>
      <SearchPanel open={search} onClose={() => setSearch(false)} />
    </>
  );
}

function SearchPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products } = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  useEffect(() => { if (open) setQ(''); }, [open]);
  const found = useMemo(() => q.trim() ? products.filter((p) => fold(p.name).includes(fold(q))).slice(0, 6) : products.filter((p) => p.isFeatured).slice(0, 4), [q, products]);
  return (
    <Dialog open={open} onClose={onClose} title="Buscar" className="search">
      <form role="search" onSubmit={(e) => { e.preventDefault(); onClose(); nav(`/carteras${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); }}>
        <Search aria-hidden /><input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre de la cartera" aria-label="Buscar por nombre" maxLength={60} />
        <button className="btn small">Buscar</button>
      </form>
      <p className="muted" role="status">{q.trim() ? (found.length ? `${found.length === 1 ? 'Un resultado' : `${found.length} resultados`}` : `No hay carteras que se llamen “${q.trim()}”.`) : 'Las más elegidas'}</p>
      <div className="found">
        {found.map((p) => (
          <Link key={p.id} to={`/producto/${p.id}`} onClick={onClose}><Photo url={p.variants[0].image} alt="" sizes="160px" /><span>{p.name}</span><strong>{money(p.finalPrice)}</strong></Link>
        ))}
      </div>
    </Dialog>
  );
}
