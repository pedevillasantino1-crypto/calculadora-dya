import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { src } from '../lib/images';
import { money } from '../lib/shared';
import { useStore } from '../state/Store';
import { DemoNote, Field } from '../components/ui';
import { Socials } from '../components/Footer';
import { WhatsAppIcon } from '../components/WhatsApp';
import { waLink } from '../components/whatsapp';

export function About() {
  const { settings: { texts } } = useStore();
  return (
    <>
      <section className="split">
        <img src={src('/img/about.webp')} width={1152} height={896} alt="Mesa de taller con cueros rosas y rojos, herramientas y una cartera en armado" />
        <div><h1>{texts.aboutTitle}</h1>{texts.aboutText.split(/\n+/).map((p) => <p key={p}>{p}</p>)}</div>
      </section>
      <section className="wrap section three">
        <div><h2>Color sin miedo</h2><p>Rosa, rojo, blanco y negro. Pocos tonos, elegidos para mezclarse entre sí y con tu ropa de siempre.</p></div>
        <div><h2>Formas que se usan</h2><p>Probamos cada modelo durante semanas antes de sumarlo. Si no pasa la prueba del colectivo lleno, no sale.</p></div>
        <div><h2>Tiradas chicas</h2><p>Hacemos pocas unidades por color y reponemos según lo que pedís. Menos sobrantes, más ganas.</p></div>
      </section>
      <div className="wrap section center"><Link className="btn" to="/carteras">Ver colección</Link><DemoNote>MILA es una marca ficticia y esta historia también.</DemoNote></div>
    </>
  );
}

const SUBJECTS = ['Consulta general', 'Mi pedido', 'Cambios y devoluciones', 'Arrepentimiento de compra', 'Ventas mayoristas'];
export function Contact() {
  const { settings } = useStore();
  const { contact } = settings;
  const [params] = useSearchParams();
  const motive = params.get('motivo');
  const [form, setForm] = useState({ name: '', email: '', subject: SUBJECTS[0], message: '' });
  useEffect(() => {
    const subject = motive === 'arrepentimiento' ? SUBJECTS[3] : motive === 'mayoristas' ? SUBJECTS[4] : SUBJECTS[0];
    setForm((f) => ({ ...f, subject }));
  }, [motive]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [notice, setNotice] = useState('');
  const bind = (k: keyof typeof form) => ({ id: `m-${k}`, value: form[k], error: errors[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }) });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErrors({}); setNotice(''); setState('busy');
    try { await api('POST', '/contact', form); setState('sent'); setForm({ ...form, message: '' }); }
    catch (x) { setErrors((x as ApiError).fields ?? {}); setNotice((x as Error).message); setState('idle'); }
  };
  return (
    <div className="wrap page">
      <h1>Contacto</h1>
      <div className="checkout">
        {state === 'sent' ? (
          <div role="status"><h2>Recibimos tu mensaje</h2><p>Quedó guardado para el equipo de {settings.brand.name}, que lo ve en su panel.</p><button className="btn ghost" onClick={() => setState('idle')}>Escribir otro</button></div>
        ) : (
          <form className="stack" onSubmit={submit} noValidate>
            <div className="two"><Field label="Nombre" autoComplete="name" {...bind('name')} /><Field label="Correo electrónico" type="email" autoComplete="email" {...bind('email')} /></div>
            <Field label="Motivo" id="m-subject"><select id="m-subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Mensaje" id="m-message" error={errors.message}><textarea id="m-message" rows={6} maxLength={2000} aria-invalid={!!errors.message} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={form.subject === SUBJECTS[3] ? 'Contanos tu número de pedido' : ''} /></Field>
            {notice && <p className="err" role="alert">{notice}</p>}
            <button className="btn" disabled={state === 'busy'}>{state === 'busy' ? 'Enviando…' : 'Enviar mensaje'}</button>
          </form>
        )}
        <aside className="order-box contact-box">
          <h2>También estamos acá</h2>
          <a className="btn wide" target="_blank" rel="noopener noreferrer" href={waLink(settings, '¡Hola! Tengo una consulta.')}><WhatsAppIcon /> Escribir por WhatsApp</a>
          <dl><dt>Correo</dt><dd>{contact.email}</dd><dt>Teléfono</dt><dd>{contact.phone}</dd><dt>Dirección</dt><dd>{contact.address}</dd><dt>Horario</dt><dd>{contact.hours}</dd></dl>
          <Socials />
          <DemoNote>Datos de contacto de demostración.</DemoNote>
        </aside>
      </div>
    </div>
  );
}

export function Wholesale() {
  const { settings } = useStore();
  return (
    <>
      <section className="split rev">
        <img src={src('/img/mayorista.webp')} width={1152} height={896} alt="Showroom rosa con carteras exhibidas en estantes blancos" />
        <div><h1>Vendé MILA en tu local</h1><p>{settings.texts.wholesaleText}</p>
          <a className="btn" target="_blank" rel="noopener noreferrer" href={waLink(settings, '¡Hola! Quiero información sobre ventas mayoristas.')}><WhatsAppIcon /> Consultar por WhatsApp</a></div>
      </section>
      <section className="wrap section">
        <h2>Condiciones comerciales</h2>
        <dl className="terms">
          <div><dt>12 unidades</dt><dd>Compra mínima inicial, en modelos y colores surtidos</dd></div>
          <div><dt>30% menos</dt><dd>Sobre el precio de lista a partir de la compra mínima</dd></div>
          <div><dt>40% menos</dt><dd>Desde 40 unidades por pedido</dd></div>
          <div><dt>6 unidades</dt><dd>Reposición mínima durante la temporada</dd></div>
        </dl>
        <DemoNote>Condiciones de demostración. La venta mayorista online todavía no está habilitada: por ahora se coordina por WhatsApp.</DemoNote>
      </section>
    </>
  );
}

export function ShippingInfo() {
  const { settings: { shipping } } = useStore();
  return (
    <div className="wrap page narrow prose">
      <h1>Envíos a todo el país</h1>
      <p>Despachamos dentro de las 48 horas hábiles de confirmado el pago.{shipping.freeFrom > 0 && <> El envío es gratis desde {money(shipping.freeFrom)}, contando el importe después de los descuentos.</>}</p>
      <table><thead><tr><th>Zona</th><th>Costo</th><th>Entrega</th></tr></thead><tbody>{shipping.zones.map((z) => <tr key={z.id}><td>{z.name}</td><td>{money(z.cost)}</td><td>{z.days}</td></tr>)}</tbody></table>
      <h2>Seguimiento</h2>
      <p>Con tu número de pedido y tu correo podés ver en qué etapa está: recibido, en preparación, en camino o entregado.</p>
      <Link className="btn" to="/seguimiento">Seguir mi pedido</Link>
      <DemoNote>Costos y tiempos de demostración.</DemoNote>
    </div>
  );
}

export function Returns() {
  return (
    <div className="wrap page narrow prose">
      <h1>Cambios y devoluciones</h1>
      <h2>Cambios</h2>
      <p>Tenés 30 días desde que recibís la cartera para cambiarla por otro color o modelo. El primer cambio es sin cargo. Tiene que estar sin uso, con sus etiquetas y su bolsa.</p>
      <h2>Devoluciones</h2>
      <p>Podés arrepentirte de una compra online dentro de los 10 días corridos de recibida, sin explicar el motivo. El costo de la devolución corre por nuestra cuenta y te reintegramos el total por el mismo medio de pago.</p>
      <Link className="btn" to="/contacto?motivo=arrepentimiento">Botón de arrepentimiento</Link>
      <h2>Fallas</h2>
      <p>Si la cartera llegó con una falla o se rompe con un uso normal, escribinos con fotos. La reparamos, la cambiamos o te devolvemos el dinero.</p>
      <DemoNote>Texto de demostración. Antes de vender de verdad, hacelo revisar por un profesional según la normativa de defensa del consumidor.</DemoNote>
    </div>
  );
}

export function Faq() {
  const { settings: { firstPurchase, shipping, paymentsMode } } = useStore();
  const items: [string, string][] = [
    ...(firstPurchase.active ? [['¿Cómo uso el descuento de primera compra?', `No hay que hacer nada. Si es tu primer pedido con ese correo, el ${firstPurchase.percent}% se descuenta solo en el carrito.`] as [string, string]] : []),
    ['¿Se suman los descuentos?', 'No. Si una cartera está en promoción y además te corresponde el descuento de primera compra, aplicamos el mayor de los dos.'],
    ['¿Cuánto tarda en llegar?', shipping.zones.map((z) => `${z.name}: ${z.days}`).join('. ') + '.'],
    ['¿Con qué puedo pagar?', paymentsMode === 'mercadopago' ? 'Con Mercado Pago: tarjeta, dinero en cuenta o efectivo.' : 'La tienda está preparada para Mercado Pago. En esta versión de demostración el pago es una simulación y no se cobra nada.'],
    ['¿Necesito una cuenta para comprar?', 'No. La cuenta es opcional y sirve para tener tus pedidos juntos.'],
    ['¿De qué material son?', 'Todas son de símil cuero. En cada producto vas a encontrar las medidas y los detalles.'],
    ['¿Cómo la limpio?', 'Con un paño apenas húmedo y sin productos abrasivos. Guardala rellena con papel para que no pierda la forma.'],
  ];
  return <div className="wrap page narrow prose"><h1>Preguntas frecuentes</h1>{items.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}<p>¿Te quedó otra duda? <Link to="/contacto">Escribinos</Link>.</p></div>;
}
