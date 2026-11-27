// Pruebas funcionales, offline, sincronización, instalación, actualización y compatibilidad.
// Uso: npm run test:e2e   (BROWSER=firefox|webkit para otros motores instalados)
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as playwright from 'playwright';
import { build } from '../../scripts/build.mjs';
import { startServer } from './mock-server.mjs';

const engine = process.env.BROWSER ?? 'chromium';
const work = await mkdtemp(path.join(tmpdir(), 'techcare-'));
const site = path.join(work, 'site');
await build({ outdir: site });
const server = await startServer(site);
const context = await playwright[engine].launchPersistentContext(path.join(work, 'profile'), { viewport: { width: 1280, height: 800 }, locale: 'es-MX' });

// Las APIs externas se simulan para que la prueba sea repetible.
let apiUp = true;
await context.route(/open-meteo\.com|wikipedia\.org/, (route) => {
  if (!apiUp) return route.abort('internetdisconnected');
  const url = route.request().url();
  const body = url.includes('geocoding') ? { results: [{ name: 'Puebla', admin1: 'Puebla', country: 'México', latitude: 19.04, longitude: -98.2 }] }
    : url.includes('forecast') ? { current: { temperature_2m: 33, relative_humidity_2m: 40 } }
    : { query: { pages: [{ title: 'Artículo de prueba', extract: 'Texto recibido desde la API.' }] } };
  return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
});

const page = context.pages()[0] ?? (await context.newPage());
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (/Content Security Policy|Uncaught/.test(m.text())) problems.push(m.text()); });
page.on('dialog', (d) => d.accept());

const results = [];
async function step(category, name, fn) {
  try { await fn(); results.push([category, name, 'Aprobada']); console.log(`  ✔ [${category}] ${name}`); }
  catch (e) { results.push([category, name, 'FALLÓ']); console.log(`  ✖ [${category}] ${name}\n    ${e.message}`); }
}
const text = (t) => page.getByText(t, { exact: false }).first().waitFor({ timeout: 10000 });
const until = async (fn, label) => { for (let i = 0; i < 100; i++) { if (await fn()) return; await page.waitForTimeout(100); } throw new Error(`Tiempo agotado: ${label}`); };
const goto = (hash) => page.goto(`${server.origin}/${hash}`);
const nav = (name) => page.getByRole('navigation').getByRole('link', { name }).click();
const setOffline = async (off) => { server.state.down = off; apiUp = !off; await context.setOffline(off); };
const btn = (name) => page.getByRole('button', { name, exact: true });

async function runDiagnosis(device, brand, model, problem, answers) {
  await nav('Diagnóstico');
  if (await btn('Empezar de nuevo').count()) await btn('Empezar de nuevo').click();
  await page.locator('button.tile', { hasText: device }).click();
  await page.getByLabel('Marca').selectOption(brand);
  await page.getByRole('combobox', { name: /^Modelo/ }).fill(model);
  await btn('Continuar').click();
  await page.locator('button.row', { hasText: problem }).click();
  assert.ok(await btn('Ver diagnóstico').isDisabled(), 'no debe avanzar sin responder');
  for (const a of answers) await page.getByLabel(a, { exact: true }).check();
  await btn('Ver diagnóstico').click();
  await text('Posibles causas y soluciones');
}

await step('Funcional', 'Pantalla de inicio y menú', async () => {
  await goto('');
  await text('Diagnostica y resuelve');
  assert.equal(await page.getByRole('navigation').getByRole('link').count(), 6);
});

await step('PWA', 'Service Worker activo y archivos precargados', async () => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await until(() => page.evaluate(() => !!navigator.serviceWorker.controller), 'controlador');
  const cached = await page.evaluate(async () => { const n = (await caches.keys()).find((k) => k.startsWith('techcare-shell-')); return (await (await caches.open(n)).keys()).length; });
  assert.ok(cached >= 12, `solo ${cached} archivos`);
});

if (engine === 'chromium') await step('Instalación', 'Manifest sin errores y criterios de instalación (Chromium)', async () => {
  const cdp = await context.newCDPSession(page);
  const manifest = await cdp.send('Page.getAppManifest');
  assert.deepEqual(manifest.errors, []);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(installabilityErrors, []);
});

await step('Funcional', 'Diagnóstico completo y envío a la base remota', async () => {
  await runDiagnosis('Celular', 'Samsung', 'Galaxy A15', 'Batería', ['No carga o carga de forma intermitente', 'Entre 1 y 2 años', 'El conector se mueve, tiene pelusa o está dañado']);
  await text('Puerto de carga sucio o dañado');
  await until(() => server.state.rows.size === 1, 'fila remota');
  await text('Sincronizado');
});

await step('Funcional', 'Marcar como resuelto actualiza la base remota', async () => {
  await btn('Sí, se resolvió').click();
  await until(() => [...server.state.rows.values()][0].resolved === true, 'resolved');
});

await step('API', 'Artículo de Wikipedia en el resultado', async () => { await text('Texto recibido desde la API.'); });

await step('API', 'Clima de Open-Meteo y búsqueda de ciudad', async () => {
  await nav('Consejos');
  await text('33 °C');
  await page.getByLabel('Ciudad').fill('Puebla');
  await btn('Buscar').click();
  await page.getByRole('heading', { name: /Puebla/ }).waitFor();
  await text('33 °C');
});

await step('Funcional', 'Filtro de consejos', async () => {
  await btn('Seguridad').click();
  assert.equal(await page.locator('article.tip').count(), 3);
});

await step('Funcional', 'Historial conservado tras recargar', async () => {
  await nav('Historial');
  await page.reload();
  await text('Batería · Samsung Galaxy A15');
});

await step('Offline', 'Aviso visible y la app abre sin internet', async () => {
  await setOffline(true);
  await page.reload();
  await text('Estás sin conexión');
  assert.equal(await page.getByTestId('net').innerText(), 'Sin conexión');
});

await step('Offline', 'Consultar y buscar guías', async () => {
  await nav('Guías');
  await page.getByLabel('Buscar en las guías').fill('modem');
  await page.locator('a.row', { hasText: 'Conexión a internet' }).click();
  await page.getByText('Módem o router bloqueado').click();
  await text('Desconecta el módem');
});

await step('Offline', 'APIs muestran la última copia guardada', async () => {
  await nav('Consejos');
  await text('33 °C');
  await text('dato guardado el');
});

await step('Offline', 'Diagnóstico sin conexión queda pendiente', async () => {
  await runDiagnosis('Computadora', 'HP', 'Pavilion', 'Lentitud', ['Todo el tiempo', 'Muy poco (menos del 10 %)', 'Sí']);
  await text('Pendiente de sincronizar');
  await page.reload();
  await nav('Historial');
  await text('1 cambio(s) pendiente(s)');
  assert.equal(server.state.rows.size, 1);
});

await step('Sincronización', 'Al volver internet se envía lo pendiente', async () => {
  await setOffline(false);
  await until(() => server.state.rows.size === 2, 'segunda fila');
  await text('0 cambio(s) pendiente(s)');
  await text('Conexión recuperada');
});

await step('Sincronización', 'Borrado sin conexión se aplica al reconectar', async () => {
  await setOffline(true);
  await text('Estás sin conexión');
  await page.getByRole('button', { name: 'Eliminar diagnóstico de Lentitud' }).click();
  await text('1 cambio(s) pendiente(s)');
  await setOffline(false);
  await until(() => server.state.rows.size === 1, 'borrado remoto');
  await text('0 cambio(s) pendiente(s)');
  assert.equal(await page.getByText('Lentitud · HP').count(), 0);
});

await step('Conectividad', 'Detecta un servidor inalcanzable aunque haya red local', async () => {
  server.state.down = true;
  await page.reload();
  await text('Estás sin conexión');
  server.state.down = false;
  await page.reload();
  await until(async () => (await page.getByTestId('net').innerText()) === 'En línea', 'en línea');
});

await step('Actualización', 'Avisa de una versión nueva y la aplica', async () => {
  await nav('Estado');
  const before = await page.locator('dl.status div', { hasText: 'Versión' }).locator('dd').innerText();
  await build({ outdir: site, versionSalt: 'v2' });
  await btn('Buscar actualizaciones').click();
  await text('Hay una nueva versión disponible');
  await Promise.all([page.waitForEvent('load'), btn('Actualizar').click()]);
  await until(async () => (await page.locator('dl.status div', { hasText: 'Versión' }).locator('dd').innerText().catch(() => before)) !== before, 'versión nueva');
  const shells = await page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('techcare-shell-')).length);
  assert.equal(shells, 1, 'la caché anterior debe eliminarse');
});

for (const [name, width, height] of [['Celular pequeño', 320, 640], ['Celular', 390, 844], ['Tablet', 768, 1024], ['Escritorio', 1366, 768]]) {
  await step('Compatibilidad', `${name} ${width}×${height}: sin desbordamiento horizontal`, async () => {
    await page.setViewportSize({ width, height });
    const id = [...server.state.rows.keys()][0];
    for (const hash of ['#/', '#/diagnostico/celular', '#/historial', `#/resultado/${id}`, '#/guias', '#/guias/bateria', '#/consejos', '#/estado']) {
      await goto(hash);
      await page.locator('main h1').first().waitFor();
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(extra <= 0, `${hash} sobra ${extra}px`);
    }
    for (const link of await page.getByRole('navigation').getByRole('link').all()) {
      const box = await link.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width + 0.5, 'menú fuera de pantalla');
    }
  });
}

await step('Seguridad', 'Sin errores de JavaScript ni violaciones de la CSP', async () => assert.deepEqual(problems, []));

await step('Rendimiento', 'Carga desde caché en menos de 2 segundos', async () => {
  const start = Date.now();
  await goto('#/guias');
  await page.reload();
  await text('Guías de solución');
  assert.ok(Date.now() - start < 2000, `${Date.now() - start} ms`);
});

const browserVersion = context.browser()?.version() ?? '';
await context.close();
server.close();
await rm(work, { recursive: true, force: true });
await mkdir('test-results', { recursive: true });
const failed = results.filter((r) => r[2] !== 'Aprobada').length;
await writeFile('test-results/e2e.md', `# Resultados E2E\n\nNavegador: ${engine} ${browserVersion}. Fecha: ${new Date().toISOString()}.\nSupabase y las APIs externas están simulados.\n\n| Categoría | Prueba | Resultado |\n|---|---|---|\n${results.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`);
console.log(`\n${results.length - failed}/${results.length} pruebas aprobadas`);
process.exit(failed ? 1 : 0);
