import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { isDemo } from '../lib/shared';
import type { Settings } from '../lib/types';
import { Field, Logo } from '../components/ui';
import { applyTheme } from '../state/Store';
import { Head, State, useAction, useResource } from './common';
import { ImagePicker } from './Products';

const TEXTS: [keyof Settings['texts'], string, number, string?][] = [
  ['announcement', 'Banner superior', 0, 'Escribí {descuento} donde va el porcentaje de primera compra.'],
  ['heroTitle', 'Título de la portada', 0], ['heroSubtitle', 'Texto de la portada', 2], ['heroButton', 'Botón de la portada', 0],
  ['promoTitle', 'Título de promociones', 0], ['promoText', 'Texto de promociones', 2],
  ['aboutTitle', 'Título de Sobre nosotros', 0], ['aboutText', 'Historia de la marca', 9], ['wholesaleText', 'Ventas mayoristas', 4],
];
const COLORS_UI: [keyof Settings['colors'], string][] = [['primary', 'Rosa principal'], ['nude', 'Rosa nude'], ['ink', 'Negro'], ['accent', 'Color de acento']];

export default function SettingsPage() {
  const { data, error, reload, setData } = useResource<Settings>('/admin/settings');
  const [s, setS] = useState<Settings | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = useAction();
  useEffect(() => { if (data) { setS(data); applyTheme(data); } }, [data]);
  // Vista previa en vivo de los colores; si no se guarda, vuelve a los anteriores.
  useEffect(() => { if (s && Object.values(s.colors).every((c) => /^#[0-9a-f]{6}$/i.test(c))) applyTheme(s); }, [s]);
  useEffect(() => () => { if (data) applyTheme(data); }, [data]);
  if (!s || !data) return <><Head title="Configuración" /><State error={error} reload={reload} /></>;

  const set = (group: 'brand' | 'colors' | 'contact' | 'social' | 'texts', key: string, value: string) => setS({ ...s, [group]: { ...s[group], [key]: value } });
  const input = (group: 'brand' | 'contact' | 'social', key: string, label: string, hint?: string) =>
    <Field label={label} id={`s-${group}-${key}`} hint={hint} error={errors[`${group}.${key}`]} value={(s[group] as Record<string, string>)[key]} onChange={(e) => set(group, key, e.target.value)} />;
  const zone = (id: string, change: object) => setS({ ...s, shipping: { ...s.shipping, zones: s.shipping.zones.map((z) => (z.id === id ? { ...z, ...change } : z)) } });
  const dirty = JSON.stringify(s) !== JSON.stringify(data);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErrors({});
    const { brand, colors, contact, social, texts, shipping } = s;
    let saved: Settings | null = null;
    const err = await run(async () => { saved = await api<Settings>('PUT', '/admin/settings', { brand, colors, contact, social, texts, shipping }); }, 'Configuración guardada. Ya se ve en la tienda.');
    if (err) setErrors(err.fields); else setData(saved);
  };
  return (
    <>
      <Head title="Configuración" />
      <form className="a-settings" onSubmit={submit} noValidate>
        <section className="a-card"><h2>Marca</h2>
          <div className="two">{input('brand', 'name', 'Nombre')}{input('brand', 'tagline', 'Bajada')}</div>
          <div className="a-logo-edit"><div className="preview"><Logo settings={s} /></div><ImagePicker value={s.brand.logoUrl} label="logo" onChange={(url) => set('brand', 'logoUrl', url)} />{s.brand.logoUrl && <button type="button" className="link" onClick={() => set('brand', 'logoUrl', '')}>Volver al logo de texto</button>}</div></section>
        <section className="a-card"><h2>Colores principales</h2><p className="muted">Los cambios se previsualizan en el panel antes de guardar.</p>
          <div className="a-colors">{COLORS_UI.map(([k, label]) => <div key={k}><label htmlFor={`s-color-${k}`}>{label}</label><span><input type="color" id={`s-color-${k}`} value={s.colors[k]} onChange={(e) => set('colors', k, e.target.value)} />{s.colors[k]}</span></div>)}</div></section>
        <section className="a-card"><h2>Contacto y WhatsApp</h2>
          <div className="two">{input('contact', 'whatsapp', 'Número de WhatsApp', 'Con código de país y sin signos: 5491123456789.')}{input('contact', 'phone', 'Teléfono')}{input('contact', 'email', 'Correo')}{input('contact', 'hours', 'Horario')}</div>{input('contact', 'address', 'Dirección')}</section>
        <section className="a-card"><h2>Redes sociales</h2>{input('social', 'instagram', 'Instagram')}{input('social', 'facebook', 'Facebook')}{input('social', 'tiktok', 'TikTok')}</section>
        <section className="a-card"><h2>Envíos</h2>
          <Field label="Envío gratis desde (0 para desactivarlo)" id="s-free" type="number" min={0} error={errors.freeFrom} value={String(s.shipping.freeFrom)} onChange={(e) => setS({ ...s, shipping: { ...s.shipping, freeFrom: Number(e.target.value) } })} />
          {s.shipping.zones.map((z) => <fieldset key={z.id} className="two"><legend>{z.name}</legend>
            <Field label="Costo" id={`s-cost-${z.id}`} type="number" min={0} value={String(z.cost)} onChange={(e) => zone(z.id, { cost: Number(e.target.value) })} />
            <Field label="Tiempo de entrega" id={`s-days-${z.id}`} maxLength={60} value={z.days} onChange={(e) => zone(z.id, { days: e.target.value })} /></fieldset>)}</section>
        <section className="a-card"><h2>Textos de la tienda</h2>
          {TEXTS.map(([k, label, rows, hint]) => rows
            ? <Field key={k} label={label} id={`s-text-${k}`} error={errors[`texts.${k}`]}><textarea id={`s-text-${k}`} rows={rows} value={s.texts[k]} onChange={(e) => set('texts', k, e.target.value)} /></Field>
            : <Field key={k} label={label} id={`s-text-${k}`} hint={hint} error={errors[`texts.${k}`]} value={s.texts[k]} onChange={(e) => set('texts', k, e.target.value)} />)}</section>
        <div className={`a-bar ${dirty ? 'on' : ''}`}><span>{dirty ? 'Hay cambios sin guardar' : 'Todo guardado'}</span><button type="button" className="btn ghost small" disabled={!dirty} onClick={() => { setS(data); setErrors({}); }}>Descartar</button><button className="btn small" disabled={!dirty}>Guardar cambios</button></div>
      </form>
      {!isDemo && <PasswordForm />}
    </>
  );
}

function PasswordForm() {
  const [d, setD] = useState({ current: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = useAction();
  return (
    <form className="a-card a-pass" onSubmit={async (e) => {
      e.preventDefault(); setErrors({});
      const err: ApiError | null = await run(() => api('POST', '/admin/password', d), 'Contraseña actualizada.');
      if (err) setErrors(err.fields); else setD({ current: '', password: '' });
    }}>
      <h2>Tu contraseña</h2>
      <div className="two">
        <Field label="Contraseña actual" id="w-current" type="password" autoComplete="current-password" value={d.current} error={errors.current} onChange={(e) => setD({ ...d, current: e.target.value })} />
        <Field label="Contraseña nueva" id="w-new" type="password" autoComplete="new-password" hint="Al menos 10 caracteres." value={d.password} error={errors.password} onChange={(e) => setD({ ...d, password: e.target.value })} />
      </div>
      <button className="btn small" disabled={!d.current || !d.password}>Cambiar contraseña</button>
    </form>
  );
}
