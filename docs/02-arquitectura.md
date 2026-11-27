# Arquitectura

```mermaid
flowchart LR
  U[Usuario] --> UI[Interfaz React]
  UI --> M[Motor de diagnóstico local]
  UI --> DB[(IndexedDB)]
  DB <--> S[Sincronizador]
  S <-->|REST + sesión anónima| SB[(Supabase PostgreSQL)]
  UI --> SW[Service Worker]
  SW --> C[(Cache Storage)]
  SW --> API[Open-Meteo / Wikipedia]
```

## Navegación
Inicio → Diagnóstico (dispositivo → marca y modelo → problema → cuestionario) → Resultado → Historial.
Además: Guías, Consejos y Estado. Se usan rutas con `#/`, que funcionan en cualquier hosting estático.

## Estrategias de caché
| Recurso | Estrategia | Motivo |
|---|---|---|
| HTML, JS, CSS, iconos, imágenes | Precarga + cache first | Abrir sin internet con una versión coherente |
| `config.js` | Network first | Cambiar la configuración sin recompilar |
| Open-Meteo y Wikipedia | Network first con respaldo (máx. 40) | Datos frescos; última copia sin conexión |
| `version.json` | Solo red | Comprobar la conexión real |
| Supabase | Solo red | Nunca guardar sesiones ni datos privados en la caché |

## Ciclo de actualización
Cada compilación calcula una versión a partir del contenido. El navegador instala el nuevo Service Worker, que
espera; la app muestra **Actualizar**; al aceptar se activa, elimina la caché anterior y recarga.

## Sincronización
1. Todo cambio se guarda primero en IndexedDB como `pending`.
2. Se sincroniza al guardar, al volver la conexión, al regresar a la pestaña, cada minuto, con el botón manual y,
   si el navegador lo admite, con Background Sync (solo mientras haya una ventana abierta).
3. Primero se suben altas, cambios y borrados; después se descarga el historial.
4. Un cambio local pendiente tiene prioridad; la base remota ignora versiones más antiguas.
5. Un borrado se conserva como marca local hasta que el servidor lo confirma.
6. Un registro rechazado se marca con error sin bloquear los demás.

## Modelo de datos
Tabla `diagnoses`, llave primaria `(user_id, id)`: `device_type`, `brand`, `model`, `problem_id`, `answers` (JSON),
`causes` (JSON), `alerts` (JSON), `resolved`, `created_at`, `updated_at`.

## Seguridad
RLS por usuario, restricciones en la tabla, CSP, HTTPS, React escapa el texto mostrado, se rechaza la clave secreta.
Limitación: la sesión se guarda en `localStorage`; la CSP reduce el riesgo de ejecución de scripts ajenos.
