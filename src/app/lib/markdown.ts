import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/app/lib/seo";

type Messages = Record<string, unknown>;
type Section = { heading?: string; html?: string; body?: string[] };

export const MARKDOWN_LOCALES = ["en", "el", "ru", "de", "fr", "it"] as const;

const LOADERS: Record<string, () => Promise<{ default: Messages }>> = {
    en: () => import("@/messages/en.json"),
    el: () => import("@/messages/el.json"),
    ru: () => import("@/messages/ru.json"),
    de: () => import("@/messages/de.json"),
    fr: () => import("@/messages/fr.json"),
    it: () => import("@/messages/it.json"),
};

type PageDef = { namespace: string; toolPath?: string };

const PAGES: Record<string, PageDef> = {
    "": { namespace: "home" },
    "/encounter-builder": { namespace: "encounterBuilder", toolPath: "/encounter-builder" },
    "/monster-scaler": { namespace: "monsterScaler", toolPath: "/monster-scaler" },
    "/travel-encounters": { namespace: "travelEncounters", toolPath: "/travel-encounters" },
    "/artifact-forge": { namespace: "artifactForge", toolPath: "/artifact-forge" },
    "/my-monsters": { namespace: "myMonsters", toolPath: "/my-monsters" },
    "/encounter-builder/docs": { namespace: "encounterBuilderDocs", toolPath: "/encounter-builder" },
    "/monster-scaler/docs": { namespace: "monsterScalerDocs", toolPath: "/monster-scaler" },
    "/artifact-forge/docs": { namespace: "artifactForgeDocs", toolPath: "/artifact-forge" },
    "/my-monsters/docs": { namespace: "myMonstersDocs", toolPath: "/my-monsters" },
    "/about": { namespace: "about" },
    "/contact": { namespace: "contact" },
    "/privacy": { namespace: "privacy" },
    "/terms": { namespace: "terms" },
    "/disclaimer": { namespace: "disclaimer" },
};

const TOOLS: { label: string; path: string; description: string }[] = [
    { label: "Encounter Builder", path: "/encounter-builder", description: "balance combat against an XP budget on a hex battlefield" },
    { label: "Monster Scaler", path: "/monster-scaler", description: "move a stat block to a target challenge rating" },
    { label: "Travel Encounters", path: "/travel-encounters", description: "generate road and wilderness encounters by terrain" },
    { label: "Artifact Forge", path: "/artifact-forge", description: "forge magic items with balanced rarity" },
    { label: "My Bestiary", path: "/my-monsters", description: "keep a local library of homebrew monsters" },
];

const ENTITIES: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&nbsp;": " ",
    "&middot;": "·",
    "&mdash;": "—",
    "&ndash;": "–",
    "&hellip;": "…",
};

/** Enough HTML→Markdown for the message catalogues: lists, code, emphasis and links. */
function htmlToMarkdown(html: string): string {
    let text = html
        .replace(/<li[^>]*>/gi, "\n- ")
        .replace(/<\/li>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|h[1-6])>/gi, "\n\n")
        .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`")
        .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, "**$1**")
        .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, "**$1**")
        .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, "*$1*")
        .replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
        .replace(/<[^>]+>/g, "");

    for (const [entity, replacement] of Object.entries(ENTITIES)) {
        text = text.split(entity).join(replacement);
    }

    return text
        .replace(/\n{3,}/g, "\n\n")
        .replace(/[ \t]+\n/g, "\n")
        .trim();
}

function sectionsToMarkdown(sections: Section[]): string[] {
    const out: string[] = [];
    for (const section of sections) {
        if (section.heading) out.push(`## ${section.heading}`);
        if (section.html) out.push(htmlToMarkdown(section.html));
        if (section.body) {
            for (const paragraph of section.body) out.push(htmlToMarkdown(paragraph));
        }
        out.push("");
    }
    return out;
}

/** Markdown representation of a page, or null when the path has no equivalent. */
export async function pageMarkdown(locale: string, path: string): Promise<string | null> {
    const def = PAGES[path];
    if (!def) return null;

    const language = (MARKDOWN_LOCALES as readonly string[]).includes(locale) ? locale : "en";
    const messages = (await LOADERS[language]()).default as Messages;
    const namespace = messages[def.namespace] as Record<string, unknown> | undefined;
    if (!namespace) return null;

    const hero = messages.home as { hero?: { title?: string; welcomeBlurb?: string } } | undefined;
    const title =
        path === ""
            ? `${SITE_NAME} — ${hero?.hero?.title ?? "D&D 5e toolkit"}`
            : (namespace.title as string) ?? SITE_NAME;
    const description =
        path === ""
            ? (hero?.hero?.welcomeBlurb ?? "")
            : ((namespace.description as string) ?? "");

    const canonical = `${SITE_URL}/${language}${path}`;
    const lines: string[] = [`# ${title}`, ""];

    if (description) lines.push(`> ${htmlToMarkdown(description)}`, "");

    const sections = namespace.sections as Section[] | undefined;
    if (Array.isArray(sections) && sections.length > 0) {
        lines.push(...sectionsToMarkdown(sections));
    }

    if (def.namespace === "contact") {
        const email = (namespace.email as { address?: string } | undefined)?.address ?? CONTACT_EMAIL;
        lines.push(`## Email`, "", `[${email}](mailto:${email})`, "");
    }

    lines.push(
        "## Tools",
        "",
        ...TOOLS.map((tool) => `- [${tool.label}](${SITE_URL}/${language}${tool.path}) — ${tool.description}`),
        "",
        "## Site",
        "",
        `- Canonical: ${canonical}`,
        `- HTML version: same URL without \`Accept: text/markdown\``,
        `- Languages: ${MARKDOWN_LOCALES.join(", ")}`,
        `- Agent index: ${SITE_URL}/llms.txt`,
        `- About: ${SITE_URL}/${language}/about`,
        `- Contact: ${CONTACT_EMAIL}`,
        `- Sitemap: ${SITE_URL}/sitemap.xml`,
        "",
    );

    return lines.join("\n");
}
