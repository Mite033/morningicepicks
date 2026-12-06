import { NextResponse } from "next/server";
import { authorizeCron } from "@/lib/cron-auth";
import { runGoalies, runGrade, runPrepare, runPublish } from "@/lib/service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/cron/prepare   ~6:30 AM local  - fetch data, stage draft
 * GET /api/cron/publish   7:30 AM local   - publish + push alert (add ?force=1 to test)
 * GET /api/cron/goalies   every 30 min    - confirm starting goalies
 * GET /api/cron/grade     overnight       - grade yesterday's parlays (?date=YYYY-MM-DD to regrade)
 */
export async function GET(req: Request, { params }: { params: { job: string } }) {
  const denied = authorizeCron(req);
  if (denied) return denied;
  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "1";
  const now = new Date();
  try {
    switch (params.job) {
      case "prepare":
        return NextResponse.json(await runPrepare(now, force));
      case "publish":
        return NextResponse.json(await runPublish(now, force));
      case "goalies":
        return NextResponse.json(await runGoalies(now));
      case "grade":
        return NextResponse.json(await runGrade(now, url.searchParams.get("date") ?? undefined));
      default:
        return NextResponse.json({ error: "Unknown job" }, { status: 404 });
    }
  } catch (err) {
    console.error(`[cron/${params.job}]`, err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
