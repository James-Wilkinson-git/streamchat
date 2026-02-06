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

interface StreamInfo {
  live: boolean;
  viewerCount: number;
  title: string | null;
  gameName: string | null;
}

interface ChattersInfo {
  total: number;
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

export function TwitchAdsManager({ className }: { className?: string }) {
  const [ads, setAds] = useState<AdsSchedule | null>(null);
  const [stream, setStream] = useState<StreamInfo | null>(null);
  const [chatters, setChatters] = useState<ChattersInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [adsRes, streamRes, chattersRes] = await Promise.all([
        fetch("/api/twitch/ads", { credentials: "include" }),
        fetch("/api/twitch/stream", { credentials: "include" }),
        fetch("/api/twitch/chatters", { credentials: "include" }),
      ]);
      if (adsRes.ok) {
        const data = await adsRes.json();
        setAds(data);
      } else setAds(null);
      if (streamRes.ok) {
        const data = await streamRes.json();
        setStream(data);
      } else setStream(null);
      if (chattersRes.ok) {
        const data = await chattersRes.json();
        setChatters(data);
      } else setChatters(null);
    } catch {
      setAds(null);
      setStream(null);
      setChatters(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, 15000);
    return () => clearInterval(id);
  }, [fetchAll]);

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
          (data as { error?: string }).error || "Failed to run ad"
        );
        if (data.retry_after) setRetryAfter(data.retry_after);
        return;
      }
      setRetryAfter((data as { retryAfter?: number }).retryAfter ?? null);
      fetchAll();
    },
    [fetchAll]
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
    fetchAll();
  }, [fetchAll]);

  if (loading && !ads && !stream && !chatters) {
    return (
      <section
        className={`rounded-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-3 ${
          className ?? ""
        }`}
      >
        <p className="text-sm text-zinc-500">Loading stats…</p>
      </section>
    );
  }

  return (
    <section
      className={`rounded-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-3 flex flex-col gap-3 ${
        className ?? ""
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Viewers: {stream?.viewerCount ?? "—"}
        </span>
        <span className="text-zinc-600 dark:text-zinc-400">
          Chatters: {chatters?.total ?? "—"}
        </span>
        <span className="text-zinc-600 dark:text-zinc-400">
          Next ad: {formatNextAd(ads?.nextAdAt ?? null)}
        </span>
        <span className="text-zinc-600 dark:text-zinc-400">
          Snoozes: {ads?.snoozeCount ?? "—"}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={snoozeAd}
          disabled={!ads?.snoozeCount}
          className="rounded-sm bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 disabled:opacity-50 px-3 py-1.5 text-sm font-medium transition-colors"
        >
          Snooze ad
        </button>
        {[30, 60, 90].map((len) => (
          <button
            key={len}
            type="button"
            onClick={() => runCommercial(len)}
            className="rounded-lg bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 text-sm font-medium transition-colors"
          >
            Ad {len}s
          </button>
        ))}
      </div>
      {actionError && (
        <p className="text-xs text-red-600 dark:text-red-400">{actionError}</p>
      )}
      {retryAfter != null && retryAfter > 0 && (
        <p className="text-xs text-zinc-500">Cooldown: {retryAfter}s</p>
      )}
    </section>
  );
}
