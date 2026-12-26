import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cp } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';

const category = { id: 1, slug: 'teknoloji', titleTr: 'Teknoloji', publishedPostCount: 1 };
const post = {
  id: 1,
  websiteId: 2,
  slug: 'eski-yazi',
  titleTr: 'Örnek yazı',
  contentTr: '<p>Örnek yazı içeriği</p>',
  status: 1,
  publishedAt: '2020-01-01T00:00:00Z',
  createdAt: '2020-01-01T00:00:00Z',
  seoMetadata: [],
  categories: [category],
  tags: [],
};
const page = {
  ...post,
  id: 2,
  slug: 'baskent',
  titleTr: 'Başkent',
  seoMetadata: [{ id: 1, languageCode: 'tr', robots: 'noindex,follow' }],
};
const paginate = (data) => ({ data, currentPage: 1, pageCount: 1, itemCount: data.length });
// The public comments contract already serves plain text (the API strips HTML).
const comment = {
  id: 101,
  postId: 1,
  postSlug: 'eski-yazi',
  parentCommentId: null,
  authorName: 'Ahmet',
  content: 'Harika yazı!\nİkinci satır, 1 < 2 & 3 > 2',
  publishedAt: '2020-02-01T10:00:00Z',
};
const reply = {
  id: 102,
  postId: 1,
  postSlug: 'eski-yazi',
  parentCommentId: 101,
  authorName: 'Ayşe',
  content: 'Katılıyorum.',
  publishedAt: '2020-02-02T10:00:00Z',
};
const posts = [post];
let available = true;
const api = createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const data = {
    '/api/sites/bilgiotu/posts': paginate(posts),
    '/api/sites/bilgiotu/pages': paginate([page]),
    '/api/sites/bilgiotu/pages/by': page,
    '/api/sites/bilgiotu/categories': [category],
    '/api/sites/bilgiotu/tags': [],
    '/api/sites/bilgiotu/comments': paginate([comment, reply]),
  }[path];

  response.writeHead(available && data ? 200 : 404, { 'content-type': 'application/json' });
  response.end(JSON.stringify(available ? data ?? null : null));
});

const projectRoot = process.cwd();
const output = join(projectRoot, '.next', 'standalone');
let server;
api.listen(0, '127.0.0.1');

try {
  await once(api, 'listening');
  const origin = `http://127.0.0.1:${api.address().port}`;
  const env = {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: '1',
    BILGIOTU_API_ORIGIN: origin,
    BILGIOTU_SITE_KEY: 'bilgiotu',
    PUBLIC_API_ORIGIN: origin,
    PUBLIC_SITE_URL: 'https://bilgiotu.com',
  };
  available = false;
  const build = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'build'], { env, stdio: 'inherit' });
  assert.equal((await once(build, 'exit'))[0], 0);
  await cp('.next/static', join(output, '.next/static'), { recursive: true });
  await cp('public', join(output, 'public'), { recursive: true });
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  server = spawn(process.execPath, ['server.js'], {
    cwd: output, env: { ...env, HOSTNAME: '127.0.0.1', PORT: String(port) }, stdio: 'inherit',
  });
  const base = `http://127.0.0.1:${port}/`;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  for (let i = 0; i < 100; i++) {
    if (await fetch(base + 'robots.txt').catch(() => null)) break;
    await wait(100);
  }
  const read = async (file, status = 200) => {
    const res = await fetch(base + file.replace(/index.html$/, ''));
    assert.equal(res.status, status, file);
    return res.text();
  };
  available = true;
  assert.match(await read('index.html'), /eski-yazi/);
  const article = await read('eski-yazi/index.html');
  assert.match(article, /Örnek yazı içeriği/);
  assert.match(article, /rel="canonical" href="https:\/\/bilgiotu\.com\/eski-yazi\//);
  assert.match(article, /Yorumlar \((?:<!-- -->)?2(?:<!-- -->)?\)/);
  assert.match(article, /Harika yazı!<br \/>İkinci satır, 1 &lt; 2 &amp; 3 &gt; 2/);
  assert.match(article, /class="comment-replies"[\s\S]*Katılıyorum\./);
  assert.match(await read('baskent/index.html'), /noindex,follow/);
  assert.match(await read('kategori/teknoloji/index.html'), /eski-yazi/);
  const sitemap = await read('sitemap.xml');
  assert.match(sitemap, /eski-yazi/);
  assert.doesNotMatch(sitemap, /\/baskent\//);
  assert.match(await read('rss.xml'), /eski-yazi/);
  assert.match(await read('robots.txt'), /https:\/\/bilgiotu\.com\/sitemap\.xml/);
  assert.match(await read('yeni-yazi/', 404), /Sayfa bulunamadı/);
  assert.match(await read('arama/index.html'), /[Aa]ra/);

  posts.unshift({ ...post, id: 3, slug: 'yeni-yazi', titleTr: 'Yeni yazı' });
  await wait(10_500);
  for (const path of ['', 'yeni-yazi/', 'kategori/teknoloji/', 'rss.xml', 'sitemap.xml']) {
    assert.match(await read(path), /yeni-yazi/, path);
  }
  console.log('Standalone routes and post publication without a rebuild passed.');
} finally {
  server?.kill();
  api.close();
}
