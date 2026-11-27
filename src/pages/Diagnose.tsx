import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { Slot } from '../components/ui.tsx';
import { CATALOG, DEVICE_LABELS, OTHER } from '../data/devices.ts';
import { PROBLEMS, problemById } from '../data/problems.ts';
import { diagnose, questionsFor } from '../lib/engine.ts';
import { saveDiagnosis } from '../lib/app.ts';
import type { DeviceType, ProblemId } from '../lib/types.ts';

interface Draft { step: number; device?: DeviceType; brand: string; model: string; problem?: ProblemId; answers: Record<string, string> }
const EMPTY: Draft = { step: 0, brand: '', model: '', answers: {} };
const KEY = 'techcare.draft';
const STEPS = ['Dispositivo', 'Marca y modelo', 'Problema', 'Cuestionario'];

function loadDraft(preset?: string): Draft {
  if (preset && preset in DEVICE_LABELS) return { ...EMPTY, step: 1, device: preset as DeviceType };
  try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }; } catch { return EMPTY; }
}

export function Diagnose({ preset }: { preset?: string }) {
  const [draft, setDraft] = useState(() => loadDraft(preset));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  // El borrador se conserva si el usuario cambia de sección o recarga.
  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(draft)); }, [draft]);
  useEffect(() => {
    // Quita el dispositivo de la URL para que recargar no borre el avance.
    if (preset) history.replaceState(null, '', '#/diagnostico');
  }, [preset]);
  useEffect(() => { heading.current?.focus(); window.scrollTo(0, 0); }, [draft.step]);

  const { step, device } = draft;
  const brands = device ? Object.keys(CATALOG[device]) : [];
  const models = device ? CATALOG[device][draft.brand] ?? [] : [];
  const problem = draft.problem ? problemById(draft.problem) : undefined;
  const questions = problem && device ? questionsFor(problem, device) : [];
  const answered = questions.filter((q) => draft.answers[q.id]).length;

  async function finish() {
    if (!problem || !device || saving) return;
    setSaving(true); setError('');
    try {
      const result = diagnose(problem, device, draft.answers);
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      await saveDiagnosis({
        id, deviceType: device, brand: draft.brand, model: draft.model.trim() || 'Sin especificar',
        problemId: problem.id, answers: draft.answers, ...result, resolved: null,
        createdAt: now, updatedAt: now, deleted: false, syncStatus: 'pending',
      });
      sessionStorage.removeItem(KEY);
      location.hash = `#/resultado/${id}`;
    } catch (e) {
      setError(e instanceof Error ? `No se pudo guardar: ${e.message}` : 'No se pudo guardar el diagnóstico.');
      setSaving(false);
    }
  }

  return (
    <>
      <ol className="stepper" aria-label="Progreso">
        {STEPS.map((s, i) => <li key={s} className={i === step ? 'current' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}><span>{i + 1}</span>{s}</li>)}
      </ol>
      <h1 ref={heading} tabIndex={-1}>
        {['Selecciona tu dispositivo', 'Indica la marca y el modelo', '¿Cuál es el problema?', 'Cuéntanos más'][step]}
      </h1>

      {step === 0 && (
        <div className="grid three">
          {(Object.keys(DEVICE_LABELS) as DeviceType[]).map((d) => (
            <button key={d} className={`card tile ${device === d ? 'selected' : ''}`}
              onClick={() => update(d === device ? { step: 1 } : { step: 1, device: d, brand: '', model: '', answers: {} })}>
              <Slot name={d} alt="" />
              <h3><Icon name={d} /> {DEVICE_LABELS[d]}</h3>
            </button>
          ))}
        </div>
      )}

      {step === 1 && device && (
        <form className="card form" onSubmit={(e) => { e.preventDefault(); update({ step: 2 }); }}>
          <label>Marca
            <select required value={draft.brand} onChange={(e) => update({ brand: e.target.value, model: '' })}>
              <option value="">Elige una marca</option>
              {[...brands, OTHER].map((b) => <option key={b}>{b}</option>)}
            </select>
          </label>
          <label>Modelo (elige una sugerencia o escríbelo)
            <input required list="models" maxLength={60} value={draft.model} placeholder="Ejemplo: Galaxy A15" onChange={(e) => update({ model: e.target.value })} />
            <datalist id="models">{models.map((m) => <option key={m} value={m} />)}</datalist>
          </label>
          {models.length > 0 && (
            <div className="chips" aria-label="Modelos sugeridos">
              {models.map((m) => <button type="button" key={m} className={`chip ${draft.model === m ? 'on' : ''}`} onClick={() => update({ model: m })}>{m}</button>)}
            </div>
          )}
          <button type="button" className="link" onClick={() => update({ model: 'No sé el modelo' })}>No sé el modelo</button>
          <div className="actions">
            <button type="button" className="btn ghost" onClick={() => update({ step: 0 })}>Atrás</button>
            <button className="btn" disabled={!draft.brand || !draft.model.trim()}>Continuar</button>
          </div>
        </form>
      )}

      {step === 2 && (
        <>
          <div className="grid three">
            {PROBLEMS.map((p) => (
              <button key={p.id} className="card row" onClick={() => update({ step: 3, problem: p.id, answers: p.id === draft.problem ? draft.answers : {} })}>
                <span className="bubble"><Icon name={p.id} /></span>
                <span><strong>{p.title}</strong><br /><span className="muted">{p.summary}</span></span>
              </button>
            ))}
          </div>
          <div className="actions"><button className="btn ghost" onClick={() => update({ step: 1 })}>Atrás</button></div>
        </>
      )}

      {step === 3 && problem && (
        <form onSubmit={(e) => { e.preventDefault(); void finish(); }}>
          <p className="muted">{DEVICE_LABELS[device!]} {draft.brand} · {problem.title} · {answered} de {questions.length} respondidas</p>
          <progress max={questions.length} value={answered}>{answered}</progress>
          {questions.map((q) => (
            <fieldset key={q.id} className="card">
              <legend>{q.text}</legend>
              {q.options.map((o) => (
                <label key={o.id} className="option">
                  <input type="radio" name={q.id} value={o.id} checked={draft.answers[q.id] === o.id}
                    onChange={() => update({ answers: { ...draft.answers, [q.id]: o.id } })} />
                  {o.label}
                </label>
              ))}
            </fieldset>
          ))}
          {error && <p className="alert" role="alert">{error}</p>}
          <div className="actions">
            <button type="button" className="btn ghost" onClick={() => update({ step: 2 })}>Atrás</button>
            <button className="btn" disabled={saving || answered < questions.length}>{saving ? 'Guardando…' : 'Ver diagnóstico'}</button>
          </div>
        </form>
      )}

      {step > 0 && <button className="link" onClick={() => setDraft(EMPTY)}>Empezar de nuevo</button>}
    </>
  );
}
