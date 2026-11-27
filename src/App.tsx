import { useEffect, useRef, useState } from 'react';
import { Icon } from './components/Icon.tsx';
import { useOnline, usePwa, useRoute } from './hooks/index.ts';
import { syncNow } from './lib/app.ts';
import { prefetchArticles } from './lib/api.ts';
import { PROBLEMS } from './data/problems.ts';
import { applyUpdate, install } from './lib/pwa.ts';
import { Home } from './pages/Home.tsx';
import { Diagnose } from './pages/Diagnose.tsx';
import { Result } from './pages/Result.tsx';
import { History } from './pages/History.tsx';
import { Guides } from './pages/Guides.tsx';
import { Tips } from './pages/Tips.tsx';
import { Status } from './pages/Status.tsx';

const NAV = [
  ['', 'Inicio', 'home'],
  ['diagnostico', 'Diagnóstico', 'pulse'],
  ['historial', 'Historial', 'history'],
  ['guias', 'Guías', 'book'],
  ['consejos', 'Consejos', 'bulb'],
  ['estado', 'Estado', 'gear'],
] as const;

export function App() {
  const [page = '', param] = useRoute();
  const online = useOnline();
  const pwa = usePwa();
  const wasOffline = useRef(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); }, [page, param]);

  // Al volver la conexión se sincroniza lo pendiente y se avisa al usuario.
  useEffect(() => {
    if (!online) { wasOffline.current = true; setRestored(false); return; }
    void syncNow();
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setRestored(true);
    const timer = setTimeout(() => setRestored(false), 5000);
    return () => clearTimeout(timer);
  }, [online]);

  // Con internet, deja listos para uso sin conexión los artículos de "Aprende más" (sin estorbar la carga).
  useEffect(() => {
    if (!online) return;
    const timer = setTimeout(() => void prefetchArticles(PROBLEMS.map((p) => p.wikiTitle)), 4000);
    return () => clearTimeout(timer);
  }, [online]);

  // Reintento periódico y al volver a la pestaña.
  useEffect(() => {
    const visible = () => { if (document.visibilityState === 'visible') void syncNow(); };
    document.addEventListener('visibilitychange', visible);
    const interval = setInterval(() => void syncNow(), 60000);
    return () => { document.removeEventListener('visibilitychange', visible); clearInterval(interval); };
  }, []);

  const view =
    page === '' ? <Home />
    : page === 'diagnostico' ? <Diagnose preset={param} />
    : page === 'resultado' && param ? <Result key={param} id={param} online={online} />
    : page === 'historial' ? <History online={online} />
    : page === 'guias' ? <Guides key={param ?? 'all'} id={param} online={online} />
    : page === 'consejos' ? <Tips online={online} />
    : page === 'estado' ? <Status online={online} />
    : <div className="card empty"><h1>Página no encontrada</h1><a className="btn" href="#/">Volver al inicio</a></div>;

  return (
    <>
      <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus(); }}>Saltar al contenido</a>
      <header>
        <a className="brand" href="#/"><img src="./icons/icon.svg" alt="" width="34" height="34" />Tech<span>Care</span></a>
        <span className={`net ${online ? 'on' : 'off'}`} data-testid="net">{online ? 'En línea' : 'Sin conexión'}</span>
        <nav aria-label="Principal">
          {NAV.map(([path, label, icon]) => (
            <a key={path} href={`#/${path}`} aria-current={page === path || (path === 'historial' && page === 'resultado') ? 'page' : undefined}>
              <Icon name={icon} size={20} /><span>{label}</span>
            </a>
          ))}
        </nav>
      </header>
      <div aria-live="polite">
        {!online && <div className="banner off"><Icon name="offline" /> Estás sin conexión. Puedes consultar guías y hacer diagnósticos; los cambios se guardan en este equipo.</div>}
        {restored && <div className="banner on"><Icon name="check" /> Conexión recuperada.</div>}
      </div>
      <main id="contenido" tabIndex={-1}>
        {pwa.canInstall && page === '' && (
          <div className="card install"><span>Instala TechCare para abrirla como aplicación.</span><button className="btn" onClick={() => void install()}>Instalar</button></div>
        )}
        {view}
      </main>
      {pwa.updateReady && (
        <div className="toast" role="status"><span>Hay una nueva versión disponible.</span><button className="btn" onClick={applyUpdate}>Actualizar</button></div>
      )}
      <footer>TechCare · Proyecto académico de Aplicaciones Web Progresivas · 2026</footer>
    </>
  );
}
