import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import releasesHandler from './api/releases.js';
import contributionsHandler from './api/contributions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Resolve public origin for OpenGraph / Twitter / canonical / sitemap URLs (WhatsApp, Telegram, Instagram, Discord, Googlebot, etc.)
function getOrigin(req) {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!host) return '';
  const protoHeader = req.headers['x-forwarded-proto'];
  let proto = protoHeader ? String(protoHeader).split(',')[0].trim() : (req.protocol || 'http');
  if (!protoHeader && /\.(run\.app|vercel\.app)$/i.test(String(host))) {
    proto = 'https';
  }
  return `${proto}://${host}`;
}

function injectAbsoluteSeoUrls(html, req) {
  const origin = getOrigin(req);
  if (!origin) return html;
  const pagePath = req.path === '/addons' || req.path === '/addons/'
    ? '/addons/'
    : (req.path === '/privacy' || req.path === '/privacy/' ? '/privacy/' : '/');
  const fullUrl = `${origin}${pagePath}`;
  let out = html
    .replace('<!-- canonical -->', `<link rel="canonical" href="${fullUrl}" />\n    <meta property="og:url" content="${fullUrl}" />\n    <meta name="twitter:url" content="${fullUrl}" />`)
    .replace(/(property="og:image(?::secure_url)?" content=")(\/assets\/aistudio\/IMG_20261127_171102_016_808179e2\.jpg")/g, `$1${origin}$2`)
    .replace(/(name="twitter:image" content=")(\/assets\/aistudio\/IMG_20261127_171102_016_808179e2\.jpg")/g, `$1${origin}$2`)
    .replace(/(rel="image_src" href=")(\/assets\/aistudio\/IMG_20261127_171102_016_808179e2\.jpg")/g, `$1${origin}$2`)
    .replace(/"image": "\/assets\/aistudio\/IMG_20261127_171102_016_808179e2\.jpg"/g, `"image": "${origin}/assets/aistudio/IMG_20261127_171102_016_808179e2.jpg"`)
    .replace(/"screenshot": "\/assets\/aistudio\/IMG_20261127_171102_016_808179e2\.jpg"/g, `"screenshot": "${origin}/assets/aistudio/IMG_20261127_171102_016_808179e2.jpg"`);

  if (pagePath === '/') {
    out = out.replace(
      /("@type":\s*"WebSite",\s*"@id":\s*"https:\/\/github\.com\/prxshxnt-dev\/Swarr#website",\s*"url":\s*)"https:\/\/github\.com\/prxshxnt-dev\/Swarr"/,
      `$1"${origin}/"`
    );
  }
  return out;
}

// Dynamic robots.txt & sitemap.xml with absolute URLs
app.get('/robots.txt', (req, res) => {
  const origin = getOrigin(req);
  const raw = fs.readFileSync(path.join(__dirname, 'public', 'robots.txt'), 'utf8');
  const body = origin ? raw.replace(/Sitemap:\s*\/sitemap\.xml/i, `Sitemap: ${origin}/sitemap.xml`) : raw;
  res.status(200).type('text/plain').send(body);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = getOrigin(req);
  const raw = fs.readFileSync(path.join(__dirname, 'public', 'sitemap.xml'), 'utf8');
  const body = origin
    ? raw
        .replace(/<loc>(\/[^<]*)<\/loc>/g, `<loc>${origin}$1</loc>`)
        .replace(/<image:loc>(\/[^<]*)<\/image:loc>/g, `<image:loc>${origin}$1</image:loc>`)
    : raw;
  res.status(200).type('application/xml').send(body);
});

// API routes
app.get('/api/releases', (req, res) => releasesHandler(req, res));
app.get('/api/contributions', (req, res) => contributionsHandler(req, res));

// Serve static sub-pages (/addons/, /privacy/) with absolute OG tags
function serveSubpage(baseDir) {
  return (req, res, next) => {
    if (req.path === '/addons' || req.path === '/addons/') {
      const target = path.join(baseDir, 'addons', 'index.html');
      if (fs.existsSync(target)) {
        const html = injectAbsoluteSeoUrls(fs.readFileSync(target, 'utf8'), req);
        return res.status(200).type('html').send(html);
      }
    }
    if (req.path === '/privacy' || req.path === '/privacy/') {
      const target = path.join(baseDir, 'privacy', 'index.html');
      if (fs.existsSync(target)) {
        const html = injectAbsoluteSeoUrls(fs.readFileSync(target, 'utf8'), req);
        return res.status(200).type('html').send(html);
      }
    }
    next();
  };
}

if (isProd) {
  const distDir = path.join(__dirname, 'dist');
  app.use(serveSubpage(distDir));
  app.use(express.static(distDir, { index: false }));
  app.get('*', (req, res) => {
    const html = injectAbsoluteSeoUrls(fs.readFileSync(path.join(distDir, 'index.html'), 'utf8'), req);
    res.status(200).type('html').send(html);
  });
} else {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(serveSubpage(path.join(__dirname, 'public')));
  app.use(async (req, res, next) => {
    if (req.method === 'GET' && (req.path === '/' || req.path === '/index.html')) {
      try {
        const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, raw);
        return res.status(200).type('html').send(injectAbsoluteSeoUrls(transformed, req));
      } catch (err) {
        return next(err);
      }
    }
    next();
  });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Swarr server running at http://0.0.0.0:${PORT}`);
});
