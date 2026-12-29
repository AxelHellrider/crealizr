import { describe, expect, it } from "vitest";
import { AGENT_TOOLS, serverCard, toolByName } from "@/app/lib/agentTools";
import { pageMarkdown } from "@/app/lib/markdown";

describe("agent tools", () => {
    it("exposes a name, description and JSON schema for every tool", () => {
        expect(AGENT_TOOLS.length).toBeGreaterThan(0);
        for (const tool of AGENT_TOOLS) {
            expect(tool.name).toMatch(/^[a-z_]+$/);
            expect(tool.description.length).toBeGreaterThan(20);
            expect(tool.inputSchema).toMatchObject({ type: "object" });
        }
    });

    it("returns a JSON-RPC friendly text payload", () => {
        const tool = toolByName("search_monsters");
        expect(tool).toBeDefined();
        const result = tool!.execute({ query: "goblin", limit: 5 });
        expect(result.content[0].type).toBe("text");
        expect(result.content[0].text).toContain("Goblin");
    });

    it("filters by challenge rating and respects the result limit", () => {
        const tool = toolByName("search_monsters")!;
        const text = tool.execute({ cr_min: 5, cr_max: 5, limit: 2 }).content[0].text;
        expect(text).toMatch(/^2 match/);
    });

    it("reports an empty index result instead of throwing", () => {
        const tool = toolByName("search_monsters")!;
        expect(tool.execute({ query: "no-such-monster-xyz" }).content[0].text).toContain("No monster");
    });

    it("publishes a server card pointing at the MCP endpoint", () => {
        const card = serverCard();
        expect(card.name).toContain("/");
        expect(card.remotes[0].url).toBe("https://crealizr.net/api/mcp");
        expect(card.remotes[0].type).toBe("streamable-http");
    });
});

describe("markdown representation", () => {
    it("renders the homepage with tools and contact details", async () => {
        const markdown = await pageMarkdown("en", "");
        expect(markdown).toBeTruthy();
        expect(markdown!).toMatch(/^# CRealizr/);
        expect(markdown!).toContain("https://crealizr.net/en/monster-scaler");
        expect(markdown!).toContain("contact@crealizr.net");
    });

    it("converts a documentation page's HTML sections to Markdown", async () => {
        const markdown = await pageMarkdown("en", "/monster-scaler/docs");
        expect(markdown!).toContain("## ");
        expect(markdown!).toContain("`CR`");
        expect(markdown!).not.toContain("<li>");
        expect(markdown!).not.toContain("<code>");
    });

    it("localizes the page title", async () => {
        const german = await pageMarkdown("de", "/privacy");
        const english = await pageMarkdown("en", "/privacy");
        expect(german).not.toBe(english);
        expect(german!).toContain("https://crealizr.net/de/privacy");
    });

    it("returns null for paths without a Markdown equivalent", async () => {
        expect(await pageMarkdown("en", "/no-such-page")).toBeNull();
    });
});
