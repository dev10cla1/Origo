const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;

app.disable('x-powered-by');

const noStore = {
  setHeaders(res) {
    res.setHeader('Cache-Control', 'no-store');
  },
};

app.use('/css', express.static(path.join(ROOT, 'css'), noStore));
app.use('/js', express.static(path.join(ROOT, 'js'), noStore));
app.use('/assets', express.static(path.join(ROOT, 'assets')));

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.type('application/manifest+json');
  res.sendFile(path.join(ROOT, 'manifest.webmanifest'));
});

/* In the dev preview server, replace any previously cached PWA service worker
   so live edits appear immediately without stale Cache-First responses. */
app.get('/sw.js', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.type('application/javascript');
  res.send(`self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k))))
      .then(()=>self.registration.unregister())
      .then(()=>self.clients.matchAll({type:'window'}))
      .then(cs=>cs.forEach(c=>c.navigate(c.url)))
  );
});`);
});

app.get(['/', '/index.html'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(ROOT, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Origo running at http://0.0.0.0:${PORT}`);
});
