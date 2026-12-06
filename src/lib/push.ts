import webpush from "web-push";
import { getStore } from "./store";

export function pushConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export interface PushResult {
  configured: boolean;
  sent: number;
  removed: number;
  failed: number;
}

export async function sendToAll(payload: { title: string; body: string; url?: string }): Promise<PushResult> {
  if (!pushConfigured()) return { configured: false, sent: 0, removed: 0, failed: 0 };
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@example.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const store = getStore();
  const subs = await store.listPushSubs();
  let sent = 0;
  let removed = 0;
  let failed = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 60 * 60 * 6 });
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await store.removePushSub(sub.endpoint);
          removed++;
        } else {
          failed++;
        }
      }
    }),
  );
  return { configured: true, sent, removed, failed };
}
