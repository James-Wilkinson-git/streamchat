"use client";

import { useRef, useState } from "react";

function parseYouTubeInput(input: string): {
  videoId?: string;
  channelId?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) return {};
  const videoMatch = trimmed.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (videoMatch) return { videoId: videoMatch[1] };
  const channelMatch = trimmed.match(
    /youtube\.com\/(?:channel\/|c\/|@)([a-zA-Z0-9_-]+)/
  );
  if (channelMatch) return { channelId: channelMatch[1] };
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return { videoId: trimmed };
  return {};
}

export function YouTubeStreamInput({
  onStart,
}: {
  onStart: (videoId: string | null, channelId: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const raw = inputRef.current?.value ?? "";
    const { videoId, channelId } = parseYouTubeInput(raw);
    if (!videoId && !channelId) {
      setError("Enter a YouTube video URL, channel URL, or video ID");
      return;
    }
    onStart(videoId ?? null, channelId ?? null);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="text"
        name="youtube-url"
        autoComplete="off"
        defaultValue=""
        placeholder="YouTube video or channel URL"
        className="w-full px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 touch-manipulation"
      />
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button
        type="submit"
        className="px-4 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-medium"
      >
        Load YouTube chat
      </button>
    </form>
  );
}

export function TwitchStreamInput({
  onStart,
  disabled,
}: {
  onStart: (channel: string) => void;
  disabled?: boolean;
}) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const channel = input
      .trim()
      .toLowerCase()
      .replace(/^#/, "")
      .split(/[\s/]/)[0];
    if (!channel) {
      setError("Enter a Twitch channel name");
      return;
    }
    onStart(channel);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Twitch channel name"
        className="w-full px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-foreground placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
        disabled={disabled}
      />
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button
        type="submit"
        disabled={disabled}
        className="px-4 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-medium"
      >
        Load Twitch chat
      </button>
    </form>
  );
}
