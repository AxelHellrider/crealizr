import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withSerwist } from "@serwist/turbopack";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV !== "production";

// Everything the app loads from third parties: Google Tag Manager / Analytics
// (consent-gated GTM) and Cloudflare Turnstile (contact captcha).
const GOOGLE_SCRIPT_SRC = ["https://www.googletagmanager.com", "https://www.google-analytics.com"];
const GOOGLE_CONNECT_SRC = [
    "https://www.googletagmanager.com",
    "https://www.google-analytics.com",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    // GA4 beacons are also sent to www.google.com/g/collect.
    "https://www.google.com",
];
const TURNSTILE_SRC = "https://challenges.cloudflare.com";

const contentSecurityPolicy = [
    "default-src 'self'",
    // Next.js hydrates through inline bootstrap scripts and GTM injects its own;
    // without a nonce pipeline both require 'unsafe-inline'. Dev additionally
    // needs 'unsafe-eval' for React Refresh.
    `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}${[...GOOGLE_SCRIPT_SRC, TURNSTILE_SRC].join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    // data:/blob: for Konva canvases and the PNG/PDF export pipeline.
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${[...GOOGLE_CONNECT_SRC, TURNSTILE_SRC].join(" ")}${isDev ? " ws: wss:" : ""}`,
    `frame-src ${TURNSTILE_SRC} https://www.googletagmanager.com`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    // Only meaningful over HTTPS; the sandbox/local dev server is plain HTTP.
    ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
    // React Compiler: on in production, opt-in in dev via env var
    reactCompiler: process.env.NODE_ENV === "production" || process.env.REACT_COMPILER === "true",
    poweredByHeader: false,
    compress: true,
    experimental: {
        // Tree-shake heavy packages to reduce client bundle
        optimizePackageImports: ["framer-motion"],
        // Container hosts report the *host's* core count via os.cpus(), so
        // Next spawned 15 build workers on a small deploy box and the build
        // stalled for 15+ minutes. Cap it; override with BUILD_CPUS.
        cpus: Number(process.env.BUILD_CPUS) || 2,
        // Turbopack's default runtime talks to its loader/PostCSS workers over
        // loopback TCP. Sandboxed build environments (Hostinger) refuse those
        // connections (ECONNREFUSED 127.0.0.1), failing the build. Worker
        // threads use MessagePorts instead, so nothing needs the network.
        // Next falls back to child processes on Node >= 24.13.1 (teardown bug),
        // where the loopback connection is available anyway.
        turbopackPluginRuntimeStrategy: "workerThreads",
    },
    async redirects() {
        return [
            { source: "/scale",               destination: "/monster-scaler",       permanent: true },
            { source: "/scale/docs",          destination: "/monster-scaler/docs",  permanent: true },
            { source: "/balance",             destination: "/encounter-builder",    permanent: true },
            { source: "/balance/docs",        destination: "/encounter-builder/docs", permanent: true },
            { source: "/items",               destination: "/artifact-forge",       permanent: true },
            { source: "/items/docs",          destination: "/artifact-forge/docs",  permanent: true },
            { source: "/encounters-en-route", destination: "/travel-encounters",    permanent: true },
        ];
    },
    async headers() {
        // These public/ assets are unhashed (no content fingerprint in the
        // filename, unlike /_next/static/*, which Next.js already caches
        // immutably by default), so nothing was telling browsers/CDNs how
        // long to keep them — flagged by PageSpeed Insights as "Use
        // efficient cache lifetimes". They're static branding assets that
        // effectively never change in place (a real content change would
        // ship under a new filename), so a long cache is safe. manifest.json
        // gets a shorter lifetime since its content (e.g. shortcuts) is more
        // likely to change without a filename bump.
        const longCache = "public, max-age=31536000, immutable";
        return [
            {
                source: "/:path*",
                headers: securityHeaders,
            },
            {
                source: "/icons/:path*",
                headers: [{ key: "Cache-Control", value: longCache }],
            },
            {
                source: "/:file(crealizr_favicon\\.svg|og-.*\\.svg)",
                headers: [{ key: "Cache-Control", value: longCache }],
            },
            {
                source: "/manifest.json",
                headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
            },
        ];
    },
};

// The service worker itself is compiled by the route handler at
// src/app/sw.js/[[...path]]/route.ts via @serwist/turbopack, which is the
// only Serwist package with real Turbopack support — both next-pwa and the
// standard @serwist/next package hook into webpack config directly, which
// this app's Turbopack build (Next.js 16's default) never runs, so sw.js
// was silently never generated by any prior build or deploy.
export default withSerwist(withNextIntl(nextConfig));
