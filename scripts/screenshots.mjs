// Genera las capturas que usa el manifest.  Uso: npm run screenshots
import { chromium } from 'playwright';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from './build.mjs';
import { startServer } from '../tests/e2e/mock-server.mjs';

const dir = await mkdtemp(path.join(tmpdir(), 'techcare-shot-'));
await build({ outdir: dir });
const server = await startServer(dir);
const browser = await chromium.launch();
for (const [file, viewport, deviceScaleFactor] of [['movil', { width: 390, height: 844 }, 2], ['escritorio', { width: 1280, height: 800 }, 1]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor, serviceWorkers: 'block' });
  await page.goto(server.origin);
  await page.locator('.hero').waitFor();
  await page.screenshot({ path: `public/screenshots/${file}.png` });
  await page.close();
}
await browser.close();
server.close();
await build();
console.log('Capturas generadas.');
