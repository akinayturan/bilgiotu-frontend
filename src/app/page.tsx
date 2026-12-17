import type { Metadata } from 'next';
import SiteShell from '@/components/SiteShell';
import PostCard from '@/components/PostCard';
import Pagination from '@/components/Pagination';
import { allPosts } from '@/lib/api';
import { PER_PAGE, SITE_NAME, SITE_TAGLINE } from '@/lib/config';
import { canonicalUrl } from '@/lib/seo';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata({
  title: `${SITE_NAME} - ${SITE_TAGLINE}`,
  description: 'Bilgi Paylaştıkça Çoğalır | Teknoloji, Web Tasarım, Eğlence',
  canonical: canonicalUrl('/'),
});

export default async function HomePage() {
  const all = await allPosts();
  const posts = all.slice(0, PER_PAGE);
  const pageCount = Math.ceil(all.length / PER_PAGE);

  return (
    <SiteShell currentPath="/" isHome bodyClass="home blog hfeed">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      <Pagination currentPage={1} pageCount={pageCount} basePath="/" />
    </SiteShell>
  );
}
