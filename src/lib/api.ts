import { runtimeCache } from './runtime-cache';
import { API_ORIGIN, SITE_KEY } from './config';
import { httpGet, type HttpResponse } from './http';
import type {
  PageDto,
  Pagination,
  PostDto,
  PublicCategoryDto,
  PublicCommentDto,
  PublicTagDto,
} from './types';

const BASE = `${API_ORIGIN}/api/sites/${encodeURIComponent(SITE_KEY)}`;

async function fetchJson<T>(path: string, timeoutMs = 12_000): Promise<T> {
  const url = `${BASE}${path}`;
  let response: HttpResponse;
  try {
    response = await httpGet(url, { timeoutMs, socketPath: process.env.BILGIOTU_API_SOCKET, accept: 'application/json' });
  } catch (error) {
    throw new Error(`Bilgiotu API'ye ulaşılamadı: ${url} (${error instanceof Error ? error.message : error})`);
  }
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Bilgiotu API hatası: HTTP ${response.status} ${response.statusText} — ${url}`);
  }
  try {
    return JSON.parse(response.body) as T;
  } catch (error) {
    throw new Error(`Bilgiotu API geçersiz JSON döndürdü: ${url} (${error instanceof Error ? error.message : error})`);
  }
}

export interface PostsQuery {
  category?: string;
  tag?: string;
  page?: number;
  itemPerPage?: number;
  includeContent?: boolean;
}

export function fetchPosts(query: PostsQuery = {}): Promise<Pagination<PostDto>> {
  const params = new URLSearchParams();
  if (query.category) params.set('category', query.category);
  if (query.tag) params.set('tag', query.tag);
  if (query.page) params.set('page', String(query.page));
  if (query.itemPerPage) params.set('itemPerPage', String(query.itemPerPage));
  if (query.includeContent) params.set('includeContent', 'true');
  const suffix = params.size > 0 ? `?${params.toString()}` : '';
  return fetchJson<Pagination<PostDto>>(`/posts${suffix}`);
}

/** All published pages, including noindex ones (so their URLs keep working). */
export function fetchAllPages(): Promise<PageDto[]> {
  return fetchJson<Pagination<PageDto>>('/pages?itemPerPage=-1&includeContent=true&includeNoindex=true')
    .then((page) => page.data);
}

export function fetchCategories(): Promise<PublicCategoryDto[]> {
  return fetchJson<PublicCategoryDto[]>('/categories');
}

export function fetchTags(): Promise<PublicTagDto[]> {
  return fetchJson<PublicTagDto[]>('/tags');
}

// Only fixed site-wide collections share a short-lived snapshot. Never cache arbitrary URLs.
export const allPosts = runtimeCache(async () => {
  const { data } = await fetchPosts({ itemPerPage: -1, includeContent: true });
  if (!data.length) throw new Error('Bilgiotu API hiç yayımlanmış yazı döndürmedi.');
  return data;
});

export const pages = runtimeCache(async () => {
  const items = await fetchAllPages();
  // The list omits page-specific robots and canonical metadata.
  return Promise.all(items.map((page) =>
    fetchJson<PageDto>(`/pages/by?slug=${encodeURIComponent(page.slug)}`),
  ));
}, 60_000);

export const categoryList = runtimeCache(fetchCategories);
export const tagList = runtimeCache(fetchTags);

export const commentsByPostId = runtimeCache(async () => {
  const page = await fetchJson<Pagination<PublicCommentDto>>('/comments?itemPerPage=-1');
  const grouped = new Map<number, PublicCommentDto[]>();
  for (const comment of page.data) {
    const list = grouped.get(comment.postId) ?? [];
    list.push(comment);
    grouped.set(comment.postId, list);
  }
  return grouped;
});
