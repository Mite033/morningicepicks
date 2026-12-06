"use client";

import { useEffect, useState, type ReactNode } from "react";
import { NHL_TEAM_LIST } from "@/lib/nhl-teams";
import { fmtDateTime, fmtTime } from "@/lib/format";
import { currentlySubscribed, disablePush, enablePush, isIOS, isStandalone, pushSupported, type PushOutcome } from "@/lib/client-push";
import { useApp, type TextScale, type ThemePref } from "@/components/AppProvider";
import { Disclaimer } from "@/components/Banners";
import { Icon, type IconName } from "@/components/Icon";
import { TeamTile } from "@/components/Team";

function Section({ id, title, description, children, aside, className = "" }: { id: string; title: string; description?: string; children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`panel p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id={id} className="section-title">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function SwitchRow({ label, description, checked, onChange, disabled }: { label: string; description?: string; checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      disabled={disabled}
      className="flex min-h-tap w-full items-center gap-4 rounded py-2 text-left disabled:opacity-60"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </span>
      <span className="sr-only">{checked ? "On" : "Off"}</span>
      <span aria-hidden="true" className={`relative h-8 w-14 shrink-0 rounded-full border transition-colors ${checked ? "border-goal bg-goal" : "border-line bg-raised"}`}>
        <span
          className={`absolute top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-surface shadow-lift transition-[left] duration-200 ${checked ? "left-[1.6rem]" : "left-1"}`}
        >
          {checked && <Icon name="check" className="h-3.5 w-3.5 text-goal" />}
        </span>
      </span>
    </button>
  );
}

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; text: string; icon?: IconName; preview?: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="segmented" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className="segment flex-col gap-0.5 py-2">
          {o.icon && <Icon name={o.icon} className="h-5 w-5" />}
          {o.preview}
          <span className="text-xs">{o.text}</span>
        </button>
      ))}
    </div>
  );
}

const PUSH_TEXT: Record<PushOutcome, string> = {
  enabled: "Alerts are on. You'll get one at 7:30 AM.",
  denied: "Notifications are blocked. Allow them in your browser or phone settings, then try again.",
  unsupported: "This browser doesn't support alerts.",
  "no-key": "Alerts aren't set up on the server yet.",
  error: "Couldn't change alerts. Try again.",
};

export default function SettingsPage() {
  const { prefs, updatePrefs, toggleFavorite, meta, slate, announce } = useApp();
  const [pushOn, setPushOn] = useState<boolean>(false);
  const [busy, setBusy] = useState(false);
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  const [needsInstall, setNeedsInstall] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setNeedsInstall(isIOS() && !isStandalone());
    setSupported(pushSupported());
    void currentlySubscribed().then(setPushOn);
  }, []);

  async function togglePush() {
    setBusy(true);
    if (pushOn) {
      await disablePush();
      setPushOn(false);
      setPushMsg("Alerts are off.");
      announce("Alerts are off.");
    } else {
      const r = await enablePush();
      setPushOn(r === "enabled");
      setPushMsg(PUSH_TEXT[r]);
      announce(PUSH_TEXT[r]);
    }
    setBusy(false);
  }

  const favCount = prefs.favorites.length;

  return (
    <div>
      <header>
        <h1 className="font-display text-[2.25rem] leading-[0.95] text-ink sm:text-4xl">Settings</h1>
      </header>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <Section
          className="order-last lg:order-none"
          id="teams"
          title="Your NHL teams"
          description={favCount ? `${favCount} starred. Their games and picks show first.` : "Star teams to see their games and picks first."}
          aside={
            favCount > 0 ? (
              <button type="button" className="btn btn-quiet shrink-0 px-3 text-muted" onClick={() => updatePrefs({ favorites: [] })}>
                Clear
              </button>
            ) : undefined
          }
        >
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {NHL_TEAM_LIST.map((t) => {
              const on = prefs.favorites.includes(t.abbr);
              return (
                <li key={t.abbr}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggleFavorite(t.abbr)}
                    className={`flex min-h-tap w-full items-center gap-3 rounded border px-2 py-1.5 text-left transition-colors ${
                      on ? "border-ice/60 bg-ice/10" : "border-transparent hover:bg-raised"
                    }`}
                  >
                    <TeamTile abbr={t.abbr} sport="NHL" size="sm" />
                    <span className="min-w-0 flex-1 truncate font-semibold text-ink">{t.name}</span>
                    <Icon name="star" filled={on} className={`h-5 w-5 ${on ? "text-ice" : "text-muted/60"}`} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>

        <div className="space-y-5 lg:sticky lg:top-24">
          <Section id="alerts" title="Morning alert">
            <SwitchRow
              label="7:30 AM notification"
              description="“Today's 7:30 AM NHL Parlays are live.”"
              checked={pushOn}
              onChange={togglePush}
              disabled={busy || needsInstall || !supported}
            />
            {needsInstall && <p className="mt-1 text-sm text-muted">On iPhone, add this app to your Home Screen (Share, then Add to Home Screen) and open it from there to turn on alerts.</p>}
            {!needsInstall && !supported && <p className="mt-1 text-sm text-muted">This browser doesn&apos;t support alerts.</p>}
            {pushMsg && (
              <p role="status" className="mt-1 text-sm font-semibold text-ink">
                {pushMsg}
              </p>
            )}
          </Section>

          <Section id="display" title="Display">
            <p className="mb-1.5 text-sm font-semibold text-ink">Theme</p>
            <Choice<ThemePref>
              label="Theme"
              value={prefs.theme}
              onChange={(theme) => updatePrefs({ theme })}
              options={[
                { value: "system", text: "Auto", icon: "auto" },
                { value: "light", text: "Light", icon: "sun" },
                { value: "dark", text: "Dark", icon: "moon" },
              ]}
            />
            <p className="mb-1.5 mt-4 text-sm font-semibold text-ink">Text size</p>
            <Choice<TextScale>
              label="Text size"
              value={prefs.textScale}
              onChange={(textScale) => updatePrefs({ textScale })}
              options={([100, 115, 130, 150] as TextScale[]).map((v, i) => ({
                value: v,
                text: ["Default", "Large", "Larger", "Largest"][i],
                preview: (
                  <span aria-hidden="true" className="font-display leading-none" style={{ fontSize: `${0.95 + i * 0.2}rem` }}>
                    Aa
                  </span>
                ),
              }))}
            />
            <p className="mt-2 text-xs text-muted">Adds to your phone&apos;s own text size setting.</p>
            <div className="mt-3 border-t border-line pt-2">
              <SwitchRow
                label="Goalie status"
                description="Show confirmed or projected starters on NHL games."
                checked={prefs.showGoalies}
                onChange={() => updatePrefs({ showGoalies: !prefs.showGoalies })}
              />
            </div>
          </Section>

          <Section id="data" title="Data and updates">
            <dl className="divide-y divide-line text-sm">
              {[
                ["Source", slate ? (slate.source === "mock" ? "Sample data (not live)" : "Live odds and stats") : "—"],
                ["Last updated", slate ? fmtDateTime(slate.updatedAt) : "—"],
                ["Next slate", meta ? `${fmtTime(meta.nextPublishAt)} daily` : "—"],
                ["Time zone", meta?.timezone.replace("_", " ") ?? "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>
      </div>

      <div className="mt-5">
        <Disclaimer full />
      </div>
    </div>
  );
}
