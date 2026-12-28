import { Link } from 'react-router-dom';
export default function NotFound({ what = 'Esta página no existe' }: { what?: string }) {
  return <div className="wrap page empty tall"><h1>{what}</h1><p>Puede que el enlace haya cambiado.</p><Link className="btn" to="/carteras">Ver colección</Link></div>;
}
