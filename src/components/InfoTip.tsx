"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

/**
 * Toggletip for terminology (odds, confidence, units...). Works with tap, mouse and keyboard;
 * Escape or a tap elsewhere closes it. The hit area is 48px even though the icon is small.
 */
export function InfoTip({ label, children, align = "left" }: { label: string; children: ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="relative inline-flex align-middle">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`What is ${label}?`}
        onClick={() => setOpen((o) => !o)}
        className="-m-3 inline-flex h-12 w-12 items-center justify-center rounded-full text-muted hover:text-ink"
      >
        <Icon name="info" className="h-[1.1rem] w-[1.1rem]" />
      </button>
      <span
        id={id}
        role="note"
        hidden={!open}
        className={`absolute top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded border border-line bg-surface p-3 text-sm font-normal normal-case leading-snug tracking-normal text-ink shadow-lift ${
          align === "right" ? "right-[-0.75rem]" : "left-[-0.75rem]"
        }`}
        style={{ fontStretch: "100%" }}
      >
        <strong className="mb-0.5 block font-semibold">{label}</strong>
        {children}
      </span>
    </span>
  );
}
