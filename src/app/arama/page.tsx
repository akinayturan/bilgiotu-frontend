import type { Metadata } from 'next';
import SiteShell from '@/components/SiteShell';
import SearchClient from '@/components/SearchClient';
import { canonicalUrl } from '@/lib/seo';
import { CLIENT_API_ORIGIN, SITE_KEY, SITE_NAME } from '@/lib/config';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata({
  title: `Arama — ${SITE_NAME}`,
  description: 'Bilgi Otu yazıları içinde arama yapın.',
  canonical: canonicalUrl('/arama/'),
});

export default function SearchPage() {
  return (
    <SiteShell bodyClass="search archive" currentPath="/arama/">
      <header className="page-header fbox">
        <h1 className="page-title">Arama</h1>
        <p className="taxonomy-description">Yazılar içinde başlık ve içerik araması.</p>
      </header>

      <SearchClient apiOrigin={CLIENT_API_ORIGIN} siteKey={SITE_KEY} />
    </SiteShell>
  );
}
