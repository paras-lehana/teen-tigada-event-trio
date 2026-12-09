/**
 * A distinct document title per page, so tabs, history and screen readers say where the reader
 * is (WCAG 2.4.2), and the page's canonical address for search engines.
 *
 * Responsibility: set `document.title` and, for a real page, point the canonical link at its
 * address on the main domain (so the aidhunik.com mirror is not indexed twice). Boundary: the
 * title text and path are the page's; the product name and address come from core's product.ts;
 * the not-found page passes no path (its 404 status already keeps it out of search).
 */
import { useEffect } from 'react';
import { PRODUCT, SITE_URL } from '../../core/product.js';

/**
 * Sets the title to "<page> · <product>" and, with a `path`, the canonical link.
 * @example
 * usePageTitle('About', '/about'); // canonical https://teen-tigada.lehana.in/about
 */
export function usePageTitle(title: string, path?: string): void {
  useEffect(() => {
    document.title = `${title} · ${PRODUCT.name}`;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical !== null && path !== undefined) canonical.href = `${SITE_URL}${path}`;
  }, [title, path]);
}
