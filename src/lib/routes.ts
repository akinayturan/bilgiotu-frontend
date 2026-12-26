import type { Metadata } from 'next';
import { allPosts, categoryList, fetchPosts, pages, tagList } from './api';
import { PER_PAGE, SITE_NAME } from './config';
import { canonicalUrl, featuredImageUrl, seoFor } from './seo';
import { pageMetadata } from './metadata';
import type {
  PageDto,
  Pagination,
  PostDto,
  PublicCategoryDto,
  PublicTagDto,
} from './types';

export type ContentEntry =
  | { type: 'page'; data: PageDto }
  | { type: 'post'; data: PostDto };

export type ListRoute =
  | { kind: 'archive'; page: number; all: PostDto[]; posts: PostDto[]; pageCount: number }
  | { kind: 'category'; category: PublicCategoryDto; page: number; result: Pagination<PostDto> }
  | { kind: 'tag'; tag: PublicTagDto; page: number; result: Pagination<PostDto> };

export type ResolvedRoute = ListRoute | { kind: 'content'; entry: ContentEntry };

function parsePage(segment: string): number | null {
  if (!/^\d+$/.test(segment)) return null;
  const value = Number(segment);
  return Number.isSafeInteger(value) ? value : null;
}

export async function resolveRoute(segments: string[]): Promise<ResolvedRoute | null> {
  // /sayfa/N/
  if (segments[0] === 'sayfa' && segments.length === 2) {
    const page = parsePage(segments[1]);
    if (page === null || page < 2) return null;
    const all = await allPosts();
    const pageCount = Math.ceil(all.length / PER_PAGE);
    if (page > pageCount) return null;
    return {
      kind: 'archive',
      page,
      all,
      posts: all.slice((page - 1) * PER_PAGE, page * PER_PAGE),
      pageCount,
    };
  }

  // /kategori/[slug]/ and /kategori/[slug]/sayfa/N/
  if (
    segments[0] === 'kategori' &&
    (segments.length === 2 || (segments.length === 4 && segments[2] === 'sayfa'))
  ) {
    const slug = segments[1];
    let page = 1;
    if (segments.length === 4) {
      const parsed = parsePage(segments[3]);
      if (parsed === null || parsed < 2) return null;
      page = parsed;
    }
    const category = (await categoryList()).find((item) => item.slug === slug);
    if (!category || category.publishedPostCount <= 0) return null;
    const pageCount = Math.ceil(category.publishedPostCount / PER_PAGE);
    if (page > pageCount) return null;
    const result = await fetchPosts({ category: category.slug, itemPerPage: PER_PAGE, page });
    return { kind: 'category', category, page, result };
  }

  // /etiket/[slug]/ and /etiket/[slug]/sayfa/N/
  if (
    segments[0] === 'etiket' &&
    (segments.length === 2 || (segments.length === 4 && segments[2] === 'sayfa'))
  ) {
    const slug = segments[1];
    let page = 1;
    if (segments.length === 4) {
      const parsed = parsePage(segments[3]);
      if (parsed === null || parsed < 2) return null;
      page = parsed;
    }
    const tag = (await tagList()).find((item) => item.slug === slug);
    if (!tag || tag.publishedPostCount <= 0) return null;
    const pageCount = Math.ceil(tag.publishedPostCount / PER_PAGE);
    if (page > pageCount) return null;
    const result = await fetchPosts({ tag: tag.slug, itemPerPage: PER_PAGE, page });
    return { kind: 'tag', tag, page, result };
  }

  // /[slug]/ — posts and pages.
  const slug = segments.join('/');
  const [pageItems, postItems] = await Promise.all([pages(), allPosts()]);
  const pageData = pageItems.find((item) => item.slug === slug);
  if (pageData) return { kind: 'content', entry: { type: 'page', data: pageData } };
  const postData = postItems.find((item) => item.slug === slug);
  if (postData) return { kind: 'content', entry: { type: 'post', data: postData } };
  return null;
}

export function metadataForRoute(route: ResolvedRoute): Metadata {
  if (route.kind === 'archive') {
    return pageMetadata({
      title: `Sayfa ${route.page} — ${SITE_NAME}`,
      description: `Bilgi Otu yazı arşivi, ${route.page}. sayfa.`,
      canonical: canonicalUrl(`/sayfa/${route.page}/`),
    });
  }

  if (route.kind === 'category') {
    const title = route.category.titleTr ?? route.category.slug;
    if (route.page > 1) {
      return pageMetadata({
        title: `${title} — Sayfa ${route.page} — ${SITE_NAME}`,
        description: `${title} kategorisi yazı arşivi, ${route.page}. sayfa.`,
        canonical: canonicalUrl(`/kategori/${route.category.slug}/sayfa/${route.page}/`),
      });
    }
    return pageMetadata({
      title: `${title} Yazıları — ${SITE_NAME}`,
      description:
        route.category.description ??
        `${title} kategorisinde ${route.category.publishedPostCount} yazı yayımlandı.`,
      canonical: canonicalUrl(`/kategori/${route.category.slug}/`),
    });
  }

  if (route.kind === 'tag') {
    if (route.page > 1) {
      return pageMetadata({
        title: `#${route.tag.name} — Sayfa ${route.page} — ${SITE_NAME}`,
        description: `#${route.tag.name} etiketli yazılar, ${route.page}. sayfa.`,
        canonical: canonicalUrl(`/etiket/${route.tag.slug}/sayfa/${route.page}/`),
        robots: 'noindex,follow',
      });
    }
    return pageMetadata({
      title: `#${route.tag.name} Etiketli Yazılar — ${SITE_NAME}`,
      description: `#${route.tag.name} etiketiyle yayımlanan ${route.tag.publishedPostCount} yazı.`,
      canonical: canonicalUrl(`/etiket/${route.tag.slug}/`),
      robots: 'noindex,follow',
    });
  }

  const { type, data } = route.entry;
  const isPost = type === 'post';
  const post = isPost ? (data as PostDto) : null;
  const seo = seoFor(data);
  const title = seo.title ?? data.titleTr ?? data.slug;
  const fallbackDescription = isPost ? (post?.subtitleTr ?? '') : '';
  const description = seo.description ?? fallbackDescription ?? null;
  const image = featuredImageUrl(data);

  return pageMetadata({
    title: `${title} — ${SITE_NAME}`,
    description,
    canonical: canonicalUrl(`/${data.slug}/`),
    robots: seo.robots,
    ogImage: image,
    ogType: isPost ? 'article' : 'website',
  });
}
