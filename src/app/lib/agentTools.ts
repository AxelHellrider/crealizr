import { MONSTER_MANUAL_2014_CATALOG, MONSTER_MANUAL_2024_CATALOG } from "@/app/data/monsters";
import type { Monster } from "@/app/types/monster";
import { SITE_URL } from "@/app/lib/seo";

export type AgentToolResult = { content: { type: "text"; text: string }[] };

export type AgentTool = {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    execute: (input: Record<string, unknown>) => AgentToolResult;
};

export const SERVER_INFO = { name: "crealizr", title: "CRealizr", version: "1.0.0" };
export const MCP_PROTOCOL_VERSION = "2025-06-18";

const CATALOG: readonly Monster[] = [...MONSTER_MANUAL_2014_CATALOG, ...MONSTER_MANUAL_2024_CATALOG];

function formatCR(cr: number): string {
    if (cr === 0.125) return "1/8";
    if (cr === 0.25) return "1/4";
    if (cr === 0.5) return "1/2";
    return String(cr);
}

function link(locale: string, path: string): string {
    return `${SITE_URL}/${locale}${path}`;
}

function asLocale(input: Record<string, unknown>): string {
    const locale = typeof input.locale === "string" ? input.locale : "en";
    return ["en", "el", "ru", "de", "fr", "it"].includes(locale) ? locale : "en";
}

function monsterLine(monster: Monster): string {
    const terrain = monster.terrain.join(", ");
    return `- **${monster.name}** — CR ${formatCR(monster.cr)} · ${monster.affiliation} · ${terrain} · ${monster.edition} ruleset`;
}

const searchMonsters: AgentTool = {
    name: "search_monsters",
    description:
        "Search the CRealizr SRD monster index by name, challenge rating range, terrain or creature type. Returns matching monsters and the URL where a DM can scale one to a different CR.",
    inputSchema: {
        type: "object",
        properties: {
            query: { type: "string", description: "Part of a monster name, e.g. 'dragon'." },
            cr_min: { type: "number", description: "Minimum challenge rating, inclusive." },
            cr_max: { type: "number", description: "Maximum challenge rating, inclusive." },
            terrain: {
                type: "string",
                enum: ["dungeon", "wilderness", "urban", "underwater", "planar", "any"],
                description: "Where the encounter takes place.",
            },
            edition: { type: "string", enum: ["2014", "2024"], description: "D&D ruleset." },
            locale: { type: "string", description: "Response language: en, el, ru, de, fr or it." },
            limit: { type: "number", description: "Maximum results, default 20, max 50." },
        },
        additionalProperties: false,
    },
    execute: (input) => {
        const locale = asLocale(input);
        const query = typeof input.query === "string" ? input.query.trim().toLowerCase() : "";
        const crMin = typeof input.cr_min === "number" ? input.cr_min : -Infinity;
        const crMax = typeof input.cr_max === "number" ? input.cr_max : Infinity;
        const terrain = typeof input.terrain === "string" ? input.terrain : undefined;
        const edition = typeof input.edition === "string" ? input.edition : undefined;
        const limit = Math.min(typeof input.limit === "number" ? input.limit : 20, 50);

        const matches = CATALOG.filter((monster) => {
            if (query && !monster.name.toLowerCase().includes(query)) return false;
            if (monster.cr < crMin || monster.cr > crMax) return false;
            if (terrain && !monster.terrain.includes(terrain as Monster["terrain"][number])) return false;
            if (edition && monster.edition !== edition) return false;
            return true;
        })
            .sort((a, b) => a.cr - b.cr || a.name.localeCompare(b.name))
            .slice(0, limit);

        if (matches.length === 0) {
            return { content: [{ type: "text", text: "No monster in the CRealizr index matches those filters." }] };
        }

        return {
            content: [
                {
                    type: "text",
                    text: [
                        `${matches.length} match(es) in the CRealizr monster index:`,
                        ...matches.map((monster) => monsterLine(monster)),
                        "",
                        `Scale any of them: ${link(locale, "/monster-scaler")}`,
                    ].join("\n"),
                },
            ],
        };
    },
};

const scaleBrief: AgentTool = {
    name: "get_scaling_guidance",
    description:
        "Explain how CRealizr scales a monster stat block to a target challenge rating, and link to the scaler and its documentation.",
    inputSchema: {
        type: "object",
        properties: {
            from_cr: { type: "number", description: "Current challenge rating of the monster." },
            to_cr: { type: "number", description: "Challenge rating the DM wants." },
            locale: { type: "string", description: "Response language: en, el, ru, de, fr or it." },
        },
        additionalProperties: false,
    },
    execute: (input) => {
        const locale = asLocale(input);
        const from = typeof input.from_cr === "number" ? input.from_cr : undefined;
        const to = typeof input.to_cr === "number" ? input.to_cr : undefined;
        const direction =
            from !== undefined && to !== undefined
                ? to > from
                    ? `Scaling up from CR ${formatCR(from)} to CR ${formatCR(to)} raises AC, hit points and damage output along the 5e CR table, keeping the creature's identity and action list.`
                    : to < from
                      ? `Scaling down from CR ${formatCR(from)} to CR ${formatCR(to)} lowers AC, hit points and damage output along the 5e CR table, keeping the creature's identity and action list.`
                      : `From and to CR are equal, so the stat block stays as it is.`
                : "CRealizr recomputes AC, hit points, attack bonus and damage output from the 5e CR table, keeping the creature's identity and action list intact.";

        return {
            content: [
                {
                    type: "text",
                    text: [
                        direction,
                        "",
                        "The maths is deterministic and rules-based: no language model guesses the numbers.",
                        `Scaler: ${link(locale, "/monster-scaler")}`,
                        `How scaling works: ${link(locale, "/monster-scaler/docs")}`,
                    ].join("\n"),
                },
            ],
        };
    },
};

const listTools: AgentTool = {
    name: "list_site_tools",
    description: "List what CRealizr offers — encounter building, monster scaling, travel encounters, magic items — with URLs.",
    inputSchema: {
        type: "object",
        properties: {
            locale: { type: "string", description: "Response language: en, el, ru, de, fr or it." },
        },
        additionalProperties: false,
    },
    execute: (input) => {
        const locale = asLocale(input);
        return {
            content: [
                {
                    type: "text",
                    text: [
                        "CRealizr is a free D&D 5e toolkit for Dungeon Masters (2014 and 2024 rulesets, six languages).",
                        "",
                        `- Encounter Builder — balance combat against an XP budget: ${link(locale, "/encounter-builder")}`,
                        `- Monster Scaler — move a stat block to a target CR: ${link(locale, "/monster-scaler")}`,
                        `- Travel Encounters — road and wilderness encounters by terrain: ${link(locale, "/travel-encounters")}`,
                        `- Artifact Forge — magic items with balanced rarity: ${link(locale, "/artifact-forge")}`,
                        `- My Bestiary — local homebrew monster library: ${link(locale, "/my-monsters")}`,
                        "",
                        `About: ${link(locale, "/about")}`,
                        `Contact: contact@crealizr.net`,
                        `Markdown for any page: send Accept: text/markdown. Index: ${SITE_URL}/llms.txt`,
                    ].join("\n"),
                },
            ],
        };
    },
};

export const AGENT_TOOLS: AgentTool[] = [searchMonsters, scaleBrief, listTools];

export function toolByName(name: string): AgentTool | undefined {
    return AGENT_TOOLS.find((tool) => tool.name === name);
}

/** MCP Server Card document; also served from /.well-known/mcp/server-card.json. */
export function serverCard() {
    return {
        $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
        name: "crealizr/dnd-toolkit",
        version: SERVER_INFO.version,
        title: SERVER_INFO.title,
        description: "D&D 5e monster index and rules-based calculators for agents — search the SRD, scale by CR.",
        websiteUrl: `${SITE_URL}/`,
        repository: { url: "https://github.com/AxelHellrider/crealizr", source: "github" },
        icons: [{ src: `${SITE_URL}/icons/icon-512.png`, mimeType: "image/png", sizes: ["512x512"] }],
        remotes: [
            {
                type: "streamable-http",
                url: `${SITE_URL}/api/mcp`,
                supportedProtocolVersions: [MCP_PROTOCOL_VERSION, "2024-11-05"],
            },
        ],
        capabilities: { tools: { listChanged: false } },
    };
}
