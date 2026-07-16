"use client";

import { useCallback, useEffect, useState } from "react";

interface StreamInfo {
  live: boolean;
  viewerCount: number;
  title: string | null;
  gameName: string | null;
}

interface ChattersInfo {
  total: number;
}

export function TwitchStreamStats({ className }: { className?: string }) {
  const [stream, setStream] = useState<StreamInfo | null>(null);
  const [chatters, setChatters] = useState<ChattersInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const [streamRes, chattersRes] = await Promise.all([
        fetch("/api/twitch/stream", { credentials: "include" }),
        fetch("/api/twitch/chatters", { credentials: "include" }),
      ]);
      if (streamRes.ok) setStream(await streamRes.json());
      else setStream(null);
      if (chattersRes.ok) setChatters(await chattersRes.json());
      else setChatters(null);
    } catch {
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

  if (loading && !stream && !chatters) {
    return (
      <div className={`text-xs text-foreground/40 ${className ?? ""}`}>
        Loading stats…
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-4 ${className ?? ""}`}>
      <div className="flex items-baseline gap-1">
        <span className="text-sm font-semibold text-foreground/90">
          {stream?.viewerCount ?? "—"}
        </span>
        <span className="text-[10px] uppercase tracking-wide text-foreground/40">
          viewers
        </span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-sm font-semibold text-foreground/90">
          {chatters?.total ?? "—"}
        </span>
        <span className="text-[10px] uppercase tracking-wide text-foreground/40">
          chatters
        </span>
      </div>
    </div>
  );
}
