import { useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { SyncBadge, formatDate } from '../components/ui.tsx';
import { DEVICE_LABELS } from '../data/devices.ts';
import { problemById } from '../data/problems.ts';
import { deleteDiagnosis, remote, syncNow } from '../lib/app.ts';
import { useDiagnoses, useSyncState } from '../hooks/index.ts';

export function History({ online }: { online: boolean }) {
  const { items, pending, error } = useDiagnoses();
  const sync = useSyncState();
  const [filter, setFilter] = useState('todos');
  if (!items) return <p role="status">Cargando…</p>;
  const shown = items.filter((d) => filter === 'todos' || d.deviceType === filter);

  return (
    <>
      <h1>Historial</h1>
      <div className="card toolbar">
        <label>Dispositivo
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="todos">Todos</option>
            {Object.entries(DEVICE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {remote ? (
          <div>
            <p role="status" data-testid="pending">{pending} cambio(s) pendiente(s)</p>
            <button className="btn" disabled={!online || sync.running} onClick={() => void syncNow()}>{sync.running ? 'Sincronizando…' : 'Sincronizar ahora'}</button>
            {!online && <p className="muted">Se sincronizará al recuperar la conexión.</p>}
          </div>
        ) : <p className="muted">Base remota sin configurar: el historial se guarda en este equipo.</p>}
      </div>
      {(error || sync.lastError) && <p className="alert" role="alert">{error || sync.lastError}</p>}

      {shown.length === 0 && (
        <div className="card empty"><p>No hay diagnósticos {filter === 'todos' ? 'guardados' : 'de este dispositivo'}.</p><a className="btn" href="#/diagnostico">Hacer un diagnóstico</a></div>
      )}
      <ul className="list">
        {shown.map((d) => {
          const p = problemById(d.problemId);
          return (
            <li key={d.id} className="card history-item">
              <a href={`#/resultado/${d.id}`} className="row">
                <span className="bubble"><Icon name={d.problemId} /></span>
                <span>
                  <strong>{p?.title} · {d.brand} {d.model}</strong><br />
                  <span className="muted">{DEVICE_LABELS[d.deviceType]} · {formatDate(d.createdAt)}{d.resolved === true ? ' · Resuelto' : d.resolved === false ? ' · Sin resolver' : ''}</span><br />
                  <SyncBadge item={d} />
                </span>
              </a>
              <button className="btn danger small" aria-label={`Eliminar diagnóstico de ${p?.title}`} onClick={() => { if (confirm('¿Eliminar este diagnóstico?')) void deleteDiagnosis(d); }}>Eliminar</button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
