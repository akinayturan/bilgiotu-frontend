import type { ReactNode } from 'react';
import Sidebar from './Sidebar';
import { SITE_MENU, SITE_NAME, SITE_TAGLINE } from '../lib/config';

interface Props {
  /** WordPress-style template classes, e.g. "single single-post" or "archive". */
  bodyClass?: string;
  /** Path of the page being rendered; used for the active menu entry. */
  currentPath: string;
  /** Render the site title as h1 (homepage) or as p (all other pages). */
  isHome?: boolean;
  /** Omit the right sidebar for this page. */
  noSidebar?: boolean;
  children: ReactNode;
}

/**
 * MinimalistBlogger theme chrome, ported from the Astro Layout.astro.
 *
 * WordPress put the template classes (single, page, archive, error404, …) on
 * <body>; the theme CSS only uses them as ancestor classes, so the port puts
 * them on #page. That keeps the theme's descendant selectors working while
 * allowing each Next.js page to choose its own template class.
 */
const THEME_SCRIPT = `
  (function () {
    // Replicates MinimalistBlogger's mobile drawer behaviour (script.js used
    // jQuery for this): .show on the drawer plus .mobile-menu-active on <body>.
    const drawer = document.getElementById('smobile-menu');
    const overlay = document.getElementById('mobile-menu-overlay');

    function setMenuOpen(open) {
      if (!drawer) return;
      drawer.classList.toggle('show', open);
      document.body.classList.toggle('mobile-menu-active', open);
      document.documentElement.classList.toggle('noscroll', open);
      document
        .querySelectorAll('.toggle-mobile-menu')
        .forEach(function (toggle) {
          toggle.setAttribute('aria-expanded', String(open));
        });
    }

    document.querySelectorAll('.toggle-mobile-menu').forEach(function (toggle) {
      toggle.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        setMenuOpen(!document.body.classList.contains('mobile-menu-active'));
      });
    });

    if (overlay) overlay.addEventListener('click', function () { setMenuOpen(false); });

    // Sidebar category dropdown: navigate like the WP categories widget.
    document.querySelectorAll('#secondary select.postform').forEach(function (select) {
      select.addEventListener('change', function () {
        if (select.value) window.location.href = select.value;
      });
    });
  })();
`;

export default function SiteShell({
  bodyClass = '',
  currentPath,
  isHome = false,
  noSidebar = false,
  children,
}: Props) {
  const year = new Date().getFullYear();
  const pathname = currentPath.replace(/\/+$/, '');
  const BrandHeading = isHome ? 'h1' : 'p';

  const pageClasses = ['site', 'wp-theme-minimalistblogger', 'masthead-fixed', bodyClass]
    .filter(Boolean)
    .join(' ');

  /**
   * The live WordPress menu marked the active entry with .current-menu-item so
   * the theme could emphasize it. A parent item also stays active for its own
   * sub-paths (e.g. /sayfa/2/ keeps "Başlangıç" active).
   */
  function isCurrent(href: string): boolean {
    const target = href.replace(/\/+$/, '');
    if (target === '') return pathname === '';
    return pathname === target || pathname.startsWith(`${target}/`);
  }

  return (
    <>
      <a className="skip-link screen-reader-text" href="#content">
        İçeriğe geç
      </a>

      <div id="page" className={pageClasses}>
        <header id="masthead" className="sheader site-header clearfix">
          <div className="content-wrap">
            <div className="site-branding branding-logo">
              <BrandHeading className="site-title">
                <a className="brand-link" href="/" rel="home">
                  <img src="/logo.png" className="brand-icon" alt="" width={48} height={48} />
                  <span>{SITE_NAME}</span>
                </a>
              </BrandHeading>
              <p className="site-description">{SITE_TAGLINE}</p>
            </div>
          </div>

          <nav id="primary-site-navigation" className="primary-menu main-navigation clearfix">
            <a
              href="#"
              className="smenu-hide toggle-mobile-menu menu-toggle"
              aria-controls="primary-menu"
              aria-expanded="false"
            >
              Menü
            </a>
            <div className="content-wrap text-center">
              <div className="center-main-menu">
                <div className="menu-container">
                  <ul id="primary-menu" className="pmenu">
                    {SITE_MENU.map((item) => (
                      <li key={item.href} className={`menu-item${isCurrent(item.href) ? ' current-menu-item' : ''}`}>
                        <a href={item.href} aria-current={isCurrent(item.href) ? 'page' : undefined}>
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </nav>

          <div className="super-menu clearfix">
            <div className="super-menu-inner">
              <a
                href="#"
                className="toggle-mobile-menu menu-toggle"
                aria-controls="smobile-menu"
                aria-expanded="false"
              >
                Menü
              </a>
            </div>
          </div>

          <div id="mobile-menu-overlay"></div>
        </header>

        <div className="content-wrap">
          <div className="header-widgets-wrapper"></div>
        </div>

        <div id="content" className="site-content clearfix">
          <div className="content-wrap">
            <div id="primary" className="featured-content content-area">
              <main id="main" className="site-main" tabIndex={-1}>
                {children}
              </main>
            </div>

            {/* The WordPress theme renders the sidebar on every template.
                It only uses content the API can provide (latest posts, categories). */}
            {!noSidebar && <Sidebar />}
          </div>
        </div>

        <footer id="colophon" className="site-footer clearfix">
          <div className="content-wrap"></div>
          <div className="site-info">
            &copy; {year} {SITE_NAME}
            <span className="footer-info-right">
              <a href="/kullanim-kosullari-ve-gizlilik-politikasi/">Kullanım Koşulları ve Gizlilik Politikası</a>
              {' · '}
              <a href="/iletisim/">İletişim</a>
              {' · '}
              <a href="/rss.xml">RSS</a>
              {' · '}
              <a href="/sitemap.xml">Site Haritası</a>
            </span>
          </div>
        </footer>
      </div>

      {/* Off-canvas menu drawer. The theme clones the primary navigation into
          this container with jQuery; the port renders it server-side (classes
          only, no duplicated ids) and only toggles classes here. */}
      <div id="smobile-menu" className="mobile-only">
        <nav className="primary-menu main-navigation clearfix">
          <a href="#" className="smenu-hide toggle-mobile-menu menu-toggle" aria-expanded="false">
            Menü
          </a>
          <div className="content-wrap text-center">
            <div className="center-main-menu">
              <div className="menu-container">
                <ul className="pmenu">
                  {SITE_MENU.map((item) => (
                    <li key={item.href} className={`menu-item${isCurrent(item.href) ? ' current-menu-item' : ''}`}>
                      <a href={item.href}>{item.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </nav>
      </div>

      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
    </>
  );
}
