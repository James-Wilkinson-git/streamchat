"use client";

import { useEffect, useRef, useState } from "react";
import type { UnifiedMessage } from "@/lib/types";

const TWITCH_EMOTE_URL = "https://static-cdn.jtvnw.net/emoticons/v2";

type MessageSegment =
  | { type: "text"; value: string }
  | { type: "emote"; id: string };

function parseTwitchEmotes(
  text: string,
  emotes: Record<string, string[]>
): MessageSegment[] {
  const segments: { start: number; end: number; id: string }[] = [];
  for (const [id, ranges] of Object.entries(emotes)) {
    for (const range of ranges) {
      const [startStr, endStr] = range.split("-");
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (!Number.isNaN(start) && !Number.isNaN(end))
        segments.push({ start, end, id });
    }
  }
  segments.sort((a, b) => a.start - b.start);
  const out: MessageSegment[] = [];
  let lastEnd = -1;
  for (const seg of segments) {
    if (seg.start > lastEnd + 1) {
      out.push({ type: "text", value: text.slice(lastEnd + 1, seg.start) });
    }
    out.push({ type: "emote", id: seg.id });
    lastEnd = Math.max(lastEnd, seg.end);
  }
  if (lastEnd < text.length - 1) {
    out.push({ type: "text", value: text.slice(lastEnd + 1) });
  }
  if (out.length === 0 && text) out.push({ type: "text", value: text });
  return out;
}

function MessageBody({
  platform,
  text,
  raw,
}: {
  platform: string;
  text: string;
  raw?: unknown;
}) {
  if (
    platform === "twitch" &&
    raw &&
    typeof raw === "object" &&
    "emotes" in raw
  ) {
    const emotes = (raw as { emotes?: Record<string, string[]> }).emotes;
    if (emotes && Object.keys(emotes).length > 0) {
      const segments = parseTwitchEmotes(text, emotes);
      const theme = "dark";
      return (
        <span className="text-foreground/80 inline-flex flex-wrap items-center gap-0.5">
          {segments.map((seg, i) =>
            seg.type === "text" ? (
              <span key={i}>{seg.value}</span>
            ) : (
              <img
                key={i}
                src={`${TWITCH_EMOTE_URL}/${seg.id}/default/${theme}/2.0`}
                alt=""
                className="inline-block align-middle h-5 w-5 object-contain"
                loading="lazy"
              />
            )
          )}
        </span>
      );
    }
  }
  if (platform === "youtube") {
    const parts = text.split(/(:[a-zA-Z0-9_]+:)/g);
    if (parts.length > 1) {
      return (
        <span className="text-foreground/80">
          {parts.map((part, i) =>
            /^:[a-zA-Z0-9_]+:$/.test(part) ? (
              <span
                key={i}
                className="rounded px-0.5 bg-foreground/10 dark:bg-foreground/15 font-medium"
                title="Custom emoji (YouTube does not provide image URLs via API)"
              >
                {part}
              </span>
            ) : (
              <span key={i}>{part}</span>
            )
          )}
        </span>
      );
    }
  }
  return <span className="text-foreground/80">{text}</span>;
}

const PLATFORM_BADGE: Record<string, string> = {
  youtube: "bg-red-500/15 text-red-600 dark:text-red-400",
  twitch: "bg-purple-500/15 text-purple-600 dark:text-purple-400",
  tiktok: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400",
  instagram: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
};

const PLATFORM_LABELS: Record<string, string> = {
  youtube: "YouTube",
  twitch: "Twitch",
  tiktok: "TikTok",
  instagram: "Instagram",
};

const TIMEOUT_PRESETS = [
  { label: "1 min", seconds: 60 },
  { label: "5 min", seconds: 300 },
  { label: "10 min", seconds: 600 },
] as const;

export type ModerateAction = "delete" | "timeout" | "ban";

export function ChatPanel({
  messages,
  isLoading,
  error,
  onModerate,
  canModerate,
}: {
  messages: UnifiedMessage[];
  isLoading?: boolean;
  error?: string | null;
  onModerate?: (
    platform: string,
    message: UnifiedMessage,
    action: ModerateAction,
    extra?: { durationSeconds?: number }
  ) => void;
  canModerate?: Partial<Record<string, boolean>>;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [menuMessageId, setMenuMessageId] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ x: number; y: number } | null>(
    null
  );
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuMessageId) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuMessageId(null);
        setMenuAnchor(null);
      }
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuMessageId]);

  useEffect(() => {
    if (autoScroll && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, autoScroll]);

  return (
    <div className="flex flex-col rounded-2xl border border-black/[0.06] dark:border-white/10 bg-white/70 dark:bg-white/[0.03] backdrop-blur-sm shadow-sm shadow-black/[0.03] dark:shadow-black/20 overflow-hidden min-h-[280px] max-h-[70vh] flex-1">
      <div
        ref={listRef}
        className="slim-scrollbar flex-1 overflow-y-auto overscroll-contain px-3 py-2 space-y-0.5 text-sm"
        onScroll={(e) => {
          const el = e.currentTarget;
          const atBottom =
            el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          setAutoScroll(atBottom);
        }}
      >
        {error && (
          <div className="text-red-500 dark:text-red-400 text-sm py-2">
            {error}
          </div>
        )}
        {isLoading && messages.length === 0 && (
          <div className="flex items-center justify-center gap-1.5 text-zinc-400 dark:text-zinc-500 text-sm py-6">
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse [animation-delay:300ms]" />
            <span className="ml-1.5">Connecting…</span>
          </div>
        )}
        {!error && messages.length === 0 && !isLoading && (
          <div className="text-zinc-400 dark:text-zinc-500 text-sm py-6 text-center">
            No messages yet. Start the stream or wait for chat.
          </div>
        )}
        {messages.map((m) => {
          const badgeClass =
            PLATFORM_BADGE[m.platform] ?? "bg-zinc-500/15 text-zinc-500";
          const badgeLabel = PLATFORM_LABELS[m.platform] ?? m.platform;
          return (
            <div
              key={m.id}
              className="group wrap-break-word leading-snug py-1 px-2 -mx-2 rounded-lg flex items-start gap-1 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
            >
              <div className="flex-1 min-w-0 wrap-break-word">
                {m.authorImage && (
                  <img
                    src={m.authorImage}
                    alt=""
                    className="inline-block h-4 w-4 rounded-full align-middle mr-1.5 -mt-0.5"
                    loading="lazy"
                  />
                )}
                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md mr-1.5 align-middle ${badgeClass}`}
                >
                  {badgeLabel}
                </span>
                <span className="font-semibold text-foreground/90 mr-1.5">
                  {m.author}:
                </span>
                <MessageBody platform={m.platform} text={m.text} raw={m.raw} />
              </div>
              {canModerate?.[m.platform] &&
                onModerate &&
                (m.platform === "youtube" || m.platform === "twitch") && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      aria-label="Moderator actions"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-base text-foreground/40 opacity-0 group-hover:opacity-100 hover:opacity-100! hover:text-foreground focus-visible:opacity-100 active:bg-black/10 dark:active:bg-white/10 touch-manipulation transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuMessageId(menuMessageId === m.id ? null : m.id);
                        setMenuAnchor({ x: e.clientX, y: e.clientY });
                      }}
                    >
                      ⋮
                    </button>
                    {menuMessageId === m.id && menuAnchor && (
                      <div
                        ref={menuRef}
                        className="fixed z-50 py-1.5 rounded-xl bg-zinc-900/95 dark:bg-zinc-800/95 backdrop-blur-md border border-white/10 shadow-2xl shadow-black/40 min-w-[190px]"
                        style={{
                          left: Math.min(
                            menuAnchor.x,
                            typeof window !== "undefined"
                              ? window.innerWidth - 200
                              : menuAnchor.x
                          ),
                          top: menuAnchor.y + 4,
                        }}
                      >
                        <button
                          type="button"
                          className="w-full text-left px-4 py-3 min-h-[48px] text-base text-zinc-100 rounded-lg hover:bg-white/10 active:bg-white/15 touch-manipulation transition-colors"
                          onClick={() => {
                            onModerate(m.platform, m, "delete");
                            setMenuMessageId(null);
                            setMenuAnchor(null);
                          }}
                        >
                          Delete message
                        </button>
                        {TIMEOUT_PRESETS.map(({ label, seconds }) => (
                          <button
                            key={seconds}
                            type="button"
                            className="w-full text-left px-4 py-3 min-h-[48px] text-base text-zinc-100 rounded-lg hover:bg-white/10 active:bg-white/15 touch-manipulation transition-colors"
                            onClick={() => {
                              onModerate(m.platform, m, "timeout", {
                                durationSeconds: seconds,
                              });
                              setMenuMessageId(null);
                              setMenuAnchor(null);
                            }}
                          >
                            Timeout {label}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="w-full text-left px-4 py-3 min-h-[48px] text-base text-red-400 rounded-lg hover:bg-red-500/10 active:bg-red-500/15 touch-manipulation transition-colors"
                          onClick={() => {
                            onModerate(m.platform, m, "ban");
                            setMenuMessageId(null);
                            setMenuAnchor(null);
                          }}
                        >
                          Ban user
                        </button>
                      </div>
                    )}
                  </div>
                )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
