"use client";

import { useEffect, useState, type ReactNode } from "react";
import { NHL_TEAM_LIST } from "@/lib/nhl-teams";
import { fmtDateTime } from "@/lib/format";
import { currentlySubscribed, disablePush, enablePush, pushSupported } from "@/lib/client-push";
import { useApp, type TextScale, type ThemePref } from "@/components/AppProvider";
import { Disclaimer } from "@/components/Banners";
import { Icon } from "@/components/Icon";

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; text: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className="btn"
        >
          {value === o.value && <Icon name="check" className="h-5 w-5" />}
          {o.text}
        </button>
      ))}
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="card space-y-3">
      <h2 id={id} className="text-xl font-extrabold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const { prefs, updatePrefs, toggleFavorite, meta, slate, announce } = useApp();
  const [pushOn, setPushOn] = useState<boolean | null>(null);
  const [pushMsg, setPushMsg] = useState<string | null>(null);

  useEffect(() => {
    void currentlySubscribed().then(setPushOn);
  }, []);

  async function togglePush() {
    if (pushOn) {
      await disablePush();
      setPushOn(false);
      setPushMsg("Alerts are off.");
    } else {
      const r = await enablePush();
      setPushOn(r === "enabled");
      setPushMsg(
        {
          enabled: "Alerts are on. You'll be notified at 7:30 AM.",
          denied: "Notifications are blocked in your browser or phone settings.",
          unsupported: "This browser doesn't support push alerts. On iPhone, add the app to your Home Screen first.",
          "no-key": "Alerts aren't set up on this server yet (VAPID keys are missing).",
          error: "Couldn't change alerts. Please try again.",
        }[r],
      );
    }
    announce("Alert setting updated.");
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-black">Settings</h1>
      </header>

      <Section id="fav" title="Favorite NHL teams">
        <p className="text-base">Starred teams&apos; games and picks are highlighted first. {prefs.favorites.length} selected.</p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {NHL_TEAM_LIST.map((t) => {
            const on = prefs.favorites.includes(t.abbr);
            return (
              <li key={t.abbr}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggleFavorite(t.abbr)}
                  className={`flex min-h-tap w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left text-base font-semibold ${
                    on ? "border-brand bg-surface2" : "border-line bg-surface"
                  }`}
                >
                  <Icon name="star" filled={on} className={`h-6 w-6 shrink-0 ${on ? "" : "opacity-60"}`} />
                  <span className="flex-1">{t.name}</span>
                  <span className="text-sm font-bold text-muted">{on ? "Starred" : t.abbr}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="alerts" title="7:30 AM alert">
        <p className="text-base">&ldquo;Today&apos;s 7:30 AM NHL Parlays are live.&rdquo;</p>
        {pushSupported() || pushOn !== null ? (
          <button type="button" className="btn btn-primary" onClick={togglePush} aria-pressed={Boolean(pushOn)}>
            <Icon name="bell" className="h-5 w-5" />
            {pushOn ? "Alerts on (tap to turn off)" : "Turn on alerts"}
          </button>
        ) : (
          <p className="text-base">Alerts need a supported browser. On iPhone, add this app to your Home Screen first.</p>
        )}
        {pushMsg && (
          <p role="status" className="text-base font-bold">
            {pushMsg}
          </p>
        )}
      </Section>

      <Section id="display" title="Display">
        <p className="text-base font-bold">Theme</p>
        <Segmented<ThemePref>
          label="Theme"
          value={prefs.theme}
          onChange={(theme) => updatePrefs({ theme })}
          options={[
            { value: "system", text: "Auto" },
            { value: "light", text: "Light" },
            { value: "dark", text: "Dark" },
          ]}
        />
        <p className="pt-2 text-base font-bold">Text size</p>
        <Segmented<TextScale>
          label="Text size"
          value={prefs.textScale}
          onChange={(textScale) => updatePrefs({ textScale })}
          options={[
            { value: 100, text: "Normal" },
            { value: 115, text: "Large" },
            { value: 130, text: "Larger" },
            { value: 150, text: "Largest" },
          ]}
        />
        <p className="text-sm text-muted">This is on top of your phone&apos;s own text size setting.</p>
      </Section>

      <Section id="goalies" title="NHL goalie badges">
        <button
          type="button"
          role="switch"
          aria-checked={prefs.showGoalies}
          onClick={() => updatePrefs({ showGoalies: !prefs.showGoalies })}
          className="btn w-full justify-between"
        >
          <span>Show &ldquo;Confirmed&rdquo; / &ldquo;Projected&rdquo; goalie badges</span>
          <span className="chip chip-muted">{prefs.showGoalies ? "On" : "Off"}</span>
        </button>
      </Section>

      <Section id="about" title="About the data">
        <ul className="space-y-1 text-base">
          <li>
            <strong>Time zone:</strong> {meta?.timezone ?? "—"}
          </li>
          <li>
            <strong>Last updated:</strong> {slate ? fmtDateTime(slate.updatedAt) : "—"}
          </li>
          <li>
            <strong>Data source:</strong> {slate ? (slate.source === "mock" ? "Sample data (no live API keys yet)" : "Live odds & stats") : "—"}
          </li>
        </ul>
      </Section>

      <Disclaimer full />
    </div>
  );
}
