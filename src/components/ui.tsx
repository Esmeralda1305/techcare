import { useEffect, useState } from 'react';
import type { ApiResult, Article } from '../lib/api.ts';
import { getArticle } from '../lib/api.ts';
import type { Diagnosis } from '../lib/types.ts';
import { remote } from '../lib/app.ts';

/** Espacio para imágenes propias: ver public/images/LEEME.txt */
export function Slot({ name, alt, className = '' }: { name: string; alt: string; className?: string }) {
  return <img className={`slot ${className}`} src={__IMAGES__[name]} alt={alt} width="800" height="500" />;
}

export const formatDate = (iso: string) => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

export function SyncBadge({ item }: { item: Diagnosis }) {
  if (!remote) return <span className="badge">Guardado en este equipo</span>;
  if (item.syncStatus === 'synced') return <span className="badge ok">Sincronizado</span>;
  if (item.syncStatus === 'error') return <span className="badge bad" title={item.syncError}>Error al sincronizar</span>;
  return <span className="badge warn">Pendiente de sincronizar</span>;
}

export function WikiCard({ title, online }: { title: string; online: boolean }) {
  const [result, setResult] = useState<ApiResult<Article> | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setResult(null); setError('');
    getArticle(title).then((r) => active && setResult(r), (e: Error) => active && setError(e.message));
    return () => { active = false; };
  }, [title, online, attempt]);

  return (
    <section className="card api-card">
      <h2>Aprende más <small>Fuente: API de Wikipedia</small></h2>
      {!result && !error && <p role="status">Consultando…</p>}
      {error && <><p className="muted">{error}</p><button className="btn ghost" onClick={() => setAttempt(attempt + 1)}>Reintentar</button></>}
      {result && <>
        <h3>{result.data.title}</h3>
        <p>{result.data.extract}</p>
        {result.savedAt && <p className="muted">Copia guardada el {formatDate(result.savedAt)}.</p>}
        <a href={result.data.url} target="_blank" rel="noopener noreferrer">Leer artículo completo (CC BY-SA)</a>
      </>}
    </section>
  );
}
