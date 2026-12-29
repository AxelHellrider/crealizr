import { NextResponse } from "next/server";
import { serverCard } from "@/app/lib/agentTools";

/** MCP spec: the card lives at `<streamable-http-url>/server-card`. */
export function GET() {
    return NextResponse.json(serverCard(), {
        headers: {
            "access-control-allow-origin": "*",
            "cache-control": "public, max-age=3600",
        },
    });
}
