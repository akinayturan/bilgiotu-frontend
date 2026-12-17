import type { Metadata } from 'next';
import SiteShell from '@/components/SiteShell';
import { SITE_NAME, SITE_URL } from '@/lib/config';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata({
  title: `Sayfa Bulunamadı — ${SITE_NAME}`,
  description: 'Aradığınız sayfa taşınmış veya kaldırılmış olabilir.',
  canonical: `${SITE_URL}/404.html`,
  // Next.js adds its own noindex robots tag to the 404 page; setting one here
  // too would produce duplicate robots meta tags.
});

export default function NotFound() {
  return (
    <SiteShell bodyClass="error404" currentPath="/404.html">
      <section className="fbox no-results not-found">
        <header className="page-header">
          <h1 className="page-title">Sayfa bulunamadı</h1>
        </header>
        <div className="entry-content">
          <p>Aradığınız sayfa taşınmış veya kaldırılmış olabilir.</p>
          <p>
            <a href="/">Ana sayfaya dön</a>
            {' · '}
            <a href="/arama/">Arama yap</a>
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
