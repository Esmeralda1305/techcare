// Sirve dist/ y SIMULA la API REST de Supabase (solo para pruebas automáticas).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

export async function startServer(root) {
  const state = { rows: new Map(), down: false, signups: 0 };
  let origin = '';
  const server = createServer(async (req, res) => {
    if (state.down) return req.socket.destroy();
    const url = new URL(req.url, origin);
    const send = (status, body, type = 'application/json') => { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache' }); res.end(body); };
    let body = '';
    for await (const chunk of req) body += chunk;

    if (url.pathname.startsWith('/auth/v1/')) {
      state.signups++;
      return send(200, JSON.stringify({ access_token: 'token-prueba', refresh_token: 'r', expires_in: 3600 }));
    }
    if (url.pathname === '/rest/v1/diagnoses') {
      if (req.headers.authorization !== 'Bearer token-prueba') return send(401, '{}');
      if (req.method === 'POST') { const row = JSON.parse(body); state.rows.set(row.id, row); return send(201, ''); }
      if (req.method === 'DELETE') { state.rows.delete(url.searchParams.get('id').replace('eq.', '')); res.writeHead(204); return res.end(); }
      return send(200, JSON.stringify([...state.rows.values()]));
    }
    if (url.pathname === '/config.js') return send(200, `window.TECHCARE_CONFIG={supabaseUrl:${JSON.stringify(origin)},supabaseAnonKey:'clave-publica-prueba'}`, 'text/javascript');
    try {
      const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      send(200, await readFile(file), TYPES[path.extname(file)] ?? 'application/octet-stream');
    } catch { send(404, 'No encontrado', 'text/plain'); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  origin = `http://127.0.0.1:${server.address().port}`;
  return { origin, state, close: () => { server.closeAllConnections(); server.close(); } };
}
