"use client";

import { fmtDateTime } from "@/lib/format";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";

export function SlateHeader() {
  const { slate, refresh, refreshing } = useApp();
  const updated = slate ? fmtDateTime(slate.updatedAt) : null;
  return (
    <header className="mb-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black leading-tight">
            <Icon name="puck" className="h-8 w-8" />
            Morning Ice Picks
          </h1>
          <p className="mt-1 text-base text-muted">
            <span className="font-bold text-ink">Last updated:</span> {updated ?? "—"}
          </p>
        </div>
        <button type="button" className="btn shrink-0" onClick={() => void refresh(true)} disabled={refreshing} aria-label="Refresh picks">
          <Icon name="refresh" className={`h-5 w-5 ${refreshing ? "animate-spin" : ""}`} />
          <span>{refreshing ? "Updating" : "Refresh"}</span>
        </button>
      </div>
    </header>
  );
}
