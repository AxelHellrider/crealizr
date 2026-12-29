import createMiddleware from 'next-intl/middleware';
import {locales, defaultLocale} from './i18n/config';
import {NextRequest, NextResponse} from 'next/server';

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
  localeDetection: true
});

// Paths that have a Markdown representation (see src/app/lib/markdown.ts).
const MARKDOWN_PATHS = new Set([
  '/', '/about', '/contact', '/privacy', '/terms', '/disclaimer',
  '/encounter-builder', '/monster-scaler', '/travel-encounters', '/artifact-forge', '/my-monsters',
  '/encounter-builder/docs', '/monster-scaler/docs', '/artifact-forge/docs', '/my-monsters/docs',
]);

function pagePathWithoutLocale(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && (locales as readonly string[]).includes(segments[0])) {
    const rest = segments.slice(1).join('/');
    return rest ? `/${rest}` : '/';
  }
  return segments.length === 0 ? '/' : pathname;
}

export default function proxy(request: NextRequest) {
  const {pathname} = request.nextUrl;

  // Content negotiation: agents ask for `Accept: text/markdown` and get the
  // same URL rendered as Markdown instead of a full HTML document.
  const accept = request.headers.get('accept') ?? '';
  if (accept.includes('text/markdown') && MARKDOWN_PATHS.has(pagePathWithoutLocale(pathname))) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === '/' ? `/api/markdown/${defaultLocale}` : `/api/markdown${pathname}`;
    const response = NextResponse.rewrite(url);
    response.headers.set('Vary', 'Accept');
    return response;
  }

  // Serve the default locale's content at the bare root without an extra
  // client-visible redirect round-trip. This used to be a 307 to /en —
  // a full extra request/response cycle before any content could render,
  // flagged by PageSpeed Insights as "Avoid multiple page redirects" and
  // contributing to document request latency. Rewriting keeps "/" in the
  // address bar while routing internally to /en. No request header is passed
  // through: reading one in generateMetadata would opt the whole locale tree
  // out of static rendering, so "/" canonicalizes to /en like every other
  // route instead.
  if (pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}`;
    const response = NextResponse.rewrite(url);
    response.headers.set('Vary', 'Accept');
    return response;
  }

  const response = intlMiddleware(request);

  // next-intl only writes NEXT_LOCALE when it redirects on locale detection,
  // so a visitor who lands on /de and then follows a URL without a locale
  // segment gets sent back to their Accept-Language locale instead. Recording
  // the locale of every prefixed request keeps detection aligned with the
  // language actually being browsed. Only written when it actually changes:
  // a set-cookie on every response makes the page uncacheable at the CDN.
  // The two representations share a URL. Next replaces this Vary on
  // prerendered responses, so the Markdown response also sends no-store —
  // together they keep a shared cache from mixing the two up.
  response.headers.append('Vary', 'Accept');

  const pathnameLocale = pathname.split('/')[1];
  if (
    locales.includes(pathnameLocale as (typeof locales)[number]) &&
    request.cookies.get('NEXT_LOCALE')?.value !== pathnameLocale
  ) {
    response.cookies.set('NEXT_LOCALE', pathnameLocale, {
      path: '/',
      maxAge: 31536000,
      sameSite: 'lax',
    });
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)']
};
