const PATHS: Record<string, string> = {
  home: 'M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10',
  pulse: 'M3 12h4l3-8 4 16 3-8h4',
  history: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l4 2',
  book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h8',
  bulb: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V18h8v-3.3A7 7 0 0 0 12 2z',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1',
  celular: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  computadora: 'M4 5h16v11H4zM2 20h20',
  tablet: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  bateria: 'M3 8h15v8H3zM21 11v2M7 11v2M11 11v2',
  pantalla: 'M3 4h18v13H3zM8 21h8M12 17v4M9 8l6 5',
  lentitud: 'M4 18a9 9 0 1 1 16 0M12 15l4-5M12 15h.01',
  internet: 'M2 9a15 15 0 0 1 20 0M5.5 13a10 10 0 0 1 13 0M9 16.5a5 5 0 0 1 6 0M12 20h.01',
  sonido: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  encendido: 'M12 2v10M6.3 6.3a8 8 0 1 0 11.4 0',
  alert: 'M12 3 2 21h20zM12 10v5M12 18h.01',
  offline: 'M3 3l18 18M5.5 13a10 10 0 0 1 4-2.5M2 9a15 15 0 0 1 4.5-3M18.500 13a10 10 0 0 0-3-2M22 9a15 15 0 0 0-11-4M12 20h.01',
  download: 'M12 3v12M7 11l5 5 5-5M4 21h16',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  check: 'M4 12l5 5L20 6',
};

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.pulse} />
    </svg>
  );
}
