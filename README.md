# Bilgiotu Next.js Frontend

A static frontend for [Bilgiotu](https://bilgiotu.com), built with Next.js (App Router, static export) and TypeScript and served by Nginx. This is a port of the Astro frontend in `../web`: it renders the same MinimalistBlogger v10.2 theme, markup, CSS, sidebar widgets, comments, feeds, and URLs.

The build fetches published content from AutoPress through `GET /api/sites/bilgiotu/...` and renders it to static HTML in `out/`. Only the search page calls the API from the browser.

## What this project does

- Generates the public Bilgiotu site at build time: homepage, posts, static pages, category and tag archives, pagination, search, and a 404 page.
- Fetches all content from the AutoPress site API during the build and exports plain HTML, CSS, JavaScript, and assets to `out/`. No Next.js server is needed at runtime; Nginx serves the exported files.
- Reproduces the live WordPress MinimalistBlogger v10.2 theme: black/white design, logo and title layout, mobile drawer menu, category dropdown, blog list cards, and pagination.
- Renders the sidebar's nine widgets in the live order: Son Yazılar, Kategoriler, Yorumlar, Sub Network Solutions, Referans Linkleri, Eski Pano RSS, other links, the AdSense/sub.fyi block, and the YASAL UYARI notice.
- Displays approved comments on post pages as a reply tree (plain text, HTML-escaped, no comment submission).
- Produces SEO output: canonical URLs, robots/noindex tags, Open Graph and Twitter cards, JSON-LD `Article` for posts, `sitemap.xml`, `rss.xml`, `robots.txt`, and `404.html`.
- Keeps the live site's GA4 property (`G-93FJXX010X`), ad/tool snippets, and GitHub Gist embeds.
- Fails the build loudly when the API is unavailable, the site key is invalid, or there are no published posts, so a working deployment is never replaced with empty content.

## Content flow

```mermaid
flowchart LR
    API["AutoPress Public API<br/>/api/sites/bilgiotu/..."] -->|"build time"| Build["Next.js static build<br/>(generateStaticParams + RSC)"]
    Build --> Out["out/<br/>HTML/CSS/JS"]
    Out --> Nginx[Nginx]
    Browser[Browser] --> Nginx
    Browser -->|"/arama/ only"| API
```

At build start, `src/lib/api.ts` fetches all posts, pages, categories, tags, and comments. Those collections are cached at module level for the lifetime of the build process, so each collection is requested once per process. Pages and outputs such as `sitemap.xml` and `rss.xml` are generated from that data.

## Features

| Area | Behavior |
| --- | --- |
| Homepage | Latest 15 posts with pagination (`/sayfa/N/`). |
| Posts and pages | Root-level `/<slug>/` URLs (WordPress permalink convention, trailing slash preserved). |
| Archives | `/kategori/<slug>/`, `/etiket/<slug>/`, and their `.../sayfa/N/` paginated pages. |
| Comments | Approved comments on post pages with nested replies up to a depth limit; the API never exposes email/IP data. |
| Search | `/arama/` runs client-side, reads the `?q=` parameter, and calls the API search endpoint. |
| Sidebar | All nine live widgets in the original order, with the same editorial link lists and legal text. |
| Feeds | `/rss.xml` (latest 100 posts), `/sitemap.xml` (excludes noindex content and tag archives), `/robots.txt`. |
| 404 | Static `404.html`; Next.js adds its own `noindex` robots tag. |
| Theme assets | `minimalistblogger.css`, `global.css`, Font Awesome 4.7, logo and favicons. |
| Analytics/scripts | GA4 `G-93FJXX010X`, Google AdSense, the sub.fyi link-exchange snippet, and the Gist JSONP loader. |

## Architecture and project structure

```
bilgiotu/nextjs/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx              # <html>/<head>/<body>, CSS, fonts, icons, GA4
│  │  ├─ page.tsx                # homepage (/)
│  │  ├─ [...slug]/page.tsx      # all dynamic URLs: content and archives
│  │  ├─ arama/page.tsx          # client-side search page
│  │  ├─ not-found.tsx           # 404.html
│  │  ├─ robots.txt/route.ts     # /robots.txt
│  │  ├─ rss.xml/route.ts        # /rss.xml
│  │  └─ sitemap.xml/route.ts    # /sitemap.xml
│  ├─ components/
│  │  ├─ SiteShell.tsx           # MinimalistBlogger chrome: header, menu, sidebar, footer
│  │  ├─ Sidebar.tsx             # the nine sidebar widgets
│  │  ├─ PostCard.tsx            # blog list card
│  │  ├─ Pagination.tsx          # pagination markup
│  │  ├─ CommentThread.tsx       # threaded comments
│  │  └─ SearchClient.tsx        # search UI (client component)
│  ├─ views/
│  │  └─ PostArchiveView.tsx     # archive/category/tag listing pages
│  ├─ lib/
│  │  ├─ config.ts               # environment variables, menu, site constants
│  │  ├─ api.ts                  # AutoPress API client and build-scoped caches
│  │  ├─ http.ts                 # uncached GET over Node http/https
│  │  ├─ routes.ts               # dynamic URL generation, resolution, and metadata
│  │  ├─ metadata.ts             # per-page Metadata helper
│  │  ├─ seo.ts                  # HTML sanitizing, media URLs, dates, canonical, XML
│  │  ├─ comments.ts             # comment tree and HTML escaping
│  │  ├─ eskipano-feed.ts        # Eski Pano RSS widget (build time, failure-tolerant)
│  │  └─ types.ts                # API DTO types
│  └─ styles/
│     ├─ minimalistblogger.css   # theme stylesheet (minified, recovered from the live site)
│     └─ global.css              # port-specific tweaks
├─ public/                       # logo.png, favicons, tema/css/font-awesome.min.css and fonts
├─ scripts/test-build.mjs        # fixture-API build test
├─ next.config.ts                # output: 'export', trailingSlash: true
├─ package.json
└─ README.md
```

### Design decisions

- **One dynamic catch-all:** Next.js static export rejects dynamic route files whose `generateStaticParams()` returns an empty array (for example when a site has no tags, `/etiket/[slug]` would fail the build). All `/sayfa`, `/kategori`, `/etiket`, and content URLs are therefore handled by `src/app/[...slug]/page.tsx`, with paths produced and resolved by `src/lib/routes.ts`. The Astro URL scheme is preserved exactly.
- **Uncached Node HTTP client:** Next.js's patched global `fetch` persists responses in the Data Cache and can serve stale content on later builds. Bilgiotu must read fresh content on every build and fail when the API is down, so `src/lib/http.ts` uses Node's `http`/`https` modules directly. Builds remain fresh even without clearing `.next/`, and an unavailable API fails the build.
- **Theme classes on `#page`:** WordPress placed template classes such as `single`, `page`, `archive`, and `error404` on `<body>`. The theme CSS uses them only as ancestor selectors, so the Next port places them on `#page` via `SiteShell`. Each page can pick its own template class while the same CSS keeps working.
- **Static navigation with minimal client JavaScript:** Links are plain `<a>` elements to preserve the theme markup and per-page script behavior. The mobile drawer, sidebar category dropdown, search, and Gist embeds are the only interactive pieces.
- **Root layout head:** Theme CSS is imported in the root layout. Fonts, Font Awesome, icons, the RSS alternate link, and GA4 are in the root layout head; per-page metadata (title, description, canonical, robots, Open Graph, Twitter) is generated with the Next Metadata API.
- **404 robots tag:** Next.js adds its own `noindex` robots tag to the 404 page, so the port does not also set `noindex,follow` there.

## Requirements

- Node.js 20.9+ and npm
- A running AutoPress API with a registered `bilgiotu` site and imported content. See `../web/README.md` for site registration and import.

## Environment variables

See `.env.example`.

| Variable | When used | Purpose |
| --- | --- | --- |
| `BILGIOTU_API_ORIGIN` | Build | Content API origin, such as `http://127.0.0.1:5099`. |
| `BILGIOTU_SITE_KEY` | Build | AutoPress site key (`bilgiotu`). An invalid key returns HTTP 404. |
| `PUBLIC_SITE_URL` | Build | Canonical site origin, `https://bilgiotu.com`. |
| `PUBLIC_MEDIA_ORIGIN` | Build | Origin serving `/wp-content/uploads` and `/uploads`. Leave empty to serve media from the site origin through Nginx. |
| `PUBLIC_API_ORIGIN` | Build | Public API origin used by the search page (passed to the browser component at build time). |
| `NEXT_PUBLIC_API_ORIGIN` | Build | Optional Next.js-convention override for the browser search origin. |

## Local build

```sh
npm install

# 1) Start the AutoPress API against a disposable database (see ../web/README.md)
# 2) Build:
BILGIOTU_API_ORIGIN=http://127.0.0.1:5099 \
BILGIOTU_SITE_KEY=bilgiotu \
PUBLIC_SITE_URL=https://bilgiotu.com \
PUBLIC_API_ORIGIN=http://127.0.0.1:5099 \
npm run build
# Output: out/ (about 2,500 pages/paths including articles, pages, category and tag
# archives, pagination, sitemap.xml, rss.xml, robots.txt, and 404.html, plus
# hashed assets under /_next/static/)
```

For development against a local API use `npm run dev`.

The build exits with status 1 if the API is unavailable, the site key is invalid, or there are no published posts. It produces no partial site.

## Test

`npm test` builds against a local fixture API and checks representative routes, canonical URLs, comments, feeds, sitemap exclusions, robots, the 404 page, and build failure when content is unavailable. It deletes `.next/` and `out/` before each build so the unavailable-API check cannot pass from cache.

## Routes

| URL scheme | Handler |
| --- | --- |
| `/` | `src/app/page.tsx` |
| `/sayfa/[page]/` | `src/app/[...slug]/page.tsx` via `src/lib/routes.ts` + `src/views/PostArchiveView.tsx` |
| `/[slug]/` (posts and pages), `/kategori/[slug]/`, `/kategori/[slug]/sayfa/[page]/`, `/etiket/[slug]/`, `/etiket/[slug]/sayfa/[page]/` | `src/app/[...slug]/page.tsx` via `src/lib/routes.ts` |
| `/arama/` | `src/app/arama/page.tsx` |
| `/404.html` | `src/app/not-found.tsx` |
| `/robots.txt` | `src/app/robots.txt/route.ts` |
| `/rss.xml` | `src/app/rss.xml/route.ts` |
| `/sitemap.xml` | `src/app/sitemap.xml/route.ts` |

## Nginx deployment

Serve the contents of `out/` from the publication directory, exactly as with the Astro build in `../web`.

```nginx
server {
    listen 443 ssl http2;
    server_name bilgiotu.com;
    root /var/www/bilgiotu/published/current;  # atomic release target
    index index.html;

    # WordPress permalink convention with trailing slashes.
    location / {
        try_files $uri $uri/ =404;
    }
    error_page 404 /404.html;
    location = /404.html { internal; }

    # Legacy media paths.
    location /wp-content/uploads/ {
        proxy_pass https://legacy-bilgiotu.example;
        proxy_set_header Host legacy-bilgiotu.example;
        proxy_cache_valid 200 7d;
    }
    location /uploads/ {
        alias /srv/bilgiotu/uploads/;
        expires 30d;
    }

    # Legacy feed and sitemap URLs
    location = /feed       { return 301 /rss.xml; }
    location = /feed/      { return 301 /rss.xml; }
    location = /wp-sitemap.xml     { return 301 /sitemap.xml; }
    location = /sitemap_index.xml  { return 301 /sitemap.xml; }
}
```

Next.js writes hashed assets under `/_next/static/...`; include them when packaging the static output (`out/`).

## GitHub Actions releases

`.github/workflows/deploy.yml` runs `npm ci` and `npm test` on pull requests, `v*` tag pushes, and manual dispatches. A release tag must match the version in `package.json` (for example `v0.1.6`).

Deployment jobs run only when the repository variable `BILGIOTU_DEPLOY_ENABLED` is `true`. Configure these settings for the Next.js repository:

- Variables: `BILGIOTU_API_ORIGIN`, `BILGIOTU_PUBLIC_API_ORIGIN`, `BILGIOTU_DEPLOY_HOST`, `BILGIOTU_DEPLOY_USER`, and optional `BILGIOTU_PUBLIC_MEDIA_ORIGIN`.
- Production environment secrets: `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS`. The SSH key must be restricted to the `deploy-nextjs` command.
- Set `BILGIOTU_DEPLOY_ENABLED=true` to enable production deployment.

The release job packages the static `out/` export as `bilgiotu.tar.gz` (checking for `index.html`, `404.html`, `sitemap.xml`, `robots.txt`, `rss.xml`, and `_next/static/`) and sends it to the server-side installer over SSH. The release format matches the existing Astro deployment (`/home/autopress` staging, promotion to `/var/www/bilgiotu/published/releases`, active and previous version retention). The repository includes `scripts/install-release.sh`, `scripts/promote-release.sh`, and `scripts/prune-releases.sh`; confirm the server-side promote/prune helpers are installed as `/home/autopress/.ssh/bilgiotu-promote-release` and `/home/autopress/.ssh/bilgiotu-prune-releases` as described in `../web/README.md` before enabling deployment.

## Port notes

- Theme assets are copied from `../web`: `src/styles/minimalistblogger.css`, `src/styles/global.css`, and `public/` (logo, favicons, Font Awesome 4.7 in `public/tema/`).
- Production uses the static Next.js export. The immediately preceding Astro release is available for rollback during the transition.
- Navigation uses plain `<a>` elements; the mobile drawer and sidebar category dropdown are handled by the inline script in `SiteShell`. Gist embeds use the same vanilla JSONP loader on content pages.
- Search is a client component (`SearchClient`) that reads the initial `?q=` query on mount and calls the same API endpoint as the Astro version.

## Known content gaps

The content gaps are the same as the Astro frontend: see `../web/README.md` for the media, Open Graph image, `baskent` noindex, attachment-page, and guestbook-comment notes. This port keeps the same behavior.

## Related documentation

- `../web/README.md` — Astro frontend, site registration/import, and content notes.
- `../../BACKEND-SETUP.md` — AutoPress backend setup and Bilgiotu site registration.
