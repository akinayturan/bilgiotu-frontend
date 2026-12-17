import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SiteShell from '@/components/SiteShell';
import CommentThread from '@/components/CommentThread';
import PostArchiveView from '@/views/PostArchiveView';
import { allPosts, commentsByPostId } from '@/lib/api';
import { buildCommentTree } from '@/lib/comments';
import type { PostDto } from '@/lib/types';
import { canonicalUrl, featuredImageUrl, formatDate, renderContent, seoFor } from '@/lib/seo';
import { SITE_NAME, SITE_URL } from '@/lib/config';
import {
  metadataForRoute,
  resolveRoute,
  staticRouteParams,
} from '@/lib/routes';

export const dynamicParams = false;

interface RouteProps {
  params: Promise<{ slug: string[] }>;
}

export async function generateStaticParams() {
  return staticRouteParams();
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const route = await resolveRoute(slug);
  if (!route) return {};
  return metadataForRoute(route);
}

export default async function CatchAllPage({ params }: RouteProps) {
  const { slug } = await params;
  const route = await resolveRoute(slug);
  if (!route) notFound();

  if (route.kind !== 'content') {
    return <PostArchiveView route={route} />;
  }

  const { type, data } = route.entry;
  const isPost = type === 'post';
  const post = isPost ? (data as PostDto) : null;

  const seo = seoFor(data);
  const title = seo.title ?? data.titleTr ?? data.slug;
  const fallbackDescription = isPost ? (post?.subtitleTr ?? '') : '';
  const description = seo.description ?? fallbackDescription ?? null;
  const image = featuredImageUrl(data);
  const canonical = canonicalUrl(`/${data.slug}/`);
  const url = `/${data.slug}/`;

  const jsonLd = isPost
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: title,
        description: description ?? undefined,
        inLanguage: 'tr',
        datePublished: data.publishedAt ?? undefined,
        dateModified: data.updatedAt ?? undefined,
        image: image ?? undefined,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      }
    : null;

  const bodyHtml = renderContent(data.contentTr);

  // Approved comments are post-only; the API strips HTML and hides contact data.
  const comments = isPost ? (await commentsByPostId()).get(data.id) ?? [] : [];
  const commentTree = buildCommentTree(comments);
  const wasUpdated =
    !!data.updatedAt &&
    !!data.publishedAt &&
    new Date(data.updatedAt).getTime() - new Date(data.publishedAt).getTime() > 86_400_000;
  const modifiedLabel = wasUpdated ? formatDate(data.updatedAt) : '';

  // Single posts carry previous/next navigation in the theme (.mb_singlepost_nav):
  // "previous" is the older post, "next" the newer one (API order is newest first).
  const all = await allPosts();
  const index = all.findIndex((item) => item.id === data.id);
  const newer = index > 0 ? all[index - 1] : null;
  const older = index >= 0 && index < all.length - 1 ? all[index + 1] : null;

  const classes = [
    'posts-entry',
    'fbox',
    `post-${data.id}`,
    isPost ? 'post' : 'page',
    isPost ? 'type-post' : 'type-page',
    'status-publish',
    'format-standard',
    image ? 'has-post-thumbnail' : null,
    'hentry',
    ...(post?.categories.map((category) => `category-${category.slug}`) ?? []),
    ...(post?.tags.map((tag) => `tag-${tag.slug}`) ?? []),
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <SiteShell
      bodyClass={isPost ? 'single single-post single-format-standard' : 'page'}
      currentPath={url}
    >
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <article id={`post-${data.id}`} className={classes}>
        {image && (
          <div className="featured-thumbnail">
            {isPost ? (
              <a href={url} rel="bookmark">
                <img src={image} alt={data.titleTr ?? ''} fetchPriority="high" decoding="async" />
              </a>
            ) : (
              <img src={image} alt={data.titleTr ?? ''} fetchPriority="high" decoding="async" />
            )}
          </div>
        )}

        <header className="entry-header">
          <h1 className="entry-title">{data.titleTr ?? data.slug}</h1>
          {isPost && data.publishedAt && (
            <div className="entry-meta">
              <div className="blog-data-wrapper">
                <div className="post-data-divider"></div>
                <div className="post-data-positioning">
                  <div className="post-data-text">
                    <span className="posted-on">
                      <a href={url} rel="bookmark">
                        <time
                          className={`entry-date published${wasUpdated ? '' : ' updated'}`}
                          dateTime={data.publishedAt}
                        >
                          {formatDate(data.publishedAt)}
                        </time>
                      </a>
                    </span>
                    {modifiedLabel && (
                      <span className="updated-note">
                        {' '}— güncelleme{' '}
                        <time className="updated" dateTime={data.updatedAt ?? undefined}>
                          {modifiedLabel}
                        </time>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </header>

        {post?.subtitleTr && <p className="lead">{post.subtitleTr}</p>}

        <div className="entry-content" dangerouslySetInnerHTML={{ __html: bodyHtml }} />

        {isPost && post!.tags.length > 0 && (
          <footer className="entry-footer">
            <span className="tags-links">
              {post!.tags.map((tag) => (
                <a key={tag.id} rel="tag" href={`/etiket/${tag.slug}/`}>
                  #{tag.name}
                </a>
              ))}
            </span>
          </footer>
        )}
      </article>

      {isPost && comments.length > 0 && (
        <section id="comments" className="comments-area">
          <h2 className="comments-title">Yorumlar ({comments.length})</h2>
          <CommentThread nodes={commentTree} />
        </section>
      )}

      {isPost && (older || newer) && (
        <div className="mb_singlepost_nav">
          <nav className="navigation post-navigation" aria-label="Yazılar">
            <h2 className="screen-reader-text">Yazı gezinmesi</h2>
            <div className="nav-links">
              {older && (
                <div className="nav-previous">
                  <a href={`/${older.slug}/`} rel="prev">
                    ← {older.titleTr ?? older.slug}
                  </a>
                </div>
              )}
              {newer && (
                <div className="nav-next">
                  <a href={`/${newer.slug}/`} rel="next">
                    {newer.titleTr ?? newer.slug} →
                  </a>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}

      <script dangerouslySetInnerHTML={{ __html: GIST_SCRIPT }} />
    </SiteShell>
  );
}

/**
 * Gist embeds: vanilla port of the live site's /_/gist.js (which required
 * jQuery). Replaces <div data-gist="id" [data-gist-file="file"]> with the
 * GitHub gist markup fetched over JSONP, one stylesheet per gist.
 */
const GIST_SCRIPT = `
  (function () {
    var gistTargets = Array.from(document.querySelectorAll('div[data-gist]'));
    if (gistTargets.length === 0) return;

    var groups = new Map();
    gistTargets.forEach(function (target) {
      var id = target.dataset.gist;
      if (!id) return;
      target.classList.add('loading');
      var list = groups.get(id) || [];
      list.push(target);
      groups.set(id, list);
    });

    var stylesheets = new Set();
    function loadStylesheet(href) {
      if (stylesheets.has(href)) return;
      stylesheets.add(href);
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }

    function parse(html) {
      var template = document.createElement('template');
      template.innerHTML = html.trim();
      return template.content.firstElementChild;
    }

    var counter = 0;
    groups.forEach(function (targets, id) {
      var callback = '__bilgiotuGist' + (++counter);
      window[callback] = function (data) {
        delete window[callback];
        if (data.stylesheet) loadStylesheet(data.stylesheet);
        targets.forEach(function (target) {
          var wanted = target.dataset.gistFile;
          var outer = null;
          if (wanted && data.div) {
            var source = parse(data.div);
            var shell = parse(data.div);
            var index = data.files ? data.files.indexOf(wanted) : -1;
            var fileNode = index >= 0 && source ? source.querySelectorAll('.gist-file')[index] : null;
            if (shell) {
              shell.innerHTML = '';
              if (fileNode) {
                var wrapper = document.createElement('div');
                wrapper.className = 'gist-file';
                wrapper.innerHTML = fileNode.innerHTML;
                shell.appendChild(wrapper);
              }
              outer = shell;
            }
          } else if (data.div) {
            outer = parse(data.div);
          }
          if (outer) target.replaceWith(outer);
          else target.classList.remove('loading');
        });
      };
      var script = document.createElement('script');
      script.src = 'https://gist.github.com/' + encodeURIComponent(id) + '.json?callback=' + callback;
      script.async = true;
      document.body.appendChild(script);
    });
  })();
`;
