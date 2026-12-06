import type { GradedParlay, Slate, SlateResponse } from "./types";
import { getStore } from "./store";
import { getProvider } from "./providers";
import { gradeSlate, prepareSlate, publishSlate, refreshGoalies } from "./pipeline";
import { DEFAULT_TZ, addDays, inPublishWindow, localDateString, nextPublishTime, pastPublishTime } from "./tz";
import { pushConfigured, sendToAll } from "./push";

const PUSH_MESSAGE = { title: "Morning Ice Picks", body: "Today's 7:30 AM NHL Parlays are live.", url: "/" };

/** 6:30-ish job: pull data and stage a draft. Nothing is visible to users yet. */
export async function runPrepare(now = new Date(), force = false) {
  const store = getStore();
  const tz = DEFAULT_TZ;
  const date = localDateString(now, tz);
  const existing = await store.getSlate(date);
  if (existing && !force) return { date, action: "skipped", reason: "slate already exists", status: existing.status };
  const draft = await prepareSlate(date, getProvider(), tz, now);
  // Never downgrade a published slate back to draft.
  const toSave: Slate = existing?.status === "published" ? { ...draft, status: "published", publishedAt: existing.publishedAt } : draft;
  await store.saveSlate(toSave);
  return { date, action: "prepared", parlays: draft.parlays.length, games: draft.games.length };
}

/** 7:30 AM job: flip the staged draft to published and send the push alert. */
export async function runPublish(now = new Date(), force = false) {
  const store = getStore();
  const tz = DEFAULT_TZ;
  if (!force && !inPublishWindow(now, tz)) return { action: "skipped", reason: "outside the 7:30 AM local window" };
  const date = localDateString(now, tz);
  let slate = await store.getSlate(date);
  if (slate?.status === "published" && !force) return { date, action: "skipped", reason: "already published" };
  if (!slate) slate = await prepareSlate(date, getProvider(), tz, now);
  const published = publishSlate(slate, now);
  await store.saveSlate(published);
  const push = await sendToAll(PUSH_MESSAGE);
  return { date, action: "published", parlays: published.parlays.length, push };
}

/** Frequent daytime job: flip projected goalies to confirmed as lineups are announced. */
export async function runGoalies(now = new Date()) {
  const store = getStore();
  const date = localDateString(now, DEFAULT_TZ);
  const slate = await store.getSlate(date);
  if (!slate || slate.status !== "published") return { date, action: "skipped", reason: "no published slate" };
  const { slate: next, changed } = await refreshGoalies(slate, getProvider(), now);
  if (changed) await store.saveSlate(next);
  return { date, action: changed ? "updated" : "unchanged" };
}

/** Overnight job: grade yesterday's parlays. */
export async function runGrade(now = new Date(), date?: string) {
  const store = getStore();
  const target = date ?? addDays(localDateString(now, DEFAULT_TZ), -1);
  const slate = await store.getSlate(target);
  if (!slate || slate.status !== "published") return { date: target, action: "skipped", reason: "no published slate" };
  const results = await getProvider().getResults(slate);
  const graded = gradeSlate(slate, results);
  await store.saveGraded(graded);
  return { date: target, action: "graded", graded: graded.length, ungraded: slate.parlays.length - graded.length };
}

/**
 * Used by the app. Normally returns the latest published slate. Self-heals when
 * no slate exists yet (first run) or a scheduler missed the 7:30 AM publish.
 */
export async function ensureSlate(opts: { refresh?: boolean } = {}): Promise<SlateResponse> {
  const store = getStore();
  const provider = getProvider();
  const now = new Date();
  const tz = DEFAULT_TZ;
  const today = localDateString(now, tz);

  let latest = await store.getLatestPublished();
  const missed = latest && latest.date < today && pastPublishTime(now, tz);
  if (!latest || missed) {
    const draft = (await store.getSlate(today)) ?? (await prepareSlate(today, provider, tz, now));
    latest = publishSlate(draft, now);
    await store.saveSlate(latest);
  }

  if (opts.refresh && latest.date === today) {
    const { slate, changed } = await refreshGoalies(latest, provider, now);
    if (changed) {
      latest = slate;
      await store.saveSlate(latest);
    }
  }

  return {
    slate: latest,
    today,
    nextPublishAt: nextPublishTime(now, tz).toISOString(),
    timezone: tz,
    pushConfigured: pushConfigured(),
  };
}

/** History for the results tracker. With sample data, backfills two weeks so the page is never empty. */
export async function ensureHistory(): Promise<GradedParlay[]> {
  const store = getStore();
  const provider = getProvider();
  let items = await store.getHistory();
  if (items.length === 0 && provider.name === "mock") {
    const tz = DEFAULT_TZ;
    const today = localDateString(new Date(), tz);
    const all: GradedParlay[] = [];
    for (let i = 1; i <= 14; i++) {
      const date = addDays(today, -i);
      const slate = publishSlate(await prepareSlate(date, provider, tz, new Date()));
      all.push(...gradeSlate(slate, await provider.getResults(slate)));
    }
    await store.saveGraded(all);
    items = await store.getHistory();
  }
  return items;
}
