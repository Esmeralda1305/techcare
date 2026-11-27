import { useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { SyncBadge, WikiCard, formatDate } from '../components/ui.tsx';
import { DEVICE_LABELS } from '../data/devices.ts';
import { problemById } from '../data/problems.ts';
import { questionsFor, stepsFor } from '../lib/engine.ts';
import { deleteDiagnosis, saveDiagnosis } from '../lib/app.ts';
import { useDiagnoses } from '../hooks/index.ts';

function Steps({ steps }: { steps: string[] }) {
  const [done, setDone] = useState<number[]>([]);
  return (
    <>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={i}><label className={done.includes(i) ? 'done' : ''}>
            <input type="checkbox" checked={done.includes(i)} onChange={() => setDone(done.includes(i) ? done.filter((x) => x !== i) : [...done, i])} />
            <span>{i + 1}. {s}</span>
          </label></li>
        ))}
      </ol>
      <p className="muted">{done.length} de {steps.length} pasos completados</p>
    </>
  );
}

export function Result({ id, online }: { id: string; online: boolean }) {
  const { items, error } = useDiagnoses();
  if (!items) return <p role="status">Cargando…</p>;
  const item = items.find((d) => d.id === id);
  const problem = item && problemById(item.problemId);
  if (!item || !problem) {
    return <div className="card empty"><h1>Diagnóstico no encontrado</h1><p>{error || 'Puede que haya sido eliminado.'}</p><a className="btn" href="#/historial">Ir al historial</a></div>;
  }

  async function remove() {
    if (!confirm('¿Eliminar este diagnóstico?')) return;
    location.hash = '#/historial';
    await deleteDiagnosis(item!);
  }

  return (
    <>
      <div className="page-head">
        <span className="bubble big"><Icon name={problem.id} size={30} /></span>
        <div>
          <h1>Diagnóstico: {problem.title}</h1>
          <p className="muted">{DEVICE_LABELS[item.deviceType]} {item.brand} {item.model} · {formatDate(item.createdAt)}</p>
          <SyncBadge item={item} />
        </div>
      </div>

      {item.alerts.map((a) => <p key={a} className="alert" role="alert"><Icon name="alert" /> {a}</p>)}

      <h2>Posibles causas y soluciones</h2>
      {item.causes.map((score, i) => {
        const cause = problem.causes.find((c) => c.id === score.id);
        if (!cause) return null;
        return (
          <details key={cause.id} className="card cause" open={i === 0}>
            <summary>
              <span className={`badge ${i === 0 ? 'top' : ''}`}>{i === 0 ? 'Más probable' : 'También posible'}</span>
              <strong>{cause.title}</strong>
              <span className="meter" role="img" aria-label={`Coincidencia relativa ${score.match} por ciento`}><span style={{ width: `${score.match}%` }} /></span>
            </summary>
            <p>{cause.description}</p>
            <Steps steps={stepsFor(cause, item.deviceType)} />
          </details>
        );
      })}

      <section className="card">
        <h2>¿Se resolvió el problema?</h2>
        <div className="actions">
          <button className={`btn ${item.resolved === true ? '' : 'ghost'}`} aria-pressed={item.resolved === true} onClick={() => saveDiagnosis({ ...item, resolved: true })}>Sí, se resolvió</button>
          <button className={`btn ${item.resolved === false ? '' : 'ghost'}`} aria-pressed={item.resolved === false} onClick={() => saveDiagnosis({ ...item, resolved: false })}>No, sigue igual</button>
        </div>
        {item.resolved === true && <p role="status">¡Excelente! Quedó registrado en tu historial.</p>}
        {item.resolved === false && <p role="status">Prueba las otras causas. Si la falla continúa, acude a un servicio técnico autorizado y muestra este diagnóstico.</p>}
      </section>

      <details className="card">
        <summary><strong>Tus respuestas</strong></summary>
        <dl>
          {questionsFor(problem, item.deviceType).map((q) => (
            <div key={q.id}><dt>{q.text}</dt><dd>{q.options.find((o) => o.id === item.answers[q.id])?.label ?? '—'}</dd></div>
          ))}
        </dl>
      </details>

      <WikiCard title={problem.wikiTitle} online={online} />
      <p className="muted">Este diagnóstico es orientativo y no sustituye la revisión de un técnico.</p>
      <div className="actions">
        <a className="btn" href="#/diagnostico">Nuevo diagnóstico</a>
        <a className="btn ghost" href="#/historial">Ver historial</a>
        <button className="btn danger" onClick={remove}>Eliminar</button>
      </div>
    </>
  );
}
