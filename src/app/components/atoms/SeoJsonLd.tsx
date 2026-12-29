import {pageJsonLdNodes, siteJsonLdNodes} from "@/app/lib/seo";

type JsonLd = Record<string, unknown>;

type SeoJsonLdProps = {
    locale: string;
    /** Path without the locale prefix, e.g. "/monster-scaler/docs". Omit for site-wide nodes only. */
    path?: string;
    title?: string;
    description?: string;
    type?: "WebPage" | "AboutPage" | "ContactPage" | "TechArticle";
    toolName?: string;
    extra?: JsonLd[];
};

/**
 * Renders one server-side application/ld+json block. Deliberately a plain
 * `<script>` rather than `next/script`: scripts injected by the Next runtime
 * are not in the served HTML, so crawlers and agents that read the document
 * without executing JavaScript saw no structured data at all.
 */
export function SeoJsonLd({locale, path, title, description, type, toolName, extra = []}: SeoJsonLdProps) {
    // The layout owns the site-level nodes, so a page that passes `path` only
    // contributes its own WebPage/article node instead of repeating them.
    const nodes: JsonLd[] = path ? [] : [...siteJsonLdNodes(locale)];

    if (path && title && description) {
        nodes.push(...pageJsonLdNodes(locale, path, {title, description, type, toolName}));
    }

    nodes.push(...extra);

    const json = JSON.stringify({"@context": "https://schema.org", "@graph": nodes});

    return (
        <script
            id={path ? `json-ld${path.replace(/[^a-z0-9]+/gi, "-")}` : "json-ld"}
            type="application/ld+json"
            dangerouslySetInnerHTML={{__html: json.replace(/</g, "\\u003c")}}
        />
    );
}
