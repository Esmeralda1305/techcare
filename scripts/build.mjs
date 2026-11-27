// Compila la aplicación en dist/ y genera el Service Worker.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLOTS = ['hero', 'celular', 'computadora', 'tablet', 'consejos'];

const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 10);

async function listFiles(dir, base = dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listFiles(full, base)));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

export async function build({ outdir = path.join(root, 'dist'), versionSalt = '' } = {}) {
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });
  await cp(path.join(root, 'public'), outdir, { recursive: true, filter: (src) => !src.endsWith('LEEME.txt') });

  const config = await readFile(path.join(outdir, 'config.js'), 'utf8');
  const secret = /sb_secret_[A-Za-z0-9]{8,}/.test(config) ||
    [...config.matchAll(/eyJ[\w-]+\.([\w-]+)\.[\w-]+/g)].some((m) => Buffer.from(m[1], 'base64url').toString().includes('service_role'));
  if (secret) throw new Error('public/config.js contiene una clave SECRETA de Supabase. Usa la clave pública.');

  // Imágenes: usa la del estudiante si existe; si no, el marcador.
  const own = await readdir(path.join(root, 'public/images'));
  const images = Object.fromEntries(SLOTS.map((slot) => {
    const file = own.find((f) => new RegExp(`^${slot}\\.(jpe?g|png|webp)$`, 'i').test(f));
    return [slot, `./images/${file ?? `placeholder-${slot}.svg`}`];
  }));

  // La versión depende del contenido: cualquier cambio produce un Service Worker nuevo.
  const sources = [];
  for (const dir of ['src', 'public']) {
    for (const f of await listFiles(path.join(root, dir))) sources.push(f, await readFile(path.join(root, dir, f)));
  }
  const version = `1.0.0-${hash(Buffer.concat([...sources, versionSalt].map((s) => Buffer.from(s))))}`;

  const result = await esbuild.build({
    absWorkingDir: root,
    entryPoints: { app: 'src/main.tsx' },
    outdir: path.join(outdir, 'assets'),
    entryNames: '[name]-[hash]',
    bundle: true, minify: true, format: 'iife', target: 'es2022', jsx: 'automatic', metafile: true,
    define: { 'process.env.NODE_ENV': '"production"', __IMAGES__: JSON.stringify(images), __VERSION__: JSON.stringify(version) },
    logLevel: 'warning',
  });
  const outputs = Object.keys(result.metafile.outputs).map((f) => `./assets/${path.basename(f)}`);
  const html = (await readFile(path.join(outdir, 'index.html'), 'utf8'))
    .replace('__JS__', outputs.find((f) => f.endsWith('.js')))
    .replace('__CSS__', outputs.find((f) => f.endsWith('.css')));
  await writeFile(path.join(outdir, 'index.html'), html);
  await writeFile(path.join(outdir, 'version.json'), JSON.stringify({ version }));

  const precache = (await listFiles(outdir))
    .filter((f) => !['sw.js', 'version.json', '_headers'].includes(f) && !f.startsWith('screenshots/'))
    // Los marcadores que ya fueron reemplazados no se precargan.
    .filter((f) => !f.startsWith('images/') || Object.values(images).includes(`./${f}`));
  const sw = (await readFile(path.join(root, 'src/sw.js'), 'utf8'))
    .replace("'__VERSION__'", JSON.stringify(version))
    .replace('= __PRECACHE__', `= ${JSON.stringify(precache)}`);
  await writeFile(path.join(outdir, 'sw.js'), sw);
  return { version, files: precache.length, outdir };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = await build();
  console.log(`TechCare ${r.version} compilado en dist/ (${r.files} archivos disponibles sin conexión).`);
}
