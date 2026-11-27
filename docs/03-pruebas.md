# Plan y resultados de pruebas

## 1. Pruebas automáticas ejecutadas durante el desarrollo
| Conjunto | Resultado |
|---|---|
| Unitarias (`npm test`): motor, sincronización, Supabase y APIs | 21 de 21 aprobadas |
| SQL (`tests/sql/run.sh`, PostgreSQL 16 con autenticación simulada): validaciones y RLS | 8 de 8 comprobaciones aprobadas |
| Navegador (`npm run test:e2e`) | ver tabla siguiente |

**Alcance real:** se probó en Chromium sin interfaz, con tamaños de pantalla emulados, y con Supabase y las APIs
simulados. Falta probar con el proyecto Supabase real, las APIs en vivo, dispositivos físicos, Safari, Firefox y la
URL publicada. Registra esos resultados en la sección 2.

## Pruebas de navegador

Navegador: chromium 158.0.8127.36. Fecha: 2026-11-27T03:42:16.166Z.
Supabase y las APIs externas están simulados.

| Categoría | Prueba | Resultado |
|---|---|---|
| Funcional | Pantalla de inicio y menú | Aprobada |
| PWA | Service Worker activo y archivos precargados | Aprobada |
| Instalación | Manifest sin errores y criterios de instalación (Chromium) | Aprobada |
| Funcional | Diagnóstico completo y envío a la base remota | Aprobada |
| Funcional | Marcar como resuelto actualiza la base remota | Aprobada |
| API | Artículo de Wikipedia en el resultado | Aprobada |
| API | Clima de Open-Meteo y búsqueda de ciudad | Aprobada |
| Funcional | Filtro de consejos | Aprobada |
| Funcional | Historial conservado tras recargar | Aprobada |
| Offline | Aviso visible y la app abre sin internet | Aprobada |
| Offline | Consultar y buscar guías | Aprobada |
| Offline | APIs muestran la última copia guardada | Aprobada |
| Offline | Diagnóstico sin conexión queda pendiente | Aprobada |
| Sincronización | Al volver internet se envía lo pendiente | Aprobada |
| Sincronización | Borrado sin conexión se aplica al reconectar | Aprobada |
| Conectividad | Detecta un servidor inalcanzable aunque haya red local | Aprobada |
| Actualización | Avisa de una versión nueva y la aplica | Aprobada |
| Compatibilidad | Celular pequeño 320×640: sin desbordamiento horizontal | Aprobada |
| Compatibilidad | Celular 390×844: sin desbordamiento horizontal | Aprobada |
| Compatibilidad | Tablet 768×1024: sin desbordamiento horizontal | Aprobada |
| Compatibilidad | Escritorio 1366×768: sin desbordamiento horizontal | Aprobada |
| Seguridad | Sin errores de JavaScript ni violaciones de la CSP | Aprobada |
| Rendimiento | Carga desde caché en menos de 2 segundos | Aprobada |

## 2. Pruebas manuales sobre la URL publicada (llenar por el equipo)
| ID | Prueba | Resultado esperado | Chrome Android | Safari iOS | Chrome/Edge PC | Firefox PC |
|---|---|---|---|---|---|---|
| M01 | Abrir la URL | Carga con HTTPS | | | | |
| M02 | Instalar | Icono y ventana propia (Firefox de escritorio puede no ofrecerlo) | | | | |
| M03 | Diagnóstico completo | Causas y pasos | | | | |
| M04 | Fila en Supabase | Aparece el registro | | | | |
| M05 | Modo avión y recarga | Abre y muestra "Sin conexión" | | | | |
| M06 | Diagnóstico offline y reconexión | Pendiente y luego sincronizado | | | | |
| M07 | APIs en vivo | Clima y artículo | | | | |
| M08 | Eliminar | Desaparece local y remoto | | | | |
| M09 | Publicar versión nueva | Aviso "Actualizar" | | | | |
| M10 | Solo teclado | Todo es utilizable | | | | |

## 3. Rendimiento y seguridad
En Chrome: DevTools > **Lighthouse** (móvil y escritorio) y anota los puntajes. En DevTools > **Application**
revisa Manifest, Service Workers y Cache Storage.

| Categoría | Móvil | Escritorio |
|---|---|---|
| Rendimiento | | |
| Accesibilidad | | |
| Buenas prácticas | | |
| SEO | | |

Comprueba las cabeceras de la URL en <https://securityheaders.com> y adjunta capturas como evidencia.
