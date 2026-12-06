"use client";

import { useEffect, useState, type ReactNode } from "react";
import { fmtDay, fmtTime } from "@/lib/format";
import { currentlySubscribed, enablePush, isIOS, isStandalone, pushSupported, type PushOutcome } from "@/lib/client-push";
import { useApp } from "./AppProvider";
import { Icon, type IconName } from "./Icon";

function Banner({ icon, tone = "muted", children }: { icon: IconName; tone?: "muted" | "warn" | "brand"; children: ReactNode }) {
  const cls = { muted: "border-line", warn: "border-warn", brand: "border-brand" }[tone];
  return (
    <div className={`flex items-start gap-3 rounded-xl border-2 bg-surface p-3 text-base ${cls}`}>
      <Icon name={icon} className="mt-0.5 h-6 w-6" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Sample-data, stale-slate and offline notices, each with an icon + text. */
export function StatusBanners() {
  const { slate, meta, offline } = useApp();
  if (!slate) return null;
  const stale = meta && slate.date < meta.today;
  return (
    <div className="space-y-2">
      {offline && (
        <Banner icon="warning" tone="warn">
          <strong>You&apos;re offline.</strong> Showing your last saved picks.
        </Banner>
      )}
      {stale && meta && (
        <Banner icon="clock" tone="brand">
          <strong>These are picks from {fmtDay(slate.date)}.</strong> Today&apos;s slate publishes at {fmtTime(meta.nextPublishAt)} your time.
        </Banner>
      )}
      {slate.source === "mock" && (
        <Banner icon="info">
          <strong>Sample data.</strong> Odds, injuries and stats are simulated until live API keys are connected.
        </Banner>
      )}
    </div>
  );
}

type PushState = "hidden" | "ask" | "ios" | "busy";

export function PushBanner() {
  const { hydrated, prefs, updatePrefs, announce } = useApp();
  const [state, setState] = useState<PushState>("hidden");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (prefs.pushDismissed) {
      setState("hidden");
      return;
    }
    if (isIOS() && !isStandalone()) {
      setState("ios");
      return;
    }
    if (!pushSupported()) {
      setState("hidden");
      return;
    }
    if (Notification.permission === "denied") {
      setState("hidden");
      return;
    }
    if (Notification.permission === "granted") {
      void currentlySubscribed().then((sub) => setState(sub ? "hidden" : "ask"));
      return;
    }
    setState("ask");
  }, [hydrated, prefs.pushDismissed]);

  async function turnOn() {
    setState("busy");
    const result: PushOutcome = await enablePush();
    const text: Record<PushOutcome, string> = {
      enabled: "Alerts are on. You'll get a notification at 7:30 AM when the slate is live.",
      denied: "Notifications are blocked. You can allow them in your browser or phone settings.",
      unsupported: "This browser doesn't support push alerts.",
      "no-key": "Alerts aren't set up on this server yet (VAPID keys are missing).",
      error: "Couldn't turn on alerts. Please try again.",
    };
    setMessage(text[result]);
    announce(text[result]);
    if (result === "enabled") updatePrefs({ pushDismissed: true });
    setState(result === "enabled" ? "hidden" : "ask");
  }

  if (state === "hidden" && !message) return null;

  return (
    <section aria-label="Daily alert" className="card border-brand">
      <div className="flex items-start gap-3">
        <Icon name="bell" className="mt-0.5 h-7 w-7" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold">Get the 7:30 AM alert</h2>
          {state === "ios" ? (
            <p className="mt-1 text-base">
              On iPhone, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>, and open the app from your Home Screen. After that you can turn on alerts here.
            </p>
          ) : (
            <p className="mt-1 text-base">&ldquo;Today&apos;s 7:30 AM NHL Parlays are live.&rdquo; Delivered to this device every morning.</p>
          )}
          {message && (
            <p role="status" className="mt-2 text-base font-bold">
              {message}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {state !== "ios" && state !== "hidden" && (
              <button type="button" className="btn btn-primary" onClick={turnOn} disabled={state === "busy"}>
                {state === "busy" ? "Working…" : "Turn on alerts"}
              </button>
            )}
            <button type="button" className="btn" onClick={() => updatePrefs({ pushDismissed: true })}>
              {state === "hidden" ? "Close" : "Not now"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Disclaimer({ full = false }: { full?: boolean }) {
  return (
    <aside aria-label="Responsible gaming" className="mt-8 rounded-xl border-2 border-line bg-surface2 p-4 text-base">
      <p className="font-extrabold">Informational picks only</p>
      <p className="mt-1">
        Morning Ice Picks does not accept or place bets. Nothing here is a guarantee of results or financial advice. You must be of legal betting age
        (21+ in most U.S. states) and located where sports betting is legal.
      </p>
      {full && (
        <p className="mt-2">
          Only wager what you can afford to lose and set limits before you play. Parlays are high-variance: even our &ldquo;High Confidence&rdquo; picks lose
          often.
        </p>
      )}
      <p className="mt-2">
        Gambling problem? Call or text{" "}
        <a className="font-extrabold underline" href="tel:18004262537">
          1-800-GAMBLER
        </a>{" "}
        (1-800-426-2537).
      </p>
    </aside>
  );
}
