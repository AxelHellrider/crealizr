import createMiddleware from 'next-intl/middleware';
import {locales, defaultLocale} from './i18n/config';
import {NextRequest, NextResponse} from 'next/server';

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
  localeDetection: true
});

export default function proxy(request: NextRequest) {
  // Serve the default locale's content at the bare root without an extra
  // client-visible redirect round-trip. This used to be a 307 to /en —
  // a full extra request/response cycle before any content could render,
  // flagged by PageSpeed Insights as "Avoid multiple page redirects" and
  // contributing to document request latency. Rewriting keeps "/" in the
  // address bar while routing internally to /en. No request header is passed
  // through: reading one in generateMetadata would opt the whole locale tree
  // out of static rendering, so "/" canonicalizes to /en like every other
  // route instead.
  if (request.nextUrl.pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}`;
    return NextResponse.rewrite(url);
  }

  const response = intlMiddleware(request);

  // next-intl only writes NEXT_LOCALE when it redirects on locale detection,
  // so a visitor who lands on /de and then follows a URL without a locale
  // segment gets sent back to their Accept-Language locale instead. Recording
  // the locale of every prefixed request keeps detection aligned with the
  // language actually being browsed. Only written when it actually changes:
  // a set-cookie on every response makes the page uncacheable at the CDN.
  const pathnameLocale = request.nextUrl.pathname.split('/')[1];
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
