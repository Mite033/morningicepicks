"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Game, Leg, Slate, SlateResponse, Sport } from "@/lib/types";

export type ThemePref = "system" | "light" | "dark";
export type TextScale = 100 | 115 | 130 | 150;

export interface Prefs {
  theme: ThemePref;
  textScale: TextScale;
  showGoalies: boolean;
  favorites: string[];
  pushDismissed: boolean;
  betAmount: string;
  /** parlay id -> leg ids already entered into FanDuel */
  entered: Record<string, string[]>;
  /** leg ids in the custom builder slip */
  builder: string[];
}

const DEFAULT_PREFS: Prefs = {
  theme: "system",
  textScale: 100,
  showGoalies: true,
  favorites: [],
  pushDismissed: false,
  betAmount: "10",
  entered: {},
  builder: [],
};

const PREFS_KEY = "mip:prefs:v1";
const SLATE_KEY = "mip:slate:v1";

interface Meta {
  today: string;
  nextPublishAt: string;
  timezone: string;
  pushConfigured: boolean;
}

interface Ctx {
  hydrated: boolean;
  slate: Slate | null;
  meta: Meta | null;
  status: "loading" | "ready" | "error";
  refreshing: boolean;
  offline: boolean;
  error: string | null;
  refresh: (manual?: boolean) => Promise<void>;
  sport: Sport;
  setSport: (s: Sport) => void;
  prefs: Prefs;
  updatePrefs: (patch: Partial<Prefs>) => void;
  toggleFavorite: (abbr: string) => void;
  gameById: (id: string) => Game | undefined;
  builderLegs: Leg[];
  toggleBuilderLeg: (leg: Leg) => void;
  clearBuilder: () => void;
  toggleEntered: (parlayId: string, legId: string) => void;
  resetEntered: (parlayId: string) => void;
  announce: (msg: string) => void;
}

const AppContext = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [slate, setSlate] = useState<Slate | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [status, setStatus] = useState<Ctx["status"]>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sport, setSport] = useState<Sport>("NHL");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const hasSlate = useRef(false);
  const lastFetch = useRef(0);

  const announce = useCallback((msg: string) => {
    // Toggle a trailing space so identical messages are re-announced.
    setAnnouncement((prev) => (prev === msg ? `${msg} ` : msg));
  }, []);

  /* ---- load saved prefs + cached slate instantly --------------------- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) });
    } catch {
      /* ignore corrupt prefs */
    }
    try {
      const cached = localStorage.getItem(SLATE_KEY);
      if (cached) {
        const data = JSON.parse(cached) as SlateResponse;
        setSlate(data.slate);
        setMeta({ today: data.today, nextPublishAt: data.nextPublishAt, timezone: data.timezone, pushConfigured: data.pushConfigured });
        setStatus("ready");
        hasSlate.current = true;
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* storage full or blocked */
    }
  }, [prefs, hydrated]);

  /* ---- apply theme + text size --------------------------------------- */
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", prefs.theme);
    root.style.fontSize = `${prefs.textScale}%`;
  }, [prefs.theme, prefs.textScale]);

  /* ---- slate fetching ------------------------------------------------ */
  const refresh = useCallback(
    async (manual = false) => {
      setRefreshing(true);
      try {
        const res = await fetch(manual ? "/api/slate?fresh=1" : "/api/slate", { cache: "no-store" });
        if (!res.ok) throw new Error(`Server responded ${res.status}`);
        const data = (await res.json()) as SlateResponse;
        setSlate(data.slate);
        setMeta({ today: data.today, nextPublishAt: data.nextPublishAt, timezone: data.timezone, pushConfigured: data.pushConfigured });
        setStatus("ready");
        setOffline(false);
        setError(null);
        hasSlate.current = true;
        lastFetch.current = Date.now();
        try {
          localStorage.setItem(SLATE_KEY, JSON.stringify(data));
        } catch {
          /* ignore */
        }
        if (manual) announce("Picks refreshed.");
      } catch (err) {
        const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
        if (hasSlate.current) {
          setOffline(true);
          if (manual) announce("Could not refresh. Showing your saved picks.");
        } else {
          setStatus("error");
          setError(isOffline ? "You're offline and no saved picks are available yet." : err instanceof Error ? err.message : "Something went wrong.");
        }
      } finally {
        setRefreshing(false);
      }
    },
    [announce],
  );

  useEffect(() => {
    if (hydrated) void refresh(false);
  }, [hydrated, refresh]);

  // Pick up the 7:30 AM publish while the app is open.
  useEffect(() => {
    if (!meta?.nextPublishAt) return;
    const delay = new Date(meta.nextPublishAt).getTime() - Date.now() + 10_000;
    if (delay <= 0 || delay > 2 ** 31 - 1) return;
    const id = window.setTimeout(() => void refresh(false), delay);
    return () => window.clearTimeout(id);
  }, [meta?.nextPublishAt, refresh]);

  // Refresh when returning to the app or regaining connectivity.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastFetch.current > 5 * 60_000) void refresh(false);
    };
    const onOnline = () => void refresh(false);
    const onOffline = () => setOffline(true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refresh]);

  /* ---- derived helpers ------------------------------------------------ */
  const gameMap = useMemo(() => new Map((slate?.games ?? []).map((g) => [g.id, g])), [slate]);
  const gameById = useCallback((id: string) => gameMap.get(id), [gameMap]);

  const legIndex = useMemo(() => {
    const m = new Map<string, Leg>();
    for (const l of slate?.singles ?? []) m.set(l.id, l);
    for (const p of slate?.parlays ?? []) for (const l of p.legs) if (!m.has(l.id)) m.set(l.id, l);
    return m;
  }, [slate]);

  const builderLegs = useMemo(
    () => prefs.builder.map((id) => legIndex.get(id)).filter((l): l is Leg => Boolean(l)),
    [prefs.builder, legIndex],
  );

  const updatePrefs = useCallback((patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch })), []);

  const toggleFavorite = useCallback(
    (abbr: string) =>
      setPrefs((p) => ({
        ...p,
        favorites: p.favorites.includes(abbr) ? p.favorites.filter((a) => a !== abbr) : [...p.favorites, abbr],
      })),
    [],
  );

  const toggleBuilderLeg = useCallback(
    (leg: Leg) => {
      const current = builderLegs;
      if (current.some((l) => l.id === leg.id)) {
        setPrefs((p) => ({ ...p, builder: p.builder.filter((id) => id !== leg.id) }));
        announce(`Removed ${leg.label} from your parlay.`);
        return;
      }
      const sameGame = current.find((l) => l.gameId === leg.gameId);
      if (sameGame) {
        setPrefs((p) => ({ ...p, builder: p.builder.map((id) => (id === sameGame.id ? leg.id : id)) }));
        announce(`Swapped ${sameGame.label} for ${leg.label}. One pick per game keeps your odds accurate.`);
      } else {
        setPrefs((p) => ({ ...p, builder: [...p.builder, leg.id] }));
        announce(`Added ${leg.label} to your parlay.`);
      }
    },
    [builderLegs, announce],
  );

  const clearBuilder = useCallback(() => {
    setPrefs((p) => ({ ...p, builder: [] }));
    announce("Cleared your custom parlay.");
  }, [announce]);

  const toggleEntered = useCallback((parlayId: string, legId: string) => {
    setPrefs((p) => {
      const cur = p.entered[parlayId] ?? [];
      const next = cur.includes(legId) ? cur.filter((x) => x !== legId) : [...cur, legId];
      return { ...p, entered: { ...p.entered, [parlayId]: next } };
    });
  }, []);

  const resetEntered = useCallback((parlayId: string) => {
    setPrefs((p) => ({ ...p, entered: { ...p.entered, [parlayId]: [] } }));
  }, []);

  const value: Ctx = {
    hydrated,
    slate,
    meta,
    status,
    refreshing,
    offline,
    error,
    refresh,
    sport,
    setSport,
    prefs,
    updatePrefs,
    toggleFavorite,
    gameById,
    builderLegs,
    toggleBuilderLeg,
    clearBuilder,
    toggleEntered,
    resetEntered,
    announce,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <div aria-live="polite" role="status" className="sr-only">
        {announcement}
      </div>
    </AppContext.Provider>
  );
}
