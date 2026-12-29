import { NextRequest, NextResponse } from "next/server";
import { AGENT_TOOLS, MCP_PROTOCOL_VERSION, SERVER_INFO, serverCard, toolByName } from "@/app/lib/agentTools";

const CORS_HEADERS = {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, mcp-protocol-version, mcp-session-id, authorization",
    "cache-control": "no-store",
};

type JsonRpcId = string | number | null;

const ok = (id: JsonRpcId, result: unknown) => ({ jsonrpc: "2.0", id, result });
const fail = (id: JsonRpcId, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

function toolList() {
    return AGENT_TOOLS.map((tool) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
    }));
}

function handle(message: Record<string, unknown>): Record<string, unknown> | null {
    const id = (message.id ?? null) as JsonRpcId;
    const method = message.method;

    if (typeof method !== "string") {
        return fail(id, -32600, "Invalid Request");
    }

    if (method.startsWith("notifications/")) {
        return null;
    }

    switch (method) {
        case "initialize":
            return ok(id, {
                protocolVersion: MCP_PROTOCOL_VERSION,
                capabilities: { tools: { listChanged: false } },
                serverInfo: SERVER_INFO,
                instructions:
                    "CRealizr is a D&D 5e toolkit for Dungeon Masters. Use search_monsters to look up SRD monsters, then link the DM to the scaler or encounter builder.",
            });
        case "ping":
            return ok(id, {});
        case "tools/list":
            return ok(id, { tools: toolList() });
        case "tools/call": {
            const params = (message.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
            const tool = params.name ? toolByName(params.name) : undefined;
            if (!tool) {
                return fail(id, -32602, `Unknown tool: ${params.name ?? "(none)"}`);
            }
            try {
                return ok(id, tool.execute(params.arguments ?? {}));
            } catch (error) {
                return ok(id, {
                    content: [{ type: "text", text: error instanceof Error ? error.message : "Tool execution failed." }],
                    isError: true,
                });
            }
        }
        default:
            return fail(id, -32601, `Method not found: ${method}`);
    }
}

export function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/** Discovery helpers: the card, and a plain-English capability list, for clients that GET before POSTing. */
export function GET() {
    return NextResponse.json(
        { ...serverCard(), transport: { type: "streamable-http", url: `${serverCard().websiteUrl}api/mcp` }, tools: toolList() },
        { headers: CORS_HEADERS },
    );
}

export async function POST(request: NextRequest) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(fail(null, -32700, "Parse error"), { status: 400, headers: CORS_HEADERS });
    }

    const messages = Array.isArray(body) ? body : [body];
    const responses: Record<string, unknown>[] = [];

    for (const message of messages) {
        if (!message || typeof message !== "object") {
            responses.push(fail(null, -32600, "Invalid Request"));
            continue;
        }
        const response = handle(message as Record<string, unknown>);
        if (response) responses.push(response);
    }

    if (responses.length === 0) {
        return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
    }

    return NextResponse.json(Array.isArray(body) ? responses : responses[0], { headers: CORS_HEADERS });
}
