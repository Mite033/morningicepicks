import { promises as fs } from "fs";
import path from "path";
import os from "os";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { GradedParlay, Slate } from "./types";

export interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface Store {
  getSlate(date: string): Promise<Slate | null>;
  saveSlate(slate: Slate): Promise<void>;
  getLatestPublished(): Promise<Slate | null>;
  getHistory(limit?: number): Promise<GradedParlay[]>;
  saveGraded(items: GradedParlay[]): Promise<void>;
  hasGraded(date: string): Promise<boolean>;
  savePushSub(sub: PushSub): Promise<void>;
  removePushSub(endpoint: string): Promise<void>;
  listPushSubs(): Promise<PushSub[]>;
}

/* ------------------------------------------------------------------ */
/* File store: zero-config fallback for local dev and demos.          */
/* On serverless hosts the disk is ephemeral, so use Supabase there.  */
/* ------------------------------------------------------------------ */

class FileStore implements Store {
  private dir: string;
  constructor() {
    this.dir = process.env.DATA_DIR || (process.env.VERCEL ? path.join(os.tmpdir(), "mip-data") : path.join(process.cwd(), ".data"));
  }
  private async read<T>(name: string, fallback: T): Promise<T> {
    try {
      return JSON.parse(await fs.readFile(path.join(this.dir, name), "utf8")) as T;
    } catch {
      return fallback;
    }
  }
  private async write(name: string, data: unknown) {
    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(path.join(this.dir, name), JSON.stringify(data));
  }
  async getSlate(date: string) {
    const all = await this.read<Record<string, Slate>>("slates.json", {});
    return all[date] ?? null;
  }
  async saveSlate(slate: Slate) {
    const all = await this.read<Record<string, Slate>>("slates.json", {});
    all[slate.date] = slate;
    const keep = Object.keys(all).sort().slice(-30);
    await this.write("slates.json", Object.fromEntries(keep.map((k) => [k, all[k]])));
  }
  async getLatestPublished() {
    const all = await this.read<Record<string, Slate>>("slates.json", {});
    const dates = Object.keys(all).sort().reverse();
    for (const d of dates) if (all[d].status === "published") return all[d];
    return null;
  }
  async getHistory(limit = 400) {
    const items = await this.read<GradedParlay[]>("history.json", []);
    return items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, limit);
  }
  async saveGraded(items: GradedParlay[]) {
    const existing = await this.read<GradedParlay[]>("history.json", []);
    const map = new Map(existing.map((g) => [g.id, g]));
    for (const g of items) map.set(g.id, g);
    await this.write("history.json", [...map.values()]);
  }
  async hasGraded(date: string) {
    const items = await this.read<GradedParlay[]>("history.json", []);
    return items.some((g) => g.date === date);
  }
  async savePushSub(sub: PushSub) {
    const subs = await this.read<PushSub[]>("push.json", []);
    await this.write("push.json", [...subs.filter((s) => s.endpoint !== sub.endpoint), sub]);
  }
  async removePushSub(endpoint: string) {
    const subs = await this.read<PushSub[]>("push.json", []);
    await this.write("push.json", subs.filter((s) => s.endpoint !== endpoint));
  }
  async listPushSubs() {
    return this.read<PushSub[]>("push.json", []);
  }
}

/* ------------------------------------------------------------------ */
/* Supabase store (see supabase/schema.sql)                           */
/* ------------------------------------------------------------------ */

class SupabaseStore implements Store {
  private db: SupabaseClient;
  constructor(url: string, key: string) {
    this.db = createClient(url, key, { auth: { persistSession: false } });
  }
  private check<T>(res: { data: T | null; error: { message: string } | null }): T | null {
    if (res.error) throw new Error(res.error.message);
    return res.data;
  }
  async getSlate(date: string) {
    const row = this.check(await this.db.from("slates").select("payload").eq("date", date).maybeSingle());
    return (row as { payload: Slate } | null)?.payload ?? null;
  }
  async saveSlate(slate: Slate) {
    this.check(
      await this.db.from("slates").upsert({
        date: slate.date,
        status: slate.status,
        published_at: slate.publishedAt ?? null,
        payload: slate,
      }),
    );
  }
  async getLatestPublished() {
    const rows = this.check(
      await this.db.from("slates").select("payload").eq("status", "published").order("date", { ascending: false }).limit(1),
    ) as { payload: Slate }[] | null;
    return rows?.[0]?.payload ?? null;
  }
  async getHistory(limit = 400) {
    const rows = this.check(
      await this.db.from("graded_parlays").select("payload").order("date", { ascending: false }).limit(limit),
    ) as { payload: GradedParlay }[] | null;
    return (rows ?? []).map((r) => r.payload);
  }
  async saveGraded(items: GradedParlay[]) {
    if (items.length === 0) return;
    this.check(
      await this.db.from("graded_parlays").upsert(
        items.map((g) => ({
          id: g.id,
          date: g.date,
          sport: g.sport,
          tier: g.tier,
          result: g.result,
          units: g.units,
          payload: g,
        })),
      ),
    );
  }
  async hasGraded(date: string) {
    const res = await this.db.from("graded_parlays").select("id", { count: "exact", head: true }).eq("date", date);
    if (res.error) throw new Error(res.error.message);
    return (res.count ?? 0) > 0;
  }
  async savePushSub(sub: PushSub) {
    this.check(await this.db.from("push_subscriptions").upsert({ endpoint: sub.endpoint, payload: sub }));
  }
  async removePushSub(endpoint: string) {
    this.check(await this.db.from("push_subscriptions").delete().eq("endpoint", endpoint));
  }
  async listPushSubs() {
    const rows = this.check(await this.db.from("push_subscriptions").select("payload")) as { payload: PushSub }[] | null;
    return (rows ?? []).map((r) => r.payload);
  }
}

let cached: Store | null = null;
export function getStore(): Store {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached = url && key ? new SupabaseStore(url, key) : new FileStore();
  return cached;
}
