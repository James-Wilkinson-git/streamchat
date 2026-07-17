"use client";

import { useEffect, useRef, useState } from "react";
import type { UnifiedMessage } from "@/lib/types";
import { PlatformBadgeIcon } from "./PlatformIcon";

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function BanIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <line x1="5.5" y1="5.5" x2="18.5" y2="18.5" />
    </svg>
  );
}

const TWITCH_EMOTE_URL = "https://static-cdn.jtvnw.net/emoticons/v2";

/** Clamp a Twitch username color's lightness so it stays readable against our light/dark chat background. */
function readableTwitchColor(hex: string | undefined, isDark: boolean): string | undefined {
  if (!hex) return undefined;
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return hex;
  const int = parseInt(match[1], 16);
  const r = ((int >> 16) & 255) / 255;
  const g = ((int >> 8) & 255) / 255;
  const b = (int & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    switch (max) {
      case r:
        h = ((g - b) / d) % 6;
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  const minL = isDark ? 0.55 : 0;
  const maxL = isDark ? 1 : 0.45;
  const clampedL = Math.min(maxL, Math.max(minL, l));
  const c = (1 - Math.abs(2 * clampedL - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = clampedL - c / 2;
  let [r2, g2, b2] = [0, 0, 0];
  if (h < 60) [r2, g2, b2] = [c, x, 0];
  else if (h < 120) [r2, g2, b2] = [x, c, 0];
  else if (h < 180) [r2, g2, b2] = [0, c, x];
  else if (h < 240) [r2, g2, b2] = [0, x, c];
  else if (h < 300) [r2, g2, b2] = [x, 0, c];
  else [r2, g2, b2] = [c, 0, x];
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r2)}${toHex(g2)}${toHex(b2)}`;
}

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e: MediaQueryListEvent) => setIsDark(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);
  return isDark;
}

type MessageSegment =
  | { type: "text"; value: string }
  | { type: "emote"; id: string };

function parseTwitchEmotes(
  text: string,
  emotes: Record<string, string[]>,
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
  deleted,
  isDark,
}: {
  platform: string;
  text: string;
  raw?: unknown;
  deleted?: boolean;
  isDark: boolean;
}) {
  if (deleted) {
    return (
      <span className="italic line-through text-foreground/40">{text}</span>
    );
  }
  if (
    platform === "twitch" &&
    raw &&
    typeof raw === "object" &&
    "emotes" in raw
  ) {
    const emotes = (raw as { emotes?: Record<string, string[]> }).emotes;
    if (emotes && Object.keys(emotes).length > 0) {
      const segments = parseTwitchEmotes(text, emotes);
      const theme = isDark ? "dark" : "light";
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
            ),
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
            ),
          )}
        </span>
      );
    }
  }
  return <span className="text-foreground/80">{text}</span>;
}

function TwitchBadgeIcons({
  raw,
  badgeMap,
}: {
  raw?: unknown;
  badgeMap?: Record<string, string>;
}) {
  if (!raw || typeof raw !== "object" || !badgeMap) return null;
  const badges = (raw as { badges?: Record<string, string | undefined> })
    .badges;
  if (!badges) return null;
  const entries = Object.entries(badges).filter(([setId, versionId]) => {
    void setId;
    return !!versionId;
  });
  if (entries.length === 0) return null;
  return (
    <>
      {entries.map(([setId, versionId]) => {
        const url = badgeMap[`${setId}/${versionId}`];
        if (!url) return null;
        return (
          <img
            key={setId}
            src={url}
            alt=""
            title={setId.replace(/-/g, " ")}
            className="inline-block h-3.5 w-3.5 shrink-0"
            loading="lazy"
          />
        );
      })}
    </>
  );
}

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
  twitchBadges,
}: {
  messages: UnifiedMessage[];
  isLoading?: boolean;
  error?: string | null;
  onModerate?: (
    platform: string,
    message: UnifiedMessage,
    action: ModerateAction,
    extra?: { durationSeconds?: number },
  ) => void;
  canModerate?: Partial<Record<string, boolean>>;
  twitchBadges?: Record<string, string>;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const isDark = useIsDarkMode();

  useEffect(() => {
    if (autoScroll && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, autoScroll]);

  return (
    <div className="flex flex-col rounded-2xl border border-black/6 dark:border-white/10 bg-white/70 dark:bg-white/3 backdrop-blur-sm shadow-sm shadow-black/3 dark:shadow-black/20 overflow-hidden min-h-70 max-h-[70vh] flex-1">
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
        {messages.map((m) => (
          <div
            key={m.id}
            className="group leading-snug py-1 px-2 -mx-2 rounded-lg hover:bg-black/3 dark:hover:bg-white/4 transition-colors wrap-break-word"
          >
            <span className="inline-flex flex-wrap items-center gap-1.5 align-baseline">
              {m.authorImage && (
                <img
                  src={m.authorImage}
                  alt=""
                  className="h-4 w-4 rounded-full"
                  loading="lazy"
                />
              )}
              <PlatformBadgeIcon platform={m.platform} className="h-3.5 w-3.5" />
              {m.platform === "twitch" && (
                <TwitchBadgeIcons raw={m.raw} badgeMap={twitchBadges} />
              )}
              <span
                className="font-semibold text-foreground/90"
                style={
                  m.platform === "twitch"
                    ? {
                        color: readableTwitchColor(
                          (m.raw as { color?: string } | undefined)?.color,
                          isDark,
                        ),
                      }
                    : undefined
                }
              >
                {m.author}
              </span>
              {canModerate?.[m.platform] &&
                onModerate &&
                (m.platform === "youtube" || m.platform === "twitch") && (
                  <span className="inline-flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    {TIMEOUT_PRESETS.map(({ label, seconds }) => (
                      <button
                        key={seconds}
                        type="button"
                        title={`Timeout ${label}`}
                        aria-label={`Timeout ${label}`}
                        className="min-h-6 px-1.5 py-1 flex items-center justify-center rounded text-[10px] font-semibold text-foreground/50 hover:bg-black/5 dark:hover:bg-white/10 hover:text-foreground active:bg-black/10 dark:active:bg-white/15 touch-manipulation transition-colors"
                        onClick={() =>
                          onModerate(m.platform, m, "timeout", {
                            durationSeconds: seconds,
                          })
                        }
                      >
                        {label.replace(" min", "m")}
                      </button>
                    ))}
                    {!m.deleted && (
                      <button
                        type="button"
                        title="Delete message"
                        aria-label="Delete message"
                        className="min-h-6 min-w-6 p-1 flex items-center justify-center rounded text-foreground/50 hover:bg-black/5 dark:hover:bg-white/10 hover:text-foreground active:bg-black/10 dark:active:bg-white/15 touch-manipulation transition-colors"
                        onClick={() => onModerate(m.platform, m, "delete")}
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Ban user"
                      aria-label="Ban user"
                      className="min-h-6 min-w-6 p-1 flex items-center justify-center rounded text-foreground/50 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 active:bg-red-500/15 touch-manipulation transition-colors"
                      onClick={() => onModerate(m.platform, m, "ban")}
                    >
                      <BanIcon className="h-3.5 w-3.5" />
                    </button>
                  </span>
                )}
              <span className="font-semibold text-foreground/90">:</span>
            </span>{" "}
            <MessageBody
              platform={m.platform}
              text={m.deleted ? "message deleted" : m.text}
              raw={m.raw}
              isDark={isDark}
              deleted={m.deleted}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
