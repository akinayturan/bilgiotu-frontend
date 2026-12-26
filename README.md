# Bilgiotu Next.js Frontend

Bilgiotu uses the Next.js App Router and TypeScript with the MinimalistBlogger theme. Nginx forwards requests to the standalone server.

## Content flow

The server reads the public AutoPress site API under `/api/sites/bilgiotu/`. New slugs work without a build. Shared reads expire after ten seconds for posts, categories, tags and comments, one minute for pages and five minutes for the optional Eski Pano widget. Failed API requests can retry on the next render. Only search calls the public API from the browser.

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
| 404 | Themed error page; Next.js adds its own `noindex` robots tag. |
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
│  │  ├─ api.ts                  # AutoPress API client and runtime snapshots
│  │  ├─ http.ts                 # uncached GET over Node http/https
│  │  ├─ routes.ts               # dynamic URL generation, resolution, and metadata
│  │  ├─ metadata.ts             # per-page Metadata helper
│  │  ├─ seo.ts                  # HTML sanitizing, media URLs, dates, canonical, XML
│  │  ├─ comments.ts             # comment tree and HTML escaping
│  │  ├─ eskipano-feed.ts        # Eski Pano RSS widget (optional)
│  │  └─ types.ts                # API DTO types
│  └─ styles/
│     ├─ minimalistblogger.css   # theme stylesheet (minified, recovered from the live site)
│     └─ global.css              # port-specific tweaks
├─ public/                       # logo.png, favicons, tema/css/font-awesome.min.css and fonts
├─ scripts/test-build.mjs        # fixture-API build test
├─ next.config.ts                # output: 'standalone', trailingSlash: true
├─ package.json
└─ README.md
```

### Design decisions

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
| `BILGIOTU_API_ORIGIN` | Runtime | Content API origin, such as `http://127.0.0.1:5099`. |
| `BILGIOTU_SITE_KEY` | Runtime | AutoPress site key (`bilgiotu`). An invalid key returns HTTP 404. |
| `PUBLIC_SITE_URL` | Runtime | Canonical site origin, `https://bilgiotu.com`. |
| `PUBLIC_MEDIA_ORIGIN` | Runtime | Origin serving `/wp-content/uploads` and `/uploads`. Leave empty to serve media from the site origin through Nginx. |
| `PUBLIC_API_ORIGIN` | Runtime | Public API origin used by the search page (passed to the browser component at request time). |
| `NEXT_PUBLIC_API_ORIGIN` | Build | Optional Next.js-convention override for the browser search origin. |

## Development and tests

Run `npm ci`, copy `.env.example` to `.env.local` and run `npm run dev` with the local API. Run `npm test` to build and launch a standalone server against a fixture API and verify that a new post appears after startup without rebuilding.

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

## Deployment

A version tag matching package.json runs tests, builds the standalone application with Node 26 and packages the runtime, public assets and static chunks. Deployment requires BILGIOTU_DEPLOY_ENABLED and the existing restricted deploy-nextjs SSH command. Install scripts/install-release.sh as the command's installer and scripts/bilgiotu.service as a systemd user unit with lingering enabled. The installer switches the runtime symlink, checks the homepage and restores the prior runtime on failure. Keep the latest two runtime releases.

Nginx proxies the site to 127.0.0.1:7443. Preserve the search and uploads locations and feed redirects. The server uses BILGIOTU_API_SOCKET for local AutoPress requests. Content publication needs no release workflow.

## Port notes

- Theme assets are copied from `../web`: `src/styles/minimalistblogger.css`, `src/styles/global.css`, and `public/` (logo, favicons, Font Awesome 4.7 in `public/tema/`).
- Navigation uses plain `<a>` elements; the mobile drawer and sidebar category dropdown are handled by the inline script in `SiteShell`. Gist embeds use the same vanilla JSONP loader on content pages.
- Search is a client component (`SearchClient`) that reads the initial `?q=` query on mount and calls the same API endpoint as the Astro version.

## Known content gaps

The content gaps are the same as the Astro frontend: see `../web/README.md` for the media, Open Graph image, `baskent` noindex, attachment-page, and guestbook-comment notes. This port keeps the same behavior.

## Related documentation

- `../web/README.md` — Astro frontend, site registration/import, and content notes.
- `../../BACKEND-SETUP.md` — AutoPress backend setup and Bilgiotu site registration.
