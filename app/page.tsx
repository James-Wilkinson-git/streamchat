"use client";

import { useCallback, useEffect, useState } from "react";
import { ChatPanel } from "./components/ChatPanel";
import { LoginButtons } from "./components/LoginButtons";
import { TwitchAdsManager } from "./components/TwitchAdsManager";
import type { UnifiedMessage } from "@/lib/types";

interface YouTubeMessageItem {
  id: string;
  snippet?: { displayMessage?: string; publishedAt?: string; type?: string };
  authorDetails?: {
    displayName?: string;
    profileImageUrl?: string;
    channelId?: string;
  };
}

interface TwitchMessageItem {
  id: string;
  username: string;
  displayName: string;
  userId?: string;
  message: string;
  timestamp: number;
}

function normalizeYouTubeMessage(
  item: YouTubeMessageItem
): UnifiedMessage | null {
  const snippet = item.snippet;
  if (!snippet || snippet.type !== "textMessageEvent") return null;
  const text = snippet.displayMessage ?? "";
  if (!text) return null;
  return {
    id: item.id,
    platform: "youtube",
    author: item.authorDetails?.displayName ?? "?",
    authorImage: item.authorDetails?.profileImageUrl,
    text,
    timestamp: snippet.publishedAt
      ? new Date(snippet.publishedAt).getTime()
      : Date.now(),
    raw: item,
  };
}

function normalizeTwitchMessage(item: TwitchMessageItem): UnifiedMessage {
  return {
    id: item.id,
    platform: "twitch",
    author: item.displayName || item.username || "?",
    text: item.message,
    timestamp: item.timestamp,
    raw: item,
  };
}

export default function Home() {
  const [auth, setAuth] = useState({ youtube: false, twitch: false });
  const [youtubeMessages, setYoutubeMessages] = useState<UnifiedMessage[]>([]);
  const [twitchMessages, setTwitchMessages] = useState<UnifiedMessage[]>([]);
  const [youtubeLiveChatId, setYoutubeLiveChatId] = useState<string | null>(
    null
  );
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [twitchChannel, setTwitchChannel] = useState("");
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [twitchError, setTwitchError] = useState<string | null>(null);
  const [youtubeLoading, setYoutubeLoading] = useState(false);
  const [twitchLoading, setTwitchLoading] = useState(false);
  const youtubePageTokenRef = { current: "" };
  const youtubePollTimerRef = { current: 0 };
  const twitchPollTimerRef = { current: 0 };

  const fetchAuthStatus = useCallback(async () => {
    const res = await fetch("/api/auth/status", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setAuth(data);
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    const params = new URLSearchParams(
      typeof window !== "undefined" ? window.location.search : ""
    );
    const yErr = params.get("youtube_error");
    const tErr = params.get("twitch_error");
    if (yErr) setYoutubeError(decodeURIComponent(yErr));
    if (tErr) setTwitchError(decodeURIComponent(tErr));
    if (yErr || tErr) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const loadMyYouTube = useCallback(async () => {
    if (!auth.youtube) return;
    setYoutubeError(null);
    setYoutubeLoading(true);
    setYoutubeMessages([]);
    youtubePageTokenRef.current = "";
    try {
      const res = await fetch("/api/youtube/me/live", {
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setYoutubeLiveChatId(null);
        setYoutubeError(
          res.status === 404
            ? "You're not live"
            : data.error || "Failed to load"
        );
        return;
      }
      setYoutubeLiveChatId(data.liveChatId);
      setYoutubeTitle(data.title ?? "Live");
    } finally {
      setYoutubeLoading(false);
    }
  }, [auth.youtube]);

  const loadMyTwitch = useCallback(async () => {
    if (!auth.twitch) return;
    setTwitchError(null);
    setTwitchLoading(true);
    setTwitchMessages([]);
    try {
      const res = await fetch("/api/twitch/me", { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTwitchChannel("");
        setTwitchError(data.error || "Failed to load");
        return;
      }
      setTwitchChannel(data.login ?? "");
    } finally {
      setTwitchLoading(false);
    }
  }, [auth.twitch]);

  useEffect(() => {
    if (auth.youtube) loadMyYouTube();
    else {
      setYoutubeLiveChatId(null);
      setYoutubeTitle("");
      setYoutubeError(null);
      setYoutubeMessages([]);
    }
  }, [auth.youtube, loadMyYouTube]);

  useEffect(() => {
    if (auth.twitch) loadMyTwitch();
    else {
      setTwitchChannel("");
      setTwitchError(null);
      setTwitchMessages([]);
    }
  }, [auth.twitch, loadMyTwitch]);

  useEffect(() => {
    const liveChatId = youtubeLiveChatId;
    if (!liveChatId) return;
    let cancelled = false;
    const poll = async (pageToken?: string) => {
      if (cancelled) return;
      const token = pageToken
        ? `&pageToken=${encodeURIComponent(pageToken)}`
        : "";
      const res = await fetch(
        `/api/youtube/live-chat?liveChatId=${encodeURIComponent(
          liveChatId
        )}${token}`,
        { credentials: "include" }
      );
      const data = await res.json().catch(() => ({}));
      if (cancelled) return;
      if (!res.ok) {
        setYoutubeError(data.error || "YouTube API error");
        return;
      }
      setYoutubeError(null);
      const items = (data.items ?? []) as YouTubeMessageItem[];
      const normalized = items
        .map(normalizeYouTubeMessage)
        .filter((m): m is UnifiedMessage => m != null);
      setYoutubeMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const added = normalized.filter((m) => !seen.has(m.id));
        if (added.length === 0) return prev;
        return [...prev, ...added].slice(-500);
      });
      const nextToken = data.nextPageToken;
      const interval = data.pollingIntervalMillis ?? 5000;
      if (!cancelled && nextToken) {
        youtubePollTimerRef.current = window.setTimeout(
          () => poll(nextToken),
          interval
        );
      } else if (!cancelled) {
        youtubePollTimerRef.current = window.setTimeout(() => poll(), interval);
      }
    };
    poll();
    return () => {
      cancelled = true;
      if (youtubePollTimerRef.current)
        clearTimeout(youtubePollTimerRef.current);
    };
  }, [youtubeLiveChatId]);

  const pollTwitch = useCallback(async () => {
    if (!twitchChannel) return;
    const res = await fetch(
      `/api/twitch/chat?channel=${encodeURIComponent(twitchChannel)}`,
      { credentials: "include" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setTwitchError(data.error || "Twitch error");
      return;
    }
    setTwitchError(null);
    setTwitchLoading(false);
    const items = (data.items ?? []) as TwitchMessageItem[];
    const normalized = items.map(normalizeTwitchMessage);
    setTwitchMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]));
      normalized.forEach((m) => byId.set(m.id, m));
      return Array.from(byId.values())
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(-500);
    });
  }, [twitchChannel]);

  useEffect(() => {
    if (!twitchChannel) return;
    pollTwitch();
    const id = setInterval(pollTwitch, 2000);
    return () => clearInterval(id);
  }, [twitchChannel, pollTwitch]);

  const clearYouTube = useCallback(() => {
    if (youtubePollTimerRef.current) clearTimeout(youtubePollTimerRef.current);
    setYoutubeLiveChatId(null);
    setYoutubeMessages([]);
    setYoutubeTitle("");
    setYoutubeError(null);
  }, []);

  const clearTwitch = useCallback(() => {
    setTwitchChannel("");
    setTwitchMessages([]);
    setTwitchError(null);
  }, []);

  const handleModerate = useCallback(
    async (
      platform: string,
      message: UnifiedMessage,
      action: "delete" | "timeout" | "ban",
      extra?: { durationSeconds?: number }
    ) => {
      if (platform === "youtube") {
        if (!youtubeLiveChatId) return;
        const raw = message.raw as YouTubeMessageItem | undefined;
        const channelId = raw?.authorDetails?.channelId;
        const res = await fetch("/api/youtube/moderate", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            messageId: message.id,
            liveChatId: youtubeLiveChatId,
            ...(channelId && { channelId }),
            ...(extra?.durationSeconds != null && {
              durationSeconds: extra.durationSeconds,
            }),
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setYoutubeError(data.error || "Moderation failed");
          return;
        }
        setYoutubeMessages((prev) => prev.filter((m) => m.id !== message.id));
      } else if (platform === "twitch") {
        if (!twitchChannel) return;
        const raw = message.raw as TwitchMessageItem | undefined;
        const res = await fetch("/api/twitch/moderate", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            channel: twitchChannel,
            messageId: message.id,
            userId: raw?.userId,
            userLogin: raw?.username ?? message.author,
            ...(extra?.durationSeconds != null && {
              durationSeconds: extra.durationSeconds,
            }),
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setTwitchError(data.error || "Moderation failed");
          return;
        }
        setTwitchMessages((prev) => prev.filter((m) => m.id !== message.id));
      }
    },
    [youtubeLiveChatId, twitchChannel]
  );

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900 text-foreground flex flex-col">
      <header className="shrink-0 border-b border-zinc-200 dark:border-zinc-700 bg-white/80 dark:bg-zinc-800/80 backdrop-blur safe-area-padding">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">Stream Chat</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Combine YouTube and Twitch live chats in one place.
          </p>
          <LoginButtons auth={auth} onLogout={fetchAuthStatus} />
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-2 py-2 flex flex-col">
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-2 flex-1 min-h-0">
          <ChatPanel
            title={youtubeTitle || (auth.youtube ? "YouTube" : "")}
            platform="youtube"
            messages={youtubeMessages}
            isLoading={youtubeLoading && youtubeMessages.length === 0}
            error={youtubeError}
            onClear={youtubeLiveChatId ? clearYouTube : undefined}
            onModerate={handleModerate}
            canModerate={auth.youtube && !!youtubeLiveChatId}
          />
          <div className="flex flex-col gap-1 min-h-0">
            {auth.twitch && twitchChannel && (
              <TwitchAdsManager className="shrink-0" />
            )}
            <ChatPanel
              title={
                twitchChannel
                  ? `#${twitchChannel}`
                  : auth.twitch
                  ? "Twitch"
                  : ""
              }
              platform="twitch"
              messages={twitchMessages}
              isLoading={twitchLoading && twitchMessages.length === 0}
              error={twitchError}
              onClear={twitchChannel ? clearTwitch : undefined}
              onModerate={handleModerate}
              canModerate={auth.twitch && !!twitchChannel}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
