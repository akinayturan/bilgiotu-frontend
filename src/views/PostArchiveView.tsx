import SiteShell from '@/components/SiteShell';
import PostCard from '@/components/PostCard';
import Pagination from '@/components/Pagination';
import type { ListRoute } from '@/lib/routes';

interface Props {
  route: ListRoute;
}

/**
 * Archive, category and tag listing pages, matching the markup of the Astro
 * templates (sayfa/[page], kategori/[slug], etiket/[slug], and their paged
 * variants).
 */
export default function PostArchiveView({ route }: Props) {
  if (route.kind === 'archive') {
    return (
      <SiteShell bodyClass="home archive paged hfeed" currentPath={`/sayfa/${route.page}/`}>
        <header className="page-header fbox">
          <h1 className="page-title">Arşiv — Sayfa {route.page}</h1>
          <p className="taxonomy-description">Tüm yazılar ({route.all.length} kayıtlı).</p>
        </header>

        {route.posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}

        <Pagination currentPage={route.page} pageCount={route.pageCount} basePath="/" />
      </SiteShell>
    );
  }

  if (route.kind === 'category') {
    const title = route.category.titleTr ?? route.category.slug;
    const basePath = `/kategori/${route.category.slug}/`;
    const paged = route.page > 1;
    const currentPath = paged ? `${basePath}sayfa/${route.page}/` : basePath;

    return (
      <SiteShell
        bodyClass={paged ? 'archive category paged' : 'archive category'}
        currentPath={currentPath}
      >
        <header className="page-header fbox">
          {paged ? (
            <>
              <h1 className="page-title">
                {title} — Sayfa {route.page}
              </h1>
              <p className="taxonomy-description">
                Bu kategoride toplam {route.category.publishedPostCount} yazı yayımlandı.
              </p>
            </>
          ) : (
            <>
              <h1 className="page-title">{title}</h1>
              <p className="taxonomy-description">
                Bu kategoride{' '}
                <span className="count-note">{route.category.publishedPostCount} yazı</span> yayımlandı.
              </p>
            </>
          )}
        </header>

        {route.result.data.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}

        <Pagination
          currentPage={route.page}
          pageCount={route.result.pageCount}
          basePath={basePath}
        />
      </SiteShell>
    );
  }

  const paged = route.page > 1;
  const basePath = `/etiket/${route.tag.slug}/`;
  const currentPath = paged ? `${basePath}sayfa/${route.page}/` : basePath;

  return (
    <SiteShell bodyClass={paged ? 'archive tag paged' : 'archive tag'} currentPath={currentPath}>
      <header className="page-header fbox">
        {paged ? (
          <h1 className="page-title">
            #{route.tag.name} — Sayfa {route.page}
          </h1>
        ) : (
          <>
            <h1 className="page-title">#{route.tag.name}</h1>
            <p className="taxonomy-description">
              Bu etiketle <span className="count-note">{route.tag.publishedPostCount} yazı</span>{' '}
              yayımlandı.
            </p>
          </>
        )}
      </header>

      {route.result.data.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      <Pagination
        currentPage={route.page}
        pageCount={route.result.pageCount}
        basePath={basePath}
      />
    </SiteShell>
  );
}
