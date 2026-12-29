export const SITE_URL = "https://crealizr.net";
export const SITE_NAME = "CRealizr";
export const CONTACT_EMAIL = "contact@crealizr.net";
export const SOCIAL_PROFILES = [
    "https://www.instagram.com/crealizr.dnd",
    "https://github.com/AxelHellrider",
] as const;
export const SITE_DESCRIPTION =
    "Free, browser-based Dungeons & Dragons 5e toolkit for dungeon masters: balanced encounters, CR-accurate monster scaling, travel encounters and magic item forging, in six languages.";

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const APP_ID = `${SITE_URL}/#software`;

type JsonLd = Record<string, unknown>;
export const LOCALES = ["en", "el", "ru", "de", "fr", "it"] as const;
export type SiteLocale = (typeof LOCALES)[number];

/** Returns `alternates.languages` for all 6 locales pointing at `/{locale}{path}`. */
export function buildHreflang(path: string): Record<string, string> {
    const clean = path.startsWith("/") ? path : `/${path}`;
    return Object.fromEntries([
        ...LOCALES.map(l => [l, `${SITE_URL}/${l}${clean === "/" ? "" : clean}`]),
        ["x-default", `${SITE_URL}/en${clean === "/" ? "" : clean}`],
    ]);
}

/** Returns the locale-prefixed path for a page's own canonical/openGraph.url — `/{locale}{path}`. */
export function buildCanonicalPath(locale: string, path: string): string {
    const clean = path.startsWith("/") ? path : `/${path}`;
    return `/${locale}${clean === "/" ? "" : clean}`;
}

/**
 * `alternates` for a specific route: a self-referencing canonical for the
 * given locale, plus the full hreflang set. Every page should call this
 * with its own path — omitting it (or hardcoding a path-less canonical)
 * makes the page collapse to the locale root in `<link rel="canonical">`.
 */
export function buildAlternates(locale: string, path: string) {
    return {
        canonical: buildCanonicalPath(locale, path),
        languages: buildHreflang(path),
    };
}

/** Site-wide nodes: the entity an agent needs in order to identify the site. */
export function siteJsonLdNodes(locale: string): JsonLd[] {
    return [
        {
            "@type": "Organization",
            "@id": ORG_ID,
            name: SITE_NAME,
            alternateName: "CRealizr D&D Toolkit",
            url: `${SITE_URL}/`,
            description: SITE_DESCRIPTION,
            logo: {
                "@type": "ImageObject",
                "@id": `${SITE_URL}/#logo`,
                url: `${SITE_URL}/icons/icon-512.png`,
                contentUrl: `${SITE_URL}/icons/icon-512.png`,
                width: 512,
                height: 512,
                caption: SITE_NAME,
            },
            image: { "@id": `${SITE_URL}/#logo` },
            email: CONTACT_EMAIL,
            sameAs: [...SOCIAL_PROFILES],
            contactPoint: [
                {
                    "@type": "ContactPoint",
                    contactType: "customer support",
                    email: CONTACT_EMAIL,
                    url: `${SITE_URL}/${locale}/contact`,
                    availableLanguage: ["English", "Greek", "Russian", "German", "French", "Italian"],
                },
            ],
            knowsAbout: [
                "Dungeons & Dragons 5e",
                "encounter balancing",
                "challenge rating",
                "monster scaling",
                "magic item generation",
            ],
        },
        {
            "@type": "WebSite",
            "@id": WEBSITE_ID,
            url: `${SITE_URL}/`,
            name: SITE_NAME,
            description: SITE_DESCRIPTION,
            inLanguage: locale,
            publisher: { "@id": ORG_ID },
        },
        {
            "@type": "SoftwareApplication",
            "@id": APP_ID,
            name: SITE_NAME,
            applicationCategory: "GameApplication",
            operatingSystem: "Web",
            url: `${SITE_URL}/${locale}`,
            description:
                "D&D 5e toolkit for dungeon masters: build balanced encounters, scale monsters by CR, generate travel encounters, forge magic items and keep a homebrew bestiary. Supports the 2014 and 2024 rulesets.",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Encounter builder with XP budget and CR match modes",
                "Interactive hex battlefield with AoE hazards and cover rules",
                "Monster CR scaler with statblock export",
                "Travel encounter generator by terrain",
                "Magic item and artifact forge",
                "Custom homebrew monster library",
                "D&D 2014 and 2024 ruleset support",
            ],
            publisher: { "@id": ORG_ID },
        },
    ];
}

/** Page-level nodes: what this URL is, and where it sits in the site. */
export function pageJsonLdNodes(
    locale: string,
    path: string,
    options: {
        title: string;
        description: string;
        type?: "WebPage" | "AboutPage" | "ContactPage" | "TechArticle";
        toolName?: string;
    },
): JsonLd[] {
    const url = `${SITE_URL}/${locale}${path === "/" ? "" : path}`;
    const type = options.type ?? "WebPage";
    const page: JsonLd = {
        "@type": type,
        "@id": `${url}#${type.toLowerCase()}`,
        url,
        name: options.title,
        description: options.description,
        inLanguage: locale,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        publisher: { "@id": ORG_ID },
    };

    if (type === "TechArticle") {
        page.headline = options.title;
        page.author = { "@id": ORG_ID };
    }

    const trail: { name: string; item: string }[] = [{ name: SITE_NAME, item: `${SITE_URL}/${locale}` }];
    if (options.toolName) trail.push({ name: options.toolName, item: url.replace(/\/docs$/, "") });
    if (path !== "/") trail.push({ name: options.title, item: url });

    const breadcrumb = {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: trail.map((entry, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: entry.name,
            item: entry.item,
        })),
    };

    return [page, breadcrumb];
}

/** Homepage tool index, so an agent can see what the site actually does. */
export function toolListJsonLd(locale: string): JsonLd {
    const tools: { path: string; name: string; description: string }[] = [
        { path: "/encounter-builder", name: "Encounter Builder", description: "Balance D&D 5e combat encounters against an XP budget, with a hex battlefield." },
        { path: "/monster-scaler", name: "Monster Scaler", description: "Scale a monster stat block to a target challenge rating." },
        { path: "/travel-encounters", name: "Travel Encounters", description: "Generate travel encounters filtered by terrain." },
        { path: "/artifact-forge", name: "Artifact Forge", description: "Forge magic items and artifacts with balanced rarity and properties." },
        { path: "/my-monsters", name: "My Bestiary", description: "Create and store custom monster stat blocks locally." },
    ];
    return {
        "@type": "ItemList",
        "@id": `${SITE_URL}/${locale}#tools`,
        name: "CRealizr tools",
        numberOfItems: tools.length,
        itemListElement: tools.map((tool, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: tool.name,
            description: tool.description,
            url: `${SITE_URL}/${locale}${tool.path}`,
        })),
    };
}
