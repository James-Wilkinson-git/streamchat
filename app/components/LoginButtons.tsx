"use client";

interface AuthStatus {
  youtube: boolean;
  twitch: boolean;
}

export function LoginButtons({
  auth,
  onLogout,
}: {
  auth: AuthStatus;
  onLogout?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {auth.youtube ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-green-600 dark:text-green-400 font-medium">
            ✓ YouTube
          </span>
          <a
            href="/api/auth/logout?platform=youtube"
            className="text-xs opacity-70 hover:opacity-100"
          >
            Log out
          </a>
        </div>
      ) : (
        <a
          href="/api/auth/youtube"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-medium text-sm"
        >
          Log in with YouTube
        </a>
      )}
      {auth.twitch ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-green-600 dark:text-green-400 font-medium">
            ✓ Twitch
          </span>
          <a
            href="/api/auth/logout?platform=twitch"
            className="text-xs opacity-70 hover:opacity-100"
          >
            Log out
          </a>
        </div>
      ) : (
        <a
          href="/api/auth/twitch"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm"
        >
          Log in with Twitch
        </a>
      )}
    </div>
  );
}
