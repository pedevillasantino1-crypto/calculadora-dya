import { api } from '../lib/api';
import { fmtDate } from '../lib/shared';
import type { Message } from '../lib/types';
import { Head, State, useAction, useResource } from './common';

export default function Messages() {
  const { data, error, reload } = useResource<Message[]>('/admin/messages');
  const run = useAction();
  return (
    <>
      <Head title="Mensajes" />
      {!data ? <State error={error} reload={reload} /> : !data.length ? <div className="a-card a-empty"><p>Acá llegan los mensajes del formulario de contacto. Todavía no hay ninguno.</p></div> : (
        <ul className="a-msgs">{data.map((m) => (
          <li key={m.id} className={`a-card ${m.read ? 'read' : ''}`}>
            <header><h2>{m.subject}</h2><small>{fmtDate(m.createdAt)}</small></header>
            <p>{m.name}, <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>{m.email}</a></p>
            <p className="body">{m.message}</p>
            <button className="link" onClick={() => run(() => api('PATCH', `/admin/messages/${m.id}`, { read: !m.read })).then(reload)}>{m.read ? 'Marcar como no leído' : 'Marcar como leído'}</button>
          </li>
        ))}</ul>
      )}
    </>
  );
}
