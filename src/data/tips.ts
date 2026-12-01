export type TipCategory = 'Batería' | 'Seguridad' | 'Rendimiento' | 'Cuidado';
export interface Tip { id: string; category: TipCategory; title: string; text: string }

export const TIPS: Tip[] = [
  { id: 't1', category: 'Batería', title: 'Evita los extremos', text: 'Cuando puedas, mantén la carga entre 20 % y 80 % y evita dejar el equipo descargado por mucho tiempo.' },
  { id: 't2', category: 'Batería', title: 'Cuida la temperatura', text: 'No cargues tu equipo bajo la almohada, al sol ni dentro del auto: el calor acelera el desgaste.' },
  { id: 't3', category: 'Batería', title: 'Cargadores confiables', text: 'Usa cargadores y cables originales o certificados.' },
  { id: 't4', category: 'Seguridad', title: 'Contraseñas únicas', text: 'Usa una contraseña distinta por servicio y guárdalas en un gestor de contraseñas.' },
  { id: 't5', category: 'Seguridad', title: 'Verificación en dos pasos', text: 'Actívala en tu correo, banco y redes sociales.' },
  { id: 't6', category: 'Seguridad', title: 'Desconfía de los enlaces', text: 'No abras enlaces urgentes que piden datos o dinero. Entra al sitio escribiendo tú la dirección.' },
  { id: 't7', category: 'Rendimiento', title: 'Reinicia de vez en cuando', text: 'Un reinicio semanal libera memoria y cierra procesos atascados.' },
  { id: 't8', category: 'Rendimiento', title: 'Deja espacio libre', text: 'Procura mantener al menos 15 % del almacenamiento disponible.' },
  { id: 't9', category: 'Rendimiento', title: 'Actualiza el sistema', text: 'Las actualizaciones corrigen fallas de seguridad y rendimiento.' },
  { id: 't10', category: 'Cuidado', title: 'Limpieza correcta', text: 'Limpia la pantalla con microfibra. No rocíes líquidos directamente sobre el equipo.' },
  { id: 't11', category: 'Cuidado', title: 'Respalda tus archivos', text: 'Guarda copias en la nube o en un disco externo y comprueba que se puedan abrir.' },
  { id: 't12', category: 'Cuidado', title: 'Ventilación libre', text: 'No uses la laptop sobre cobijas o cojines que tapen las rejillas.' },
  { id: 't13', category: 'Cuidado', title: 'Alargar la vida útil ', text: 'Evitar el sobrecalentamiento y cuidar la batería' },
  { id: 't14', category: 'Cuidado', title: 'Alargar la vida útil ', text: 'Evitar el sobrecalentamiento y cuidar la batería' },
  { id: 't15', category: 'Batería', title: 'Cargadores confiables', text: 'Usa cargadores y cables originales o certificados.' },
];
