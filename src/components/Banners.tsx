"use client";

import { useEffect, useState, type ReactNode } from "react";
import { currentlySubscribed, enablePush, isIOS, isStandalone, pushSupported, type PushOutcome } from "@/lib/client-push";
import { useApp } from "./AppProvider";
import { Icon, type IconName } from "./Icon";

function Notice({ icon, tone = "muted", children }: { icon: IconName; tone?: "muted" | "caution"; children: ReactNode }) {
  return (
    <div className={`flex items-start gap-2.5 rounded border px-3 py-2.5 text-sm ${tone === "caution" ? "border-caution/40 bg-caution/10" : "border-line bg-surface"}`}>
      <Icon name={icon} className={`mt-0.5 h-[1.1rem] w-[1.1rem] ${tone === "caution" ? "text-caution" : "text-muted"}`} />
      <div className="min-w-0 flex-1 text-ink/90">{children}</div>
    </div>
  );
}

/** Sample-data and offline notices. (Freshness itself is shown in the header.) */
export function StatusBanners() {
  const { slate, offline } = useApp();
  if (!slate) return null;
  return (
    <div className="space-y-2">
      {offline && (
        <Notice icon="offline" tone="caution">
          <strong className="font-semibold">You&apos;re offline.</strong> These are your last saved picks. They&apos;ll update when you reconnect.
        </Notice>
      )}
      {slate.source === "mock" && (
        <Notice icon="info">
          <strong className="font-semibold">Sample data.</strong> Odds, injuries and stats are simulated until live data is connected. Don&apos;t bet on them.
        </Notice>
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
    if (!pushSupported() || Notification.permission === "denied") {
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
      enabled: "Alerts are on. You'll hear from us at 7:30 AM.",
      denied: "Notifications are blocked. Allow them in your browser or phone settings.",
      unsupported: "This browser doesn't support alerts.",
      "no-key": "Alerts aren't set up on the server yet.",
      error: "Couldn't turn on alerts. Try again.",
    };
    setMessage(text[result]);
    announce(text[result]);
    if (result === "enabled") updatePrefs({ pushDismissed: true });
    setState(result === "enabled" ? "hidden" : "ask");
  }

  if (state === "hidden" && !message) return null;

  return (
    <section aria-label="Daily alert" className="panel flex items-start gap-3 p-3 sm:p-4">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised">
        <Icon name="bell" className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold text-ink">Get the 7:30 AM alert</h2>
        <p className="text-sm text-muted">
          {state === "ios"
            ? "On iPhone: tap Share, then Add to Home Screen, and open the app from there. Then you can turn on alerts."
            : "One notification each morning when the slate is live."}
        </p>
        {message && (
          <p role="status" className="mt-1 text-sm font-semibold text-ink">
            {message}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          {state !== "ios" && state !== "hidden" && (
            <button type="button" className="btn btn-primary" onClick={turnOn} disabled={state === "busy"}>
              {state === "busy" ? "Turning on" : "Turn on alerts"}
            </button>
          )}
          <button type="button" className="btn btn-quiet text-muted" onClick={() => updatePrefs({ pushDismissed: true })}>
            {state === "hidden" ? "Close" : "Not now"}
          </button>
        </div>
      </div>
    </section>
  );
}

export function Disclaimer({ full = false }: { full?: boolean }) {
  return (
    <aside aria-label="Responsible gaming" className={`text-sm text-muted ${full ? "panel p-4 sm:p-5" : "mt-10 border-t border-line pt-5"}`}>
      <p className="flex items-center gap-2 font-semibold text-ink">
        <Icon name="shield" className="h-4 w-4" />
        Informational picks only
      </p>
      <p className="mt-1 max-w-[70ch]">
        Morning Ice Picks doesn&apos;t accept or place bets, and no pick is a sure thing. You must be of legal betting age (21+ in most U.S. states) and in a
        state where sports betting is legal.
        {full && " Only wager what you can afford to lose, and set limits before you play. Parlays are high-variance: even high-confidence tickets lose often."}
      </p>
      <p className="mt-1">
        Gambling problem? Call or text{" "}
        <a className="-my-3 inline-flex min-h-tap items-center font-semibold text-ink underline underline-offset-2" href="tel:18004262537">
          1-800-GAMBLER
        </a>
        .
      </p>
    </aside>
  );
}
