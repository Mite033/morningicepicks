import { NextResponse } from "next/server";
import { ensureSlate } from "@/lib/service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const refresh = new URL(req.url).searchParams.get("fresh") === "1";
    const data = await ensureSlate({ refresh });
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[api/slate]", err);
    return NextResponse.json({ error: "Could not load today's slate." }, { status: 500 });
  }
}
