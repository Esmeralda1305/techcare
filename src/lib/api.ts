/** Consumo de APIs públicas reales: Open-Meteo (clima) y Wikipedia (artículos). */
export interface ApiResult<T> { data: T; savedAt: string | null }

async function getJson(url: string): Promise<{ json: any; savedAt: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`La API respondió con error ${res.status}`);
    // El Service Worker añade esta cabecera cuando responde desde la caché.
    return { json: await res.json(), savedAt: res.headers.get('x-techcare-saved') };
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('La API')) throw e;
    throw new Error('No hay conexión y aún no existen datos guardados de esta consulta.');
  } finally { clearTimeout(timer); }
}

export interface City { name: string; region: string; latitude: number; longitude: number }
export const DEFAULT_CITY: City = { name: 'Ciudad de México', region: 'México', latitude: 19.4326, longitude: -99.1332 };

export async function searchCity(name: string): Promise<City> {
  const { json } = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=es&format=json`);
  const r = json.results?.[0];
  if (!r) throw new Error('No se encontró esa ciudad. Revisa la ortografía.');
  return { name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '), latitude: r.latitude, longitude: r.longitude };
}

export interface Weather { temperature: number; humidity: number }

export async function getWeather(city: City): Promise<ApiResult<Weather>> {
  const { json, savedAt } = await getJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude.toFixed(2)}&longitude=${city.longitude.toFixed(2)}&current=temperature_2m,relative_humidity_2m&timezone=auto`,
  );
  const temperature = json.current?.temperature_2m;
  const humidity = json.current?.relative_humidity_2m;
  if (typeof temperature !== 'number' || typeof humidity !== 'number') throw new Error('La API del clima devolvió datos incompletos.');
  return { data: { temperature, humidity }, savedAt };
}

export function weatherAdvice({ temperature, humidity }: Weather): string[] {
  const advice: string[] = [];
  if (temperature >= 30) advice.push('Hace calor: no dejes tus equipos al sol ni en el auto, y retira la funda al cargar.');
  else if (temperature <= 5) advice.push('Hace frío: la batería puede durar menos. Evita cargar el equipo si está muy frío.');
  else advice.push('La temperatura es adecuada para usar y cargar tus dispositivos.');
  if (humidity >= 75) advice.push('Humedad alta: protege puertos y evita usar equipos en el baño o a la intemperie.');
  else if (humidity <= 25) advice.push('Ambiente seco: cuida la electricidad estática al abrir o limpiar una computadora.');
  return advice;
}

export interface Article { title: string; extract: string; url: string }

export async function getArticle(title: string): Promise<ApiResult<Article>> {
  const { json, savedAt } = await getJson(
    `https://es.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=extracts&exintro=1&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`,
  );
  const page = json.query?.pages?.[0];
  if (!page?.extract) throw new Error('No se encontró el artículo solicitado.');
  const extract: string = page.extract.length > 600 ? `${page.extract.slice(0, 600).replace(/\s+\S*$/, '')}…` : page.extract;
  return { data: { title: page.title, extract, url: `https://es.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}` }, savedAt };
}

/** Con internet, guarda en segundo plano los artículos de "Aprende más" para poder leerlos sin conexión. */
export async function prefetchArticles(titles: string[]): Promise<void> {
  for (const title of titles) {
    try { await getArticle(title); } catch { /* si falla, se reintenta en la próxima conexión */ }
  }
}
