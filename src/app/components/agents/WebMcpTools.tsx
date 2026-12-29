"use client";

import { useEffect } from "react";

type WebMcpTool = {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    execute: (input: Record<string, unknown>) => unknown;
};

type ModelContext = {
    registerTool?: (tool: WebMcpTool) => unknown;
    unregisterTool?: (name: string) => void;
};

/**
 * Registers CRealizr's tools with in-browser agents via WebMCP
 * (`navigator.modelContext`). The tool implementations are imported lazily so
 * the monster catalogue stays out of the initial bundle, and nothing happens
 * in browsers that do not expose the API.
 */
export function WebMcpTools() {
    useEffect(() => {
        const modelContext = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
        const registerTool = modelContext?.registerTool?.bind(modelContext);
        if (!registerTool) return;

        let cancelled = false;
        const registered: string[] = [];

        void import("@/app/lib/agentTools")
            .then(({ AGENT_TOOLS }) => {
                if (cancelled) return;
                for (const tool of AGENT_TOOLS) {
                    try {
                        void registerTool({
                            name: tool.name,
                            description: tool.description,
                            inputSchema: tool.inputSchema,
                            execute: tool.execute,
                        });
                        registered.push(tool.name);
                    } catch {
                        // A hostile or partial implementation must not break the page.
                    }
                }
            })
            .catch(() => undefined);

        return () => {
            cancelled = true;
            if (!modelContext?.unregisterTool) return;
            for (const name of registered) {
                try {
                    modelContext.unregisterTool(name);
                } catch {
                    // ignore
                }
            }
        };
    }, []);

    return null;
}
