"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LoginButtons } from "../components/LoginButtons";

function readErrorParam(key: string): string | null {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get(key);
  return value ? decodeURIComponent(value) : null;
}

export default function SetupPage() {
  const [auth, setAuth] = useState({ youtube: false, twitch: false });
  const [youtubeError] = useState<string | null>(() =>
    readErrorParam("youtube_error"),
  );
  const [twitchError] = useState<string | null>(() =>
    readErrorParam("twitch_error"),
  );

  const fetchAuthStatus = useCallback(async () => {
    const res = await fetch("/api/auth/status", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setAuth(data);
    }
  }, []);

  useEffect(() => {
    // Standard fetch-on-mount; same pattern used unflagged in app/page.tsx.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    if (youtubeError || twitchError) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [youtubeError, twitchError]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center px-4 py-10 safe-area-padding">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Stream Chat Setup
          </h1>
          <p className="text-sm text-foreground/50 mt-1.5">
            Log in to connect your YouTube and Twitch chats. You will be asked
            to Grant permissions so that you can moderate, you will see on
            YouTube an insecure warning until the app is verified this is
            expected as a test user.
          </p>
        </div>

        <LoginButtons auth={auth} />

        {(youtubeError || twitchError) && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 dark:text-red-400 space-y-1">
            {youtubeError && <p>YouTube: {youtubeError}</p>}
            {twitchError && <p>Twitch: {twitchError}</p>}
          </div>
        )}

        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-foreground text-background px-4 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          Open chat view →
        </Link>
      </div>
    </div>
  );
}
