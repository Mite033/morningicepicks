import { NextResponse } from "next/server";
import { ensureHistory } from "@/lib/service";
import { getProvider } from "@/lib/providers";
import type { HistoryResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await ensureHistory();
    const body: HistoryResponse = { items, sample: getProvider().name === "mock" };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[api/history]", err);
    return NextResponse.json({ error: "Could not load history." }, { status: 500 });
  }
}
