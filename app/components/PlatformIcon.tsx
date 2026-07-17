export function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function TwitchIcon({ className }: { className?: string }) {
  // viewBox is cropped to the artwork's actual ink bounds (not the full
  // 24x24 canvas) so flexbox centering of the <svg> box also centers the
  // visible glyph — the full shape has a tail that skews the naive centering.
  return (
    <svg viewBox="2 2 18 20" className={className}>
      <path d="M4.5 2 2 6.5v13h5.5V22l3.5-2.5h4L20 14V2H4.5Zm13.5 11-3 3h-4l-2.5 2.5V16H5V4h13v9Z" />
      <rect x="9" y="6.5" width="2" height="5.5" />
      <rect x="14" y="6.5" width="2" height="5.5" />
    </svg>
  );
}

const PLATFORM_ICON_BG: Record<string, string> = {
  youtube: "bg-red-600",
  twitch: "bg-purple-600",
};

const PLATFORM_ICON: Record<
  string,
  (props: { className?: string }) => React.ReactElement
> = {
  youtube: YouTubeIcon,
  twitch: TwitchIcon,
};

const PLATFORM_LABELS: Record<string, string> = {
  youtube: "YouTube",
  twitch: "Twitch",
  tiktok: "TikTok",
  instagram: "Instagram",
};

export function PlatformBadgeIcon({
  platform,
  className,
}: {
  platform: string;
  className?: string;
}) {
  const Icon = PLATFORM_ICON[platform];
  const bg = PLATFORM_ICON_BG[platform] ?? "bg-zinc-500";
  const label = PLATFORM_LABELS[platform] ?? platform;
  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${bg} ${
        className ?? "h-4 w-4"
      }`}
    >
      {Icon ? (
        <Icon className="h-3 w-3 fill-white" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-white" />
      )}
    </span>
  );
}
