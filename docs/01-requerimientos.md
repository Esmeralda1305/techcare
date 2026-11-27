# Problemática y requerimientos

## Problemática
Muchas personas no saben por dónde empezar cuando su celular, computadora o tablet falla. Buscan consejos dispersos,
a veces peligrosos, o pagan una revisión por problemas que podrían resolver solas. Además, una de las fallas más
comunes es la falta de internet, justo cuando no se puede buscar ayuda en línea.

**Solución:** una PWA que guía el diagnóstico, explica causas y pasos, funciona sin conexión y guarda un historial.

**Usuarios:** estudiantes y público en general sin conocimientos técnicos.

## Requerimientos funcionales
| ID | Requerimiento |
|---|---|
| RF01 | Mostrar pantalla de carga, inicio y menú de navegación. |
| RF02 | Seleccionar celular, computadora o tablet. |
| RF03 | Seleccionar la marca y elegir o escribir el modelo. |
| RF04 | Elegir entre batería, pantalla, lentitud, internet, sonido y encendido. |
| RF05 | Responder un cuestionario adaptado al problema y dispositivo. |
| RF06 | Mostrar hasta 3 causas ordenadas, pasos de solución y alertas de seguridad. |
| RF07 | Registrar si el problema se resolvió. |
| RF08 | Guardar, filtrar, consultar y eliminar el historial. |
| RF09 | Consultar y buscar guías. |
| RF10 | Ver consejos por categoría. |
| RF11 | Consultar clima y artículos mediante APIs. |
| RF12 | Indicar el estado de conexión. |
| RF13 | Sincronizar los cambios pendientes al recuperar internet. |
| RF14 | Instalar la aplicación y actualizarla cuando haya una versión nueva. |

## Requerimientos no funcionales
| ID | Requerimiento |
|---|---|
| RNF01 | Diseño adaptable desde 320 px de ancho hasta escritorio. |
| RNF02 | Guías y diagnóstico disponibles sin conexión después de la primera visita. |
| RNF03 | Publicación mediante HTTPS. |
| RNF04 | Cada usuario solo accede a sus datos remotos (RLS). |
| RNF05 | Sin claves secretas en el navegador; política de seguridad de contenido (CSP). |
| RNF06 | Navegación por teclado, etiquetas en formularios y buen contraste. |
| RNF07 | Carga desde caché en menos de 2 segundos en la prueba local. |

## Alcance
El diagnóstico se basa en reglas y es orientativo; no revisa el hardware ni sustituye a un técnico.
