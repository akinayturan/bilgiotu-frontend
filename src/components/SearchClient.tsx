'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

interface SearchPost {
  id: number;
  slug: string;
  titleTr?: string | null;
  subtitleTr?: string | null;
  publishedAt?: string | null;
}

interface SearchResultPage {
  data: SearchPost[];
  currentPage: number;
  pageCount: number;
  itemCount: number;
}

interface Props {
  apiOrigin: string;
  siteKey: string;
}

const dateFormat = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Istanbul',
});

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
}

/** Same markup as the server-rendered blog list cards (PostCard.tsx). */
function SearchCard({ post }: { post: SearchPost }) {
  const url = `/${encodeURIComponent(post.slug)}/`;
  const title = post.titleTr || post.slug;
  const date = post.publishedAt ? formatDate(post.publishedAt) : '';

  return (
    <article className="posts-entry fbox blogposts-list post type-post status-publish format-standard hentry">
      <header className="entry-header">
        <h2 className="entry-title">
          <a href={url}>{title}</a>
        </h2>
        {date && (
          <div className="entry-meta">
            <div className="blog-data-wrapper">
              <div className="post-data-divider"></div>
              <div className="post-data-positioning">
                <div className="post-data-text">
                  <span className="posted-on">
                    <time className="entry-date published">{date}</time>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
      <div className="entry-content">
        {post.subtitleTr && <p>{post.subtitleTr}</p>}
        <div className="text-center">
          <a className="blogpost-button" href={url}>
            Devamını oku
          </a>
        </div>
      </div>
    </article>
  );
}

export default function SearchClient({ apiOrigin, siteKey }: Props) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [results, setResults] = useState<SearchPost[]>([]);
  const requestId = useRef(0);

  async function runSearch(rawQuery: string) {
    const trimmed = rawQuery.trim();
    const current = ++requestId.current;
    if (!trimmed) {
      setStatus('');
      setResults([]);
      return;
    }
    setStatus('Aranıyor…');
    setResults([]);
    try {
      const url = `${apiOrigin}/api/sites/${encodeURIComponent(siteKey)}/posts/search?q=${encodeURIComponent(trimmed)}&itemPerPage=30`;
      const response = await fetch(url, { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(String(response.status));
      const page = (await response.json()) as SearchResultPage;
      if (current !== requestId.current) return;
      setStatus(
        page.itemCount > 0
          ? `"${trimmed}" için ${page.itemCount} sonuç bulundu.`
          : `"${trimmed}" için sonuç bulunamadı.`,
      );
      setResults(page.data);
    } catch {
      if (current !== requestId.current) return;
      setStatus('Arama şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.');
    }
  }

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('q');
    if (initial) {
      setQuery(initial);
      void runSearch(initial);
    }
    // Only on mount: read the initial query from the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = new URL(window.location.href);
    const trimmed = query.trim();
    target.search = trimmed ? `?q=${encodeURIComponent(trimmed)}` : '';
    window.history.replaceState({}, '', target);
    void runSearch(query);
  }

  return (
    <>
      <form className="search-form" id="search-form" role="search" onSubmit={handleSubmit}>
        <label className="screen-reader-text" htmlFor="search-input">
          Arama terimi
        </label>
        <input
          type="search"
          className="search-field"
          id="search-input"
          name="q"
          placeholder="Aramak için yazın…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <input type="submit" className="search-submit" value="Ara" />
      </form>

      <p className="search-status" id="search-status" aria-live="polite">
        {status}
      </p>
      <div id="search-results">
        {results.map((post) => (
          <SearchCard key={post.id} post={post} />
        ))}
      </div>
    </>
  );
}
