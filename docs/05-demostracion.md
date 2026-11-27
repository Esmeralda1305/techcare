# Guion para la exposición (8 a 10 minutos)

1. **Problema y solución** (docs/01).
2. **Instalación:** abre la URL, instala la app y muestra el icono.
3. **Diagnóstico:** Celular → Samsung → Batería → responde "inflada" para ver la alerta.
4. **Base remota:** muestra la fila en Supabase.
5. **API:** Consejos → busca tu ciudad; en el resultado, el artículo de Wikipedia.
6. **Offline:** activa modo avión, recarga, abre una guía y haz otro diagnóstico (queda "Pendiente").
7. **Recuperación:** desactiva modo avión, observa el aviso y la fila nueva en Supabase.
8. **Código:** `manifest.json`, eventos `install`, `activate` y `fetch` de `sw.js`, `sync.ts` y las políticas RLS.
9. **Actualización y pruebas** (docs/03).

## Preguntas probables
- **¿Qué hace el Service Worker?** Intercepta las peticiones y decide si responde desde la caché o la red.
- **¿Por qué IndexedDB y no solo localStorage?** Es asíncrona, guarda objetos y tiene transacciones.
- **¿Por qué no basta `navigator.onLine`?** Puede haber Wi-Fi sin internet; por eso se pide `version.json`.
- **¿Es segura la clave pública?** Sí, porque RLS limita cada fila a su usuario.
- **¿El diagnóstico usa inteligencia artificial?** No: es un sistema de reglas con puntajes, por eso funciona offline.
