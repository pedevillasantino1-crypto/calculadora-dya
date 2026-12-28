import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ExternalLink, LayoutDashboard, LogOut, Mail, Menu, Package, Settings, ShoppingCart, Tag, Users } from 'lucide-react';
import '../styles/admin.css';
import { api, ApiError } from '../lib/api';
import { isDemo } from '../lib/shared';
import { DemoNote, Dialog, Field } from '../components/ui';
import Dashboard from './Dashboard';
import Products from './Products';
import Orders from './Orders';
import Promotions from './Promotions';
import Customers from './Customers';
import Messages from './Messages';
import SettingsPage from './SettingsPage';

const NAV = [
  ['', 'Dashboard', LayoutDashboard], ['productos', 'Productos', Package], ['pedidos', 'Pedidos', ShoppingCart], ['promociones', 'Promociones', Tag],
  ['clientes', 'Clientes', Users], ['mensajes', 'Mensajes', Mail], ['configuracion', 'Configuración', Settings],
] as const;

export default function AdminApp() {
  const [user, setUser] = useState<string | null | undefined>(undefined);
  const [failed, setFailed] = useState('');
  const [expired, setExpired] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  const check = () => api('GET', '/admin/session').then((r) => { setUser(r.username); setFailed(''); }, (e) => setFailed(e.message));
  useEffect(() => { check(); }, []);
  useEffect(() => { setMenu(false); document.title = 'Panel de administración | MILA'; window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const out = () => { setUser(null); setExpired(true); };
    window.addEventListener('mila:sesion-vencida', out);
    return () => window.removeEventListener('mila:sesion-vencida', out);
  }, []);

  if (failed) return <div className="splash"><p>{failed}</p><button className="btn" onClick={check}>Reintentar</button></div>;
  if (user === undefined) return <div className="splash" aria-busy="true" />;
  if (!user) return <Login expired={expired} onDone={(u) => { setExpired(false); setUser(u); }} />;

  const links = (
    <>
      <nav aria-label="Panel">{NAV.map(([to, label, Icon]) => <NavLink key={to} to={`/admin${to && `/${to}`}`} end={!to}><Icon size={19} aria-hidden />{label}</NavLink>)}</nav>
      <div className="a-foot">
        <Link to="/"><ExternalLink size={18} aria-hidden />Ver la tienda</Link>
        <button onClick={async () => { await api('POST', '/admin/logout').catch(() => {}); setUser(null); }}><LogOut size={18} aria-hidden />Cerrar sesión</button>
        <small>{user}</small>
      </div>
    </>
  );
  return (
    <div className="admin">
      <aside className="a-side"><Link to="/admin" className="a-logo"><span className="wordmark">MILA</span> Panel</Link>{links}</aside>
      <div className="a-top"><button className="icon" onClick={() => setMenu(true)} aria-label="Abrir menú"><Menu /></button><span className="a-logo"><span className="wordmark">MILA</span> Panel</span></div>
      <Dialog open={menu} onClose={() => setMenu(false)} title="Panel" className="drawer left a-menu">{links}</Dialog>
      <main key={pathname}>
        {isDemo && <p className="a-banner">Versión de muestra: los cambios se guardan solo en este navegador.</p>}
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="productos" element={<Products />} />
          <Route path="pedidos" element={<Orders />} />
          <Route path="promociones" element={<Promotions />} />
          <Route path="clientes" element={<Customers />} />
          <Route path="mensajes" element={<Messages />} />
          <Route path="configuracion" element={<SettingsPage />} />
          <Route path="*" element={<div className="a-card a-empty"><p>Esa sección no existe.</p><Link className="btn small" to="/admin">Ir al dashboard</Link></div>} />
        </Routes>
      </main>
    </div>
  );
}

function Login({ onDone, expired }: { onDone: (u: string) => void; expired: boolean }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { onDone((await api('POST', '/admin/login', form)).username); }
    catch (x) { setError((x as ApiError).message); setBusy(false); }
  };
  return (
    <div className="a-login">
      <form onSubmit={submit}>
        <p className="wordmark" aria-hidden="true">MILA</p>
        <h1>Panel de administración</h1>
        {expired && <p className="hint">Tu sesión venció. Volvé a entrar para seguir.</p>}
        <Field label="Usuario" id="admin-user" autoComplete="username" required autoFocus value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <Field label="Contraseña" id="admin-pass" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn wide" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        {isDemo && <DemoNote>Para probar: usuario <strong>admin</strong>, contraseña <strong>demo</strong>.</DemoNote>}
        <Link to="/">Volver a la tienda</Link>
      </form>
    </div>
  );
}
