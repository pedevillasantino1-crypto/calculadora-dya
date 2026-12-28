import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { fmtDate, isDemo, money, nameOf, ORDER_STATUSES } from '../lib/shared';
import { useAccount } from '../state/Account';
import { DemoNote, Field } from '../components/ui';

export default function AccountPage() {
  const { account, orders, reload } = useAccount();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (k: keyof typeof form) => ({ id: `a-${k}`, value: form[k], error: errors[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }) });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErrors({}); setNotice(''); setBusy(true);
    try { await api('POST', `/account/${mode}`, form); setForm({ name: '', email: '', password: '' }); await reload(); }
    catch (x) { setErrors((x as ApiError).fields ?? {}); setNotice((x as Error).message); }
    setBusy(false);
  };
  if (account) {
    return (
      <div className="wrap page">
        <div className="catalog-head"><div><h1>Hola, {account.name.split(' ')[0]}</h1><p>{account.email}</p></div>
          <button className="btn ghost small" onClick={async () => { await api('POST', '/account/logout'); reload(); }}>Cerrar sesión</button></div>
        <h2>Tus pedidos</h2>
        {orders.length === 0 ? <p>Todavía no hiciste pedidos con esta cuenta. <Link to="/carteras">Ver colección</Link></p> : (
          <ul className="order-list">{orders.map((o) => <li key={o.code}><Link to={`/pedido/${o.code}?token=${o.token}`}><strong>{o.code}</strong><span>{fmtDate(o.createdAt)}</span><span>{nameOf(ORDER_STATUSES, o.status)}</span><b>{money(o.total)}</b></Link></li>)}</ul>
        )}
      </div>
    );
  }
  const login = mode === 'login';
  return (
    <div className="wrap page narrow">
      <h1>{login ? 'Iniciá sesión' : 'Creá tu cuenta'}</h1>
      <p>Es opcional: también podés comprar sin cuenta. Con una, tenés tus pedidos a mano.</p>
      <form className="stack" onSubmit={submit} noValidate>
        {!login && <Field label="Nombre y apellido" autoComplete="name" {...bind('name')} />}
        <Field label="Correo electrónico" type="email" autoComplete="email" {...bind('email')} />
        <Field label="Contraseña" type="password" autoComplete={login ? 'current-password' : 'new-password'} hint={login ? undefined : 'Al menos 10 caracteres.'} {...bind('password')} />
        {notice && <p className="err" role="alert">{notice}</p>}
        <button className="btn" disabled={busy}>{login ? 'Entrar' : 'Crear cuenta'}</button>
      </form>
      <p><button className="link" onClick={() => { setMode(login ? 'register' : 'login'); setErrors({}); setNotice(''); }}>{login ? 'No tengo cuenta, quiero crear una' : 'Ya tengo cuenta'}</button></p>
      {isDemo && <DemoNote>Versión de muestra: la cuenta queda solo en este navegador. No uses una contraseña real.</DemoNote>}
    </div>
  );
}
