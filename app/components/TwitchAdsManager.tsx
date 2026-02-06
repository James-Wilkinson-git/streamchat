"use client";

const TWITCH_ADS_MANAGER_URL =
  "https://dashboard.twitch.tv/popout/u/boardgaymesjames/stream-manager/streamer-ads-manager-panel?uuid=aefc6ef7c2a0e468c5f5c1c1ae29f6dd";

export function TwitchAdsManager() {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">Twitch Ads Manager</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        See when ads will run, snooze ads, and run ads. Twitch blocks embedding
        their dashboard, so open the panel in a new window.
      </p>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4 flex flex-col sm:flex-row items-center gap-4">
        <a
          href={TWITCH_ADS_MANAGER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium px-4 py-2.5 transition-colors"
        >
          Open Ads Manager
        </a>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          Opens Twitch Stream Manager → Ads panel in a new tab. Log in to Twitch
          if prompted.
        </span>
      </div>
    </section>
  );
}
