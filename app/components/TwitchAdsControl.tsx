"use client";

import { useCallback, useEffect, useState } from "react";

interface AdsSchedule {
  snoozeCount: number;
  snoozeRefreshAt: string | null;
  nextAdAt: string | null;
  duration: number | null;
  lastAdAt: string | null;
  prerollFreeTime: number;
}

function formatNextAd(nextAdAt: string | null): string {
  if (!nextAdAt) return "—";
  try {
    const d = new Date(nextAdAt);
    return d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return nextAdAt;
  }
}

export function TwitchAdsControl({ className }: { className?: string }) {
  const [ads, setAds] = useState<AdsSchedule | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);

  const fetchAds = useCallback(async () => {
    try {
      const res = await fetch("/api/twitch/ads", { credentials: "include" });
      if (res.ok) setAds(await res.json());
      else setAds(null);
    } catch {
      setAds(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAds();
    const id = setInterval(fetchAds, 15000);
    return () => clearInterval(id);
  }, [fetchAds]);

  const runCommercial = useCallback(
    async (length: number) => {
      setActionError(null);
      const res = await fetch("/api/twitch/ads/commercial", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ length }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(
          (data as { error?: string }).error || "Failed to run ad",
        );
        if (data.retry_after) setRetryAfter(data.retry_after);
        return;
      }
      setRetryAfter((data as { retryAfter?: number }).retryAfter ?? null);
      fetchAds();
    },
    [fetchAds],
  );

  const snoozeAd = useCallback(async () => {
    setActionError(null);
    const res = await fetch("/api/twitch/ads/snooze", {
      method: "POST",
      credentials: "include",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setActionError((data as { error?: string }).error || "Snooze failed");
      return;
    }
    fetchAds();
  }, [fetchAds]);

  if (loading && !ads) {
    return (
      <div className={`text-xs text-foreground/40 ${className ?? ""}`}>
        Loading ads…
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-semibold text-foreground/90">
            {formatNextAd(ads?.nextAdAt ?? null)}
          </span>
          <span className="text-[10px] uppercase tracking-wide text-foreground/40">
            next ad
          </span>
        </div>
        <button
          type="button"
          onClick={snoozeAd}
          disabled={!ads?.snoozeCount}
          className="rounded-full border border-black/10 dark:border-white/15 px-2.5 py-1 text-xs font-medium text-foreground/70 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 transition-colors"
        >
          Snooze{ads?.snoozeCount ? ` (${ads.snoozeCount})` : ""}
        </button>
        <div className="flex rounded-full border border-purple-500/30 overflow-hidden">
          {[30, 60, 90].map((len, i) => (
            <button
              key={len}
              type="button"
              onClick={() => runCommercial(len)}
              className={`px-2.5 py-1 text-xs font-semibold text-purple-600 dark:text-purple-300 hover:bg-purple-500/10 transition-colors ${
                i > 0 ? "border-l border-purple-500/30" : ""
              }`}
            >
              {len}s
            </button>
          ))}
        </div>
      </div>
      {actionError && (
        <p className="text-xs text-red-600 dark:text-red-400">{actionError}</p>
      )}
      {retryAfter != null && retryAfter > 0 && (
        <p className="text-xs text-foreground/40">Cooldown: {retryAfter}s</p>
      )}
    </div>
  );
}
