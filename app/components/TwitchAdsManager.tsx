"use client";

const TWITCH_ADS_MANAGER_URL =
  "https://dashboard.twitch.tv/popout/u/boardgaymesjames/stream-manager/streamer-ads-manager-panel?uuid=aefc6ef7c2a0e468c5f5c1c1ae29f6dd";

export function TwitchAdsManager() {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">Twitch Ads Manager</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        See when ads will run, snooze ads, and run ads. Log in to Twitch for the
        panel to load.
      </p>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 overflow-hidden min-h-[280px]">
        <iframe
          src={TWITCH_ADS_MANAGER_URL}
          title="Twitch Stream Manager - Ads Manager"
          className="w-full h-[320px] border-0"
          allow="fullscreen"
          sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
        />
      </div>
    </section>
  );
}
