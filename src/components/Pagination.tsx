interface Props {
  currentPage: number;
  pageCount: number;
  /** Directory that the page links live under, e.g. "/" or "/kategori/teknoloji/". */
  basePath: string;
}

/**
 * MinimalistBlogger pagination markup: a centered <ul class="page-numbers">
 * with the active page as a span, "…" as .dots and prev/next links as
 * .prev/.next (the theme only shows those two below 700px).
 */
export default function Pagination({ currentPage, pageCount, basePath }: Props) {
  if (pageCount <= 1) return null;

  const base = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const pageUrl = (page: number) => (page <= 1 ? base : `${base}sayfa/${page}/`);

  // Windowed page numbers: first, last, and +/-2 around the current page.
  const pages: number[] = [];
  for (let page = 1; page <= pageCount; page++) {
    if (page === 1 || page === pageCount || Math.abs(page - currentPage) <= 2) {
      pages.push(page);
    }
  }
  const withGaps: (number | '…')[] = [];
  let previous = 0;
  for (const page of pages) {
    if (previous && page - previous > 1) withGaps.push('…');
    withGaps.push(page);
    previous = page;
  }

  return (
    <div className="text-center">
      <ul className="page-numbers">
        {currentPage > 1 && (
          <li>
            <a className="prev page-numbers" href={pageUrl(currentPage - 1)} rel="prev">
              Önceki
            </a>
          </li>
        )}
        {withGaps.map((page, index) =>
          page === '…' ? (
            <li key={`gap-${index}`}>
              <span className="page-numbers dots">…</span>
            </li>
          ) : page === currentPage ? (
            <li key={page}>
              <span aria-current="page" className="page-numbers current">
                {page}
              </span>
            </li>
          ) : (
            <li key={page}>
              <a className="page-numbers" href={pageUrl(page)}>
                {page}
              </a>
            </li>
          ),
        )}
        {currentPage < pageCount && (
          <li>
            <a className="next page-numbers" href={pageUrl(currentPage + 1)} rel="next">
              Sonraki
            </a>
          </li>
        )}
      </ul>
    </div>
  );
}
