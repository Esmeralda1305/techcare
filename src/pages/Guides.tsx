import { useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { WikiCard } from '../components/ui.tsx';
import { PROBLEMS, problemById } from '../data/problems.ts';

export function Guides({ id, online }: { id?: string; online: boolean }) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'movil' | 'pc'>('movil');
  const problem = id ? problemById(id) : undefined;

  if (problem) {
    return (
      <>
        <a href="#/guias">← Todas las guías</a>
        <h1>Guía: {problem.title}</h1>
        <p>{problem.summary}</p>
        <div className="chips" role="group" aria-label="Tipo de dispositivo">
          <button className={`chip ${view === 'movil' ? 'on' : ''}`} aria-pressed={view === 'movil'} onClick={() => setView('movil')}>Celular y tablet</button>
          <button className={`chip ${view === 'pc' ? 'on' : ''}`} aria-pressed={view === 'pc'} onClick={() => setView('pc')}>Computadora</button>
        </div>
        {problem.causes.filter((c) => !c.only || c.only === view).map((c) => (
          <details key={c.id} className="card">
            <summary><strong>{c.title}</strong></summary>
            <p>{c.description}</p>
            <ol>{(view === 'pc' && c.stepsPc ? c.stepsPc : c.steps).map((s) => <li key={s}>{s}</li>)}</ol>
          </details>
        ))}
        <a className="btn" href="#/diagnostico">Diagnosticar mi equipo</a>
        <WikiCard title={problem.wikiTitle} online={online} />
      </>
    );
  }

  const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const found = PROBLEMS.filter((p) => norm([p.title, p.summary, ...p.causes.flatMap((c) => [c.title, c.description])].join(' ')).includes(norm(query.trim())));
  return (
    <>
      <h1>Guías de solución</h1>
      <p className="muted">Disponibles sin conexión.</p>
      <label className="search">Buscar en las guías
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ejemplo: cargador, señal, volumen" />
      </label>
      <div className="grid three">
        {found.map((p) => (
          <a key={p.id} className="card row" href={`#/guias/${p.id}`}>
            <span className="bubble"><Icon name={p.id} /></span>
            <span><strong>{p.title}</strong><br /><span className="muted">{p.causes.length} causas explicadas</span></span>
          </a>
        ))}
      </div>
      {found.length === 0 && <p>No hay guías que coincidan con “{query}”.</p>}
    </>
  );
}
