import { useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { formatDate } from '../components/ui.tsx';
import { configError, remote, syncNow } from '../lib/app.ts';
import { checkForUpdate, install } from '../lib/pwa.ts';
import { useDiagnoses, usePwa, useSyncState } from '../hooks/index.ts';

export function Status({ online }: { online: boolean }) {
  const pwa = usePwa();
  const sync = useSyncState();
  const { items, pending } = useDiagnoses();
  const [message, setMessage] = useState('');
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  async function update() {
    setMessage('Buscando actualizaciones…');
    try { await checkForUpdate(); setMessage('Revisión terminada. Si hay una versión nueva aparecerá un aviso para actualizar.'); }
    catch { setMessage('No se pudo comprobar. Revisa tu conexión.'); }
  }

  const rows: [string, string][] = [
    ['Conexión', online ? 'En línea' : 'Sin conexión'],
    ['Contexto seguro (HTTPS o localhost)', window.isSecureContext ? 'Sí' : 'No: la PWA requiere HTTPS'],
    ['Service Worker', !pwa.supported ? 'No disponible en este navegador' : pwa.error ? `Error: ${pwa.error}` : pwa.offlineReady ? 'Activo: lista para usarse sin conexión' : 'Instalando…'],
    ['Instalada', pwa.installed ? 'Sí, abierta como aplicación' : 'No (abierta en el navegador)'],
    ['Diagnósticos locales', String(items?.length ?? 0)],
    ['Base de datos remota', configError || (remote ? 'Supabase configurado' : 'Sin configurar (ver README)')],
    ['Cambios pendientes', remote ? String(pending) : '—'],
    ['Última sincronización correcta', sync.lastAt ? formatDate(sync.lastAt) : 'Nunca'],
    ['Último error de sincronización', sync.lastError || 'Ninguno'],
    ['Versión', __VERSION__],
  ];

  return (
    <>
      <h1>Estado e instalación</h1>
      <section className="card">
        <h2><Icon name="download" /> Instalar TechCare</h2>
        {pwa.installed ? <p>La aplicación ya está instalada.</p>
          : pwa.canInstall ? <button className="btn" onClick={() => void install()}>Instalar aplicación</button>
          : ios ? <p>En iPhone o iPad: toca <strong>Compartir</strong> y elige <strong>Agregar a inicio</strong>.</p>
          : <p>Abre el menú de tu navegador y elige <strong>Instalar aplicación</strong> o <strong>Agregar a pantalla de inicio</strong>. Si no aparece, puede que ya esté instalada o que el navegador no lo permita.</p>}
      </section>
      <section className="card">
        <h2>Diagnóstico de la aplicación</h2>
        <dl className="status">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="actions">
          {remote && <button className="btn" disabled={!online || sync.running} onClick={() => void syncNow()}>Sincronizar ahora</button>}
          <button className="btn ghost" disabled={!online || !pwa.offlineReady} onClick={() => void update()}>Buscar actualizaciones</button>
        </div>
        {message && <p role="status">{message}</p>}
      </section>
      <section className="card">
        <h2>Privacidad</h2>
        <p>No se piden datos personales. Los diagnósticos se guardan en este equipo y, si la base remota está configurada, en una cuenta anónima a la que solo este navegador tiene acceso. Si borras los datos del navegador, perderás el acceso a esa cuenta.</p>
      </section>
    </>
  );
}
