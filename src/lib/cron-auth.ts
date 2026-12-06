import { NextResponse } from "next/server";

/**
 * Cron endpoints accept `Authorization: Bearer <CRON_SECRET>` (what Vercel Cron sends),
 * or `?secret=` for external schedulers. With no CRON_SECRET set they are open only in dev.
 */
export function authorizeCron(req: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
    }
    return null;
  }
  const header = req.headers.get("authorization");
  const query = new URL(req.url).searchParams.get("secret");
  if (header === `Bearer ${secret}` || query === secret) return null;
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
