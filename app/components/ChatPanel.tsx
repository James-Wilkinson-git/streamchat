"use client";

import { useEffect, useRef, useState } from "react";
import type { UnifiedMessage } from "@/lib/types";

const PLATFORM_COLORS: Record<string, string> = {
  youtube: "bg-red-500/20 border-red-500/50",
  twitch: "bg-purple-500/20 border-purple-500/50",
  tiktok: "bg-zinc-500/20 border-zinc-500/50",
  instagram: "bg-pink-500/20 border-pink-500/50",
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
  title,
  platform,
  messages,
  isLoading,
  error,
  onClear,
  onModerate,
  canModerate,
}: {
  title: string;
  platform: string;
  messages: UnifiedMessage[];
  isLoading?: boolean;
  error?: string | null;
  onClear?: () => void;
  onModerate?: (
    platform: string,
    message: UnifiedMessage,
    action: ModerateAction,
    extra?: { durationSeconds?: number }
  ) => void;
  canModerate?: boolean;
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

  const borderClass =
    PLATFORM_COLORS[platform] ?? "bg-zinc-500/20 border-zinc-500/50";
  const label = PLATFORM_LABELS[platform] ?? platform;

  return (
    <div
      className={`flex flex-col rounded-2xl border-2 ${borderClass} overflow-hidden min-h-[280px] max-h-[50vh] md:max-h-[60vh] flex-1`}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 shrink-0 border-b border-current/20">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
            {label}
          </span>
          {title && (
            <span className="text-sm font-medium truncate" title={title}>
              {title}
            </span>
          )}
        </div>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center text-sm opacity-70 hover:opacity-100 px-4 py-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 active:bg-black/15 dark:active:bg-white/15 touch-manipulation"
          >
            Clear
          </button>
        )}
      </div>
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2 text-sm"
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
          <div className="text-zinc-500 dark:text-zinc-400 text-sm py-4">
            Connecting…
          </div>
        )}
        {!error && messages.length === 0 && !isLoading && (
          <div className="text-zinc-500 dark:text-zinc-400 text-sm py-4">
            No messages yet. Start the stream or wait for chat.
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className="group wrap-break-word leading-snug py-0.5 flex items-start gap-1"
          >
            <div className="flex-1 min-w-0 wrap-break-word">
              <span className="font-semibold text-foreground/90 mr-1.5">
                {m.author}:
              </span>
              <span className="text-foreground/80">{m.text}</span>
            </div>
            {canModerate &&
              onModerate &&
              (platform === "youtube" || platform === "twitch") && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    aria-label="Moderator actions"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-base opacity-70 hover:opacity-100 active:opacity-100 active:bg-black/10 dark:active:bg-white/10 touch-manipulation"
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
                      className="fixed z-50 py-2 rounded-xl bg-zinc-800 dark:bg-zinc-700 border-2 border-zinc-600 shadow-xl min-w-[180px]"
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
                        className="w-full text-left px-4 py-3 min-h-[48px] text-base rounded-lg hover:bg-zinc-700 dark:hover:bg-zinc-600 active:bg-zinc-600 dark:active:bg-zinc-500 touch-manipulation"
                        onClick={() => {
                          onModerate(platform, m, "delete");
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
                          className="w-full text-left px-4 py-3 min-h-[48px] text-base rounded-lg hover:bg-zinc-700 dark:hover:bg-zinc-600 active:bg-zinc-600 dark:active:bg-zinc-500 touch-manipulation"
                          onClick={() => {
                            onModerate(platform, m, "timeout", {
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
                        className="w-full text-left px-4 py-3 min-h-[48px] text-base rounded-lg hover:bg-zinc-700 dark:hover:bg-zinc-600 active:bg-zinc-600 dark:active:bg-zinc-500 text-red-400 touch-manipulation"
                        onClick={() => {
                          onModerate(platform, m, "ban");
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
        ))}
      </div>
    </div>
  );
}
