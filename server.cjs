const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');

const root = __dirname;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml'
};

const server = http.createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.resolve(root, relative);
  const assetsRoot = path.join(root, 'assets') + path.sep;
  const publicFiles = new Set(['index.html', 'calendar.css', 'calendar.js']);
  if (!(publicFiles.has(relative) && file === path.join(root, relative)) &&
      !(relative.startsWith('assets/') && file.startsWith(assetsRoot))) {
    response.writeHead(403).end(); return;
  }
  fs.readFile(file, (error, content) => {
    if (error) { response.writeHead(404).end(); return; }
    response.writeHead(200, {
      'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    response.end(content);
  });
});

const port = 41983;
server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.log('이미 실행 중인 할 일 앱을 엽니다.');
  openBrowser();
});

function openBrowser() {
  if (process.env.HARU_NO_BROWSER === '1') return;
  // Open the same file URL used by the original app so its browser data can move once.
  const address = `${pathToFileURL(path.join(root, 'index.html')).href}#migrate`;
  if (process.platform !== 'win32') return;
  const opener = spawn('powershell.exe', ['-NoProfile', '-Command', 'Start-Process', address], {
    windowsHide: true, detached: true, stdio: 'ignore'
  });
  opener.unref();
}

server.listen(port, '127.0.0.1', () => {
  const address = `http://127.0.0.1:${server.address().port}/`;
  console.log(`할 일 앱이 열렸습니다. ${address}`);
  console.log('앱을 마치면 이 창을 닫아주세요.');
  openBrowser();
});
