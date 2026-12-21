import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const dir = path.join(os.homedir(), 'Desktop', 'bryan', 'release-tests');
http.createServer((req, res) => {
  const name = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
  if (!/^[A-Za-z0-9_.-]+\.(md|sql|txt)$/.test(name)) { res.writeHead(404); return res.end('not found'); }
  fs.readFile(path.join(dir, name), (e, b) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    res.end(b);
  });
}).listen(8099, '127.0.0.1');
