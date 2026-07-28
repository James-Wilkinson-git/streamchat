"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChatPanel } from "./components/ChatPanel";
import { TwitchStreamStats } from "./components/TwitchStreamStats";
import { TwitchAdsControl } from "./components/TwitchAdsControl";
import { TwitchRaidButton } from "./components/TwitchRaidButton";
import type { UnifiedMessage, YouTubeLiveChatMessage } from "@/lib/types";

const SUPPORTED_YOUTUBE_EVENTS = new Set([
  "textMessageEvent",
  "superChatEvent",
  "superStickerEvent",
  "newSponsorEvent",
  "memberMilestoneChatEvent",
  "membershipGiftingEvent",
  "giftMembershipReceivedEvent",
]);

interface TwitchMessageItem {
  id: string;
  username: string;
  displayName: string;
  userId?: string;
  message: string;
  timestamp: number;
  color?: string;
  emotes?: Record<string, string[]>;
  badges?: Record<string, string | undefined>;
}

function normalizeYouTubeMessage(
  item: YouTubeLiveChatMessage,
): UnifiedMessage | null {
  const snippet = item.snippet;
  if (!snippet || !SUPPORTED_YOUTUBE_EVENTS.has(snippet.type)) return null;
  let text: string;
  switch (snippet.type) {
    case "superChatEvent":
      text = snippet.superChatDetails?.userComment ?? "";
      break;
    case "superStickerEvent":
      text = snippet.superStickerDetails?.superStickerMetadata.altText ?? "";
      break;
    case "newSponsorEvent": {
      const level = snippet.newSponsorDetails?.memberLevelName ?? "member";
      text = snippet.newSponsorDetails?.isUpgrade
        ? `upgraded to ${level}`
        : `became a ${level}`;
      break;
    }
    case "memberMilestoneChatEvent": {
      const details = snippet.memberMilestoneChatDetails;
      text = `member for ${details?.memberMonth ?? "?"} months${
        details?.userComment ? ` — ${details.userComment}` : ""
      }`;
      break;
    }
    case "membershipGiftingEvent": {
      const details = snippet.membershipGiftingDetails;
      const count = details?.giftMembershipsCount ?? 0;
      text = `gifted ${count} ${details?.giftMembershipsLevelName ?? "membership"}${
        count === 1 ? "" : "s"
      }`;
      break;
    }
    case "giftMembershipReceivedEvent":
      text = `received a gifted ${
        snippet.giftMembershipReceivedDetails?.memberLevelName ?? "membership"
      }`;
      break;
    default:
      text = snippet.displayMessage ?? "";
  }
  if (!text && snippet.type === "textMessageEvent") return null;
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
    null,
  );
  const [twitchChannel, setTwitchChannel] = useState("");
  const [twitchBadges, setTwitchBadges] = useState<Record<string, string>>({});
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
            : data.error || "Failed to load",
        );
        return;
      }
      setYoutubeLiveChatId(data.liveChatId);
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
    if (!twitchChannel) {
      setTwitchBadges({});
      return;
    }
    let cancelled = false;
    fetch(`/api/twitch/badges?channel=${encodeURIComponent(twitchChannel)}`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.badges) setTwitchBadges(data.badges);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [twitchChannel]);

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
          liveChatId,
        )}${token}`,
        { credentials: "include" },
      );
      const data = await res.json().catch(() => ({}));
      if (cancelled) return;
      if (!res.ok) {
        setYoutubeError(data.error || "YouTube API error");
        return;
      }
      setYoutubeError(null);
      const items = (data.items ?? []) as YouTubeLiveChatMessage[];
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
          interval,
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
      { credentials: "include" },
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

  const combinedMessages = useMemo(() => {
    return [...youtubeMessages, ...twitchMessages]
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-500);
  }, [youtubeMessages, twitchMessages]);

  const combinedError =
    [
      twitchError && `Twitch: ${twitchError}`,
      youtubeError && `YouTube: ${youtubeError}`,
    ]
      .filter(Boolean)
      .join(" · ") || null;

  const handleModerate = useCallback(
    async (
      platform: string,
      message: UnifiedMessage,
      action: "delete" | "timeout" | "ban",
      extra?: { durationSeconds?: number },
    ) => {
      if (platform === "youtube") {
        if (!youtubeLiveChatId) return;
        const raw = message.raw as YouTubeLiveChatMessage | undefined;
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
        if (action === "delete") {
          setYoutubeMessages((prev) =>
            prev.map((m) =>
              m.id === message.id ? { ...m, deleted: true } : m,
            ),
          );
        } else {
          setYoutubeMessages((prev) =>
            prev.filter((m) => m.id !== message.id),
          );
        }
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
        if (action === "delete") {
          setTwitchMessages((prev) =>
            prev.map((m) =>
              m.id === message.id ? { ...m, deleted: true } : m,
            ),
          );
        } else {
          setTwitchMessages((prev) => prev.filter((m) => m.id !== message.id));
        }
      }
    },
    [youtubeLiveChatId, twitchChannel],
  );

  const connected = auth.youtube || auth.twitch;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="shrink-0 border-b border-black/6 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-md safe-area-padding sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                connected
                  ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]"
                  : "bg-zinc-400 dark:bg-zinc-600"
              }`}
            />
            <h1 className="text-sm font-semibold tracking-tight text-foreground/90">
              Stream Chat
            </h1>
          </div>
          <Link
            href="/setup"
            className="text-xs font-medium text-foreground/40 hover:text-foreground/80 transition-colors"
            title="Log in / manage connections"
          >
            ⚙ Setup
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-2 py-2 flex flex-col gap-2">
        {!connected && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-black/6 dark:border-white/10 bg-white/60 dark:bg-white/3 px-4 py-3 text-sm">
            <span className="text-foreground/60">
              Not connected to YouTube or Twitch.
            </span>
            <Link
              href="/setup"
              className="shrink-0 inline-flex items-center rounded-lg bg-foreground text-background px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              Go to Setup →
            </Link>
          </div>
        )}
        {auth.twitch && twitchChannel && (
          <section className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-black/6 dark:border-white/10 bg-white/60 dark:bg-white/3 px-4 py-2.5 shrink-0">
            <TwitchStreamStats />
            <div className="h-4 w-px bg-black/10 dark:bg-white/10 hidden sm:block" />
            <TwitchAdsControl />
            <div className="h-4 w-px bg-black/10 dark:bg-white/10 hidden sm:block" />
            <TwitchRaidButton channel={twitchChannel} />
          </section>
        )}
        <ChatPanel
          messages={combinedMessages}
          isLoading={
            (youtubeLoading && youtubeMessages.length === 0) ||
            (twitchLoading && twitchMessages.length === 0)
          }
          error={combinedError}
          onModerate={handleModerate}
          canModerate={{
            youtube: auth.youtube && !!youtubeLiveChatId,
            twitch: auth.twitch && !!twitchChannel,
          }}
          twitchBadges={twitchBadges}
        />
      </main>
    </div>
  );
}
