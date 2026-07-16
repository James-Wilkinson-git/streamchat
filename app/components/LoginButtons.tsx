"use client";

interface AuthStatus {
  youtube: boolean;
  twitch: boolean;
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function TwitchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
      <path d="M4.5 2 2 6.5v13h5.5V22l3.5-2.5h4L20 14V2H4.5Zm13.5 11-3 3h-4l-2.5 2.5V16H5V4h13v9Z" />
      <rect x="9" y="6.5" width="2" height="5.5" />
      <rect x="14" y="6.5" width="2" height="5.5" />
    </svg>
  );
}

function PlatformCard({
  name,
  connected,
  colorClass,
  loginHref,
  logoutHref,
  icon,
}: {
  name: string;
  connected: boolean;
  colorClass: string;
  loginHref: string;
  logoutHref: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.06] dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-4 py-3">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorClass}`}
        >
          {icon}
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground/90">{name}</p>
          <p
            className={`text-xs ${
              connected
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-foreground/40"
            }`}
          >
            {connected ? "Connected" : "Not connected"}
          </p>
        </div>
      </div>
      {connected ? (
        <a
          href={logoutHref}
          className="shrink-0 text-xs font-medium text-foreground/40 hover:text-foreground/80 transition-colors"
        >
          Log out
        </a>
      ) : (
        <a
          href={loginHref}
          className={`shrink-0 inline-flex items-center rounded-lg ${colorClass} text-white px-3 py-1.5 text-xs font-semibold hover:brightness-110 transition-[filter]`}
        >
          Connect
        </a>
      )}
    </div>
  );
}

export function LoginButtons({
  auth,
}: {
  auth: AuthStatus;
  onLogout?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <PlatformCard
        name="YouTube"
        connected={auth.youtube}
        colorClass="bg-red-600"
        loginHref="/api/auth/youtube"
        logoutHref="/api/auth/logout?platform=youtube"
        icon={<YouTubeIcon />}
      />
      <PlatformCard
        name="Twitch"
        connected={auth.twitch}
        colorClass="bg-purple-600"
        loginHref="/api/auth/twitch"
        logoutHref="/api/auth/logout?platform=twitch"
        icon={<TwitchIcon />}
      />
    </div>
  );
}
