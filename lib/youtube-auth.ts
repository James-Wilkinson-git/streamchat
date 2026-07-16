import { NextResponse } from "next/server";

const YOUTUBE_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID;
const YOUTUBE_CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET;

export interface RefreshedYouTubeToken {
  accessToken: string;
  expiresIn: number;
}

// Exchanges the stored refresh token for a new access token. Returns null if
// refreshing isn't possible (no client secret, or Google rejects the token).
export async function refreshYouTubeAccessToken(
  refreshToken: string
): Promise<RefreshedYouTubeToken | null> {
  if (!YOUTUBE_CLIENT_ID || !YOUTUBE_CLIENT_SECRET) return null;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: YOUTUBE_CLIENT_ID,
      client_secret: YOUTUBE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }).toString(),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
  };
  return { accessToken: data.access_token, expiresIn: data.expires_in };
}

// Persists a refreshed access token on the outgoing response's cookies. Call
// this on the NextResponse a route ultimately returns whenever a 401 was
// recovered from via refreshYouTubeAccessToken.
export function applyRefreshedYouTubeCookie(
  response: NextResponse,
  refreshed: RefreshedYouTubeToken | null
): void {
  if (!refreshed) return;
  response.cookies.set("youtube_access_token", refreshed.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: refreshed.expiresIn,
    path: "/",
  });
}
