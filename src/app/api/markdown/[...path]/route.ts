import { NextRequest } from "next/server";
import { MARKDOWN_LOCALES, pageMarkdown } from "@/app/lib/markdown";

const HEADERS = {
    "content-type": "text/markdown; charset=utf-8",
    "vary": "Accept",
    "cache-control": "private, no-store",
    "x-robots-tag": "noindex",
};

/**
 * Markdown representation of a page, served through a middleware rewrite when
 * a client sends `Accept: text/markdown`. Same URL, different representation.
 */
export async function GET(_request: NextRequest, context: { params: Promise<{ path?: string[] }> }) {
    const { path } = await context.params;
    const segments = path ?? [];
    const hasLocale = (MARKDOWN_LOCALES as readonly string[]).includes(segments[0] ?? "");
    const locale = hasLocale ? segments[0] : "en";
    const rest = hasLocale ? segments.slice(1) : segments;
    const pagePath = rest.length > 0 ? `/${rest.join("/")}` : "";

    const markdown = await pageMarkdown(locale, pagePath);
    if (!markdown) {
        return new Response(`# Not found\n\nNo Markdown representation for \`${pagePath || "/"}\`. Try ${"https://crealizr.net/llms.txt"}.\n`, {
            status: 404,
            headers: HEADERS,
        });
    }

    return new Response(markdown, { headers: HEADERS });
}
