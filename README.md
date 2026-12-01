# TechCare

Aplicación Web Progresiva (PWA) para diagnosticar y solucionar problemas de celulares, computadoras y tablets.
Proyecto final de **Aplicaciones Web Progresivas** (Ingeniería en Desarrollo y Gestión de Software, 2026).

- **URL pública:** https://esmeralda1305.github.io/techcare/
- **Repositorio:**  https://github.com/esmeralda1305/techcare
- **Equipo:** Esmeralda De La Cruz Sandoval,
Ronaldo Vazquez Gonzalez, Josue Nahum Navarro Nuñez

## Funciones

Inicio y menú · selección de dispositivo, marca y modelo · 6 problemas comunes · cuestionario · causas y soluciones
paso a paso · historial · guías con buscador · consejos · clima (Open-Meteo) y artículos (Wikipedia) ·
modo sin conexión · sincronización con Supabase · instalación y actualización de la PWA.

## Tecnologías

React 19 y TypeScript, compilados con esbuild. Service Worker propio (`src/sw.js`), IndexedDB como base local y
Supabase (PostgreSQL) como base remota mediante su API REST.

> El enunciado sugería Vite PWA y la librería de Supabase. Aquí se usan un Service Worker escrito a mano y llamadas
> REST directas: hay menos dependencias y cada estrategia de caché se puede explicar en el código.

## Instalar en el celular (sin APK)

Una PWA no necesita APK ni tienda de aplicaciones: se instala desde el navegador, con HTTPS.

- **Android (Chrome):** abre la URL > menú ⋮ > **Instalar aplicación** (o el botón *Instalar* de la pantalla **Estado**).
- **iPhone (Safari):** botón Compartir > **Agregar a pantalla de inicio**.
- **Computadora (Chrome/Edge):** icono de instalar en la barra de direcciones.

Después de abrirla una vez con internet, funciona sin conexión: diagnóstico, guías, consejos e historial están
guardados en el dispositivo, y los artículos de "Aprende más" se descargan en segundo plano para leerlos sin internet.
El clima es el único dato que necesita conexión; sin ella muestra la última consulta guardada.

Si el profesor pide un `.apk`, se puede generar desde la URL ya publicada con <https://www.pwabuilder.com>
(opción *Android*, que crea un paquete TWA). Requiere la URL pública.

## Ejecutar en tu computadora

Requisitos: [Node.js](https://nodejs.org) 22 o superior.

```bash
npm install
npm run dev        # http://localhost:4173  (recompila al guardar)
```

| Comando | Qué hace |
|---|---|
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Compila y sirve `dist/` |
| `npm test` | Pruebas unitarias |
| `npm run typecheck` | Revisión de tipos de TypeScript |
| `npx playwright install chromium` | Descarga el navegador de pruebas (una sola vez) |
| `npm run test:e2e` | Pruebas en navegador: offline, sincronización, instalación, etc. |
| `npm run icons` | Regenera iconos y marcadores |
| `npm run screenshots` | Regenera las capturas del manifest |

No abras `index.html` con doble clic: el Service Worker solo funciona en `localhost` o HTTPS.

## Base de datos (Supabase)

1. Crea una cuenta y un proyecto en <https://supabase.com>.
2. Abre **SQL Editor**, pega todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo.
3. En **Authentication**, en la configuración de proveedores de inicio de sesión, activa **Anonymous sign-ins**.
4. Copia la **URL del proyecto** y la **clave pública** (`publishable` o `anon`) desde la configuración de API.
5. Pégalas en `public/config.js`:

```js
window.TECHCARE_CONFIG = {
  supabaseUrl: 'https://TU-PROYECTO.supabase.co',
  supabaseAnonKey: 'TU-CLAVE-PUBLICA'
};
```

6. Ejecuta `npm run dev`, haz un diagnóstico y revísalo en **Table Editor > diagnoses**.

La clave pública puede estar en el repositorio porque la tabla tiene seguridad por fila (RLS).
**Nunca** uses la clave `service_role` o `sb_secret_…`; la compilación la rechaza.

Notas:
- Cada navegador usa una cuenta anónima. Si se borran sus datos, se pierde el acceso a ese historial remoto.
- Supabase limita los registros anónimos por IP (30 por hora de forma predeterminada). Tenlo en cuenta si todo el salón prueba a la vez desde la misma red.
- Los proyectos gratuitos pueden pausarse por inactividad: revisa que esté activo antes de exponer.
- Si usas un dominio propio para Supabase, agrégalo a `connect-src` en `public/index.html`.

## Tus imágenes

Copia en `public/images/` los archivos `hero.jpg`, `celular.jpg`, `computadora.jpg`, `tablet.jpg` y `consejos.jpg`
(también `.png` o `.webp`; 800 × 500) y vuelve a compilar. Detalles en `public/images/LEEME.txt`.

## Publicar con HTTPS

Ver [docs/04-publicacion.md](docs/04-publicacion.md).

## Estructura

```
public/      manifest.json, index.html, config.js, iconos, imágenes y capturas
src/
  sw.js      Service Worker (estrategias de caché y actualización)
  data/      dispositivos, problemas, preguntas, causas y consejos
  lib/       motor de diagnóstico, IndexedDB, sincronización, Supabase, APIs, instalación
  pages/     pantallas
scripts/     compilación, servidor local, iconos y capturas
supabase/    schema.sql (tabla, validaciones y políticas RLS)
tests/       pruebas unitarias, SQL y de navegador
docs/        requerimientos, arquitectura, pruebas, publicación y demostración
```

## Cumplimiento de la rúbrica

| Rasgo | Valor | Dónde se cumple |
|---|---|---|
| Interfaz, manifest y Service Worker | 20 % | `src/pages`, `src/styles.css`, `public/manifest.json`, `src/sw.js` |
| Funcionalidad, almacenamiento y compatibilidad | 25 % | `src/lib/engine.ts`, `store.ts`, `supabase.ts`, `docs/03-pruebas.md` |
| Offline y recuperación de conexión | 20 % | `src/sw.js`, `src/lib/sync.ts`, `useOnline` en `src/hooks` |
| Integración de APIs | 15 % | `src/lib/api.ts` (Open-Meteo, Wikipedia) y API REST de Supabase |
| Publicación, HTTPS, instalación y actualización | 20 % | `docs/04-publicacion.md`, `src/lib/pwa.ts`, pantalla **Estado** |

## Créditos

Datos del clima: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0; el servicio gratuito es para uso no comercial).
Artículos: [Wikipedia](https://es.wikipedia.org/) (CC BY-SA).
Las marcas y modelos se mencionan solo para identificar dispositivos.
