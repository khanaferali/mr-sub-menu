import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createStore } from './store.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.ADMIN_PORT || 4323);
const origin = `http://127.0.0.1:${port}`;
const store = createStore(root);
let saving = false;
const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const send = (status, value, type = 'application/json') => { res.writeHead(status, { 'Content-Type': type }); res.end(type === 'application/json' ? JSON.stringify(value) : value); };
  try {
    if (req.headers.host !== `127.0.0.1:${port}` || (req.headers.origin && req.headers.origin !== origin) || (req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site']))) return send(403, {error:'Local access only.'});
    const url = new URL(req.url, origin);
    if (req.method === 'GET' && url.pathname === '/api/catalog') return send(200, await store.read());
    if (req.method === 'GET' && url.pathname === '/api/images') return send(200, (await readdir(path.join(root,'public/images'))).filter(n=>/\.(webp|png|jpe?g|gif|avif)$/i.test(n)).map(n=>'/images/'+n));
    if (req.method === 'PUT' && url.pathname === '/api/catalog') {
      if (req.headers.origin !== origin || req.headers['content-type'] !== 'application/json') return send(403,{error:'Invalid save request.'});
      let body = ''; for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body)>2000000) return send(413,{error:'Menu is too large.'}); }
      const data = JSON.parse(body);
      if (saving) return send(409,{error:'A save is in progress. Please try again.'});
      saving = true;
      try { return send(200, await store.save(data.catalog, data.revision)); } finally { saving = false; }
    }
    const files = { '/admin/':'index.html', '/admin':'index.html', '/admin/app.js':'app.js', '/admin/style.css':'style.css' };
    if (req.method === 'GET' && files[url.pathname]) {
      const file = files[url.pathname];
      return send(200, await readFile(path.join(root,'admin',file)), file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');
    }
    if (req.method === 'GET' && /^\/images\/[a-zA-Z0-9._-]+$/.test(url.pathname) && !url.pathname.includes('..')) {
      const ext=path.extname(url.pathname).toLowerCase(); const types={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.avif':'image/avif'};
      if(types[ext]) return send(200,await readFile(path.join(root,'public',url.pathname)),types[ext]);
    }
    send(404,{error:'Not found.'});
  } catch(error) { send(error.status || (error.code==='ENOENT'?404:400), {error:error.code==='ENOENT'?'Not found.':error.message}); }
});
server.listen(port,'127.0.0.1',()=>console.log(`Mr. Sub local administration: ${origin}/admin/\nKeep this terminal open. This service is not part of the public build.`));
server.on('error',error=>{ console.error(error.message); process.exitCode=1; });
