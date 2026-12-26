import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../styles/minimalistblogger.css';
import '../styles/global.css';
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from '../lib/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} - ${SITE_TAGLINE}`,
    template: '%s',
  },
  icons: {
    icon: [
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png' }],
  },
};

// Google tag (gtag.js) — GA4 property of the live bilgiotu.com site.
const GA_SCRIPT = `
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    dataLayer.push(arguments);
  }
  gtag('set', 'linker', { domains: ['bilgiotu.com'] });
  gtag('js', new Date());
  gtag('config', 'G-93FJXX010X', {});
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" {...{ prefix: 'og: https://ogp.me/ns#' }}>
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${SITE_NAME} RSS Beslemesi`}
          href={`${SITE_URL}/rss.xml`}
        />
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-93FJXX010X" />
        <script dangerouslySetInnerHTML={{ __html: GA_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css?family=Lato:300,400,700,900|Merriweather:400,700"
        />
        <link rel="stylesheet" href="/tema/css/font-awesome.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
