import { useEffect, useState } from 'react';
import { Slot, formatDate } from '../components/ui.tsx';
import { TIPS } from '../data/tips.ts';
import { DEFAULT_CITY, getWeather, searchCity, weatherAdvice, type ApiResult, type City, type Weather } from '../lib/api.ts';

const loadCity = (): City => {
  try { return JSON.parse(localStorage.getItem('techcare.city') ?? 'null') ?? DEFAULT_CITY; } catch { return DEFAULT_CITY; }
};

function WeatherCard({ online }: { online: boolean }) {
  const [city, setCity] = useState(loadCity);
  const [text, setText] = useState('');
  const [result, setResult] = useState<ApiResult<Weather> | null>(null);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setResult(null); setError('');
    getWeather(city).then((r) => active && setResult(r), (e: Error) => active && setError(e.message));
    return () => { active = false; };
  }, [city, online, attempt]);

  async function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!text.trim()) return;
    setSearchError('');
    try {
      const found = await searchCity(text.trim());
      localStorage.setItem('techcare.city', JSON.stringify(found));
      setCity(found); setText('');
    } catch (err) { setSearchError((err as Error).message); }
  }

  return (
    <section className="card api-card">
      <h2>Tu equipo y el clima <small>Fuente: API de Open-Meteo.com</small></h2>
      <form className="inline" onSubmit={submit}>
        <input aria-label="Ciudad" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} placeholder="Busca tu ciudad" />
        <button className="btn" disabled={!online || !text.trim()}>Buscar</button>
      </form>
      {searchError && <p className="alert" role="alert">{searchError}</p>}
      <h3>{city.name} <span className="muted">{city.region}</span></h3>
      {!result && !error && <p role="status">Consultando el clima…</p>}
      {error && <><p className="muted">{error}</p><button className="btn ghost" onClick={() => setAttempt(attempt + 1)}>Reintentar</button></>}
      {result && <>
        <p className="reading" data-testid="weather"><strong>{Math.round(result.data.temperature)} °C</strong> · Humedad {result.data.humidity} %</p>
        <ul>{weatherAdvice(result.data).map((a) => <li key={a}>{a}</li>)}</ul>
        {result.savedAt && <p className="muted">Sin conexión con la API: dato guardado el {formatDate(result.savedAt)}.</p>}
      </>}
      <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Datos meteorológicos de Open-Meteo.com (CC BY 4.0)</a>
    </section>
  );
}

export function Tips({ online }: { online: boolean }) {
  const [category, setCategory] = useState('Todos');
  const categories = ['Todos', ...new Set(TIPS.map((t) => t.category))];
  return (
    <>
      <h1>Consejos tecnológicos</h1>
      <Slot name="consejos" alt="Ilustración de consejos tecnológicos" className="banner-img" />
      <WeatherCard online={online} />
      <div className="chips" role="group" aria-label="Categorías">
        {categories.map((c) => <button key={c} className={`chip ${category === c ? 'on' : ''}`} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}
      </div>
      <div className="grid three">
        {TIPS.filter((t) => category === 'Todos' || t.category === category).map((t) => (
          <article key={t.id} className="card tip"><span className="badge">{t.category}</span><h3>{t.title}</h3><p>{t.text}</p></article>
        ))}
      </div>
    </>
  );
}
