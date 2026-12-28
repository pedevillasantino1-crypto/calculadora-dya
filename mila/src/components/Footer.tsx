import { Link } from 'react-router-dom';
import { CATEGORIES } from '../lib/shared';
import { useStore } from '../state/Store';
import { Logo } from './ui';
import { WhatsAppIcon } from './WhatsApp';
import { waLink } from './whatsapp';

export function Socials() {
  const { settings: { social } } = useStore();
  const list = ([['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']] as const).filter(([k]) => social[k]);
  return <ul className="socials">{list.map(([k, label]) => <li key={k}><a href={social[k]} target="_blank" rel="noopener noreferrer">{label}</a></li>)}</ul>;
}

export function Footer() {
  const { settings } = useStore();
  const { contact } = settings;
  return (
    <footer className="footer">
      <div className="wrap">
        <div><Logo settings={settings} /><p>{contact.address}<br />{contact.hours}<br />{contact.email}</p><Socials /></div>
        <nav aria-label="Categorías"><h2>Carteras</h2>{CATEGORIES.map((c) => <Link key={c.id} to={`/carteras?categoria=${c.id}`}>{c.name}</Link>)}</nav>
        <nav aria-label="Ayuda"><h2>Ayuda</h2>
          <Link to="/envios">Envíos</Link><Link to="/cambios-y-devoluciones">Cambios y devoluciones</Link>
          <Link to="/preguntas-frecuentes">Preguntas frecuentes</Link><Link to="/seguimiento">Seguir mi pedido</Link>
          <Link to="/contacto?motivo=arrepentimiento">Botón de arrepentimiento</Link>
        </nav>
        <nav aria-label="La marca"><h2>{settings.brand.name}</h2>
          <Link to="/sobre-nosotros">Sobre nosotros</Link><Link to="/contacto">Contacto</Link>
          <Link to="/mayoristas">Ventas mayoristas</Link><Link to="/admin">Acceso administración</Link>
        </nav>
      </div>
      <p className="legal wrap">Marca ficticia. Productos, precios, reseñas y datos de contacto son de demostración: no se realizan ventas ni cobros reales.</p>
    </footer>
  );
}

export function WhatsAppFloat() {
  const { settings } = useStore();
  if (!settings.contact.whatsapp) return null;
  return <a className="wa-float" href={waLink(settings, '¡Hola! Tengo una consulta sobre las carteras.')} target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp"><WhatsAppIcon size={28} /></a>;
}
