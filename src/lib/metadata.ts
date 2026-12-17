import type { Metadata } from 'next';
import { SITE_NAME } from './config';

interface PageMetadataInput {
  title: string;
  description?: string | null;
  canonical: string;
  robots?: string | null;
  ogImage?: string | null;
  ogType?: 'website' | 'article';
}

/**
 * Shared per-page metadata, mirroring the head tags the Astro layout emitted:
 * title, description, canonical, optional robots, Open Graph, Twitter card.
 * Site-wide tags (icons, RSS alternate, fonts, analytics) live in the root
 * layout.
 */
export function pageMetadata({
  title,
  description,
  canonical,
  robots = null,
  ogImage = null,
  ogType = 'website',
}: PageMetadataInput): Metadata {
  return {
    title,
    description: description ?? '',
    alternates: { canonical },
    robots: robots ?? undefined,
    openGraph: {
      siteName: SITE_NAME,
      title,
      description: description ?? '',
      type: ogType,
      url: canonical,
      locale: 'tr_TR',
      images: ogImage ? [ogImage] : undefined,
    },
    twitter: { card: ogImage ? 'summary_large_image' : 'summary' },
  };
}
