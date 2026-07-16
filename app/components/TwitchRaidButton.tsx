"use client";

export function TwitchRaidButton({
  channel,
  className,
}: {
  channel: string;
  className?: string;
}) {
  const openRaidScreen = () => {
    window.open(
      `https://dashboard.twitch.tv/popout/u/${encodeURIComponent(
        channel,
      )}/raid-browser`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <button
      type="button"
      onClick={openRaidScreen}
      className={`inline-flex items-center gap-1 rounded-full bg-purple-600 hover:bg-purple-500 text-white px-3 py-1.5 text-xs font-semibold shadow-sm shadow-purple-600/30 transition-colors ${
        className ?? ""
      }`}
    >
      Raid →
    </button>
  );
}
