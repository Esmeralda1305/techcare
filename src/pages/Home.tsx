import { Icon } from '../components/Icon.tsx';
import { Slot } from '../components/ui.tsx';
import { DEVICE_LABELS } from '../data/devices.ts';
import { PROBLEMS } from '../data/problems.ts';
import type { DeviceType } from '../lib/types.ts';

export function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Soporte técnico en tu bolsillo</p>
          <h1>Diagnostica y resuelve fallas de tus dispositivos</h1>
          <p>Responde unas preguntas y obtén las causas más probables con soluciones paso a paso, incluso sin internet.</p>
          <div className="actions">
            <a className="btn" href="#/diagnostico">Iniciar diagnóstico <Icon name="arrow" size={18} /></a>
            <a className="btn light" href="#/guias">Ver guías</a>
          </div>
        </div>
        <Slot name="hero" alt="Ilustración principal de TechCare" />
      </section>

      <h2>¿Qué dispositivo falla?</h2>
      <div className="grid three">
        {(Object.keys(DEVICE_LABELS) as DeviceType[]).map((d) => (
          <a key={d} className="card tile" href={`#/diagnostico/${d}`}>
            <Slot name={d} alt={DEVICE_LABELS[d]} />
            <h3><Icon name={d} /> {DEVICE_LABELS[d]}</h3>
          </a>
        ))}
      </div>

      <h2>Problemas comunes</h2>
      <div className="grid three">
        {PROBLEMS.map((p) => (
          <a key={p.id} className="card row" href={`#/guias/${p.id}`}>
            <span className="bubble"><Icon name={p.id} /></span>
            <span><strong>{p.title}</strong><br /><span className="muted">{p.summary}</span></span>
          </a>
        ))}
      </div>
    </>
  );
}
