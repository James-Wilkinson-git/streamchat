import { NextRequest, NextResponse } from "next/server";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const TWITCH_CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;

export interface RefreshedTwitchToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// Exchanges the stored refresh token for a new access token. Twitch rotates
// the refresh token on every use, so the response's refresh_token must be
// persisted too or the next refresh will fail. Returns null if refreshing
// isn't possible (no client secret, or Twitch rejects the token).
export async function refreshTwitchAccessToken(
  refreshToken: string,
): Promise<RefreshedTwitchToken | null> {
  if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) return null;
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: TWITCH_CLIENT_ID,
      client_secret: TWITCH_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }).toString(),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
  };
}

// Persists a refreshed access/refresh token pair on the outgoing response's
// cookies. Call this on the NextResponse a route ultimately returns whenever
// a 401 was recovered from via refreshTwitchAccessToken.
export function applyRefreshedTwitchCookies(
  response: NextResponse,
  refreshed: RefreshedTwitchToken | null,
): void {
  if (!refreshed) return;
  response.cookies.set("twitch_access_token", refreshed.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: refreshed.expiresIn,
    path: "/",
  });
  response.cookies.set("twitch_refresh_token", refreshed.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 180, // 180 days
    path: "/",
  });
}

interface TwitchIdentity {
  userId: string;
  login: string;
}

async function validateTwitchToken(
  token: string,
): Promise<TwitchIdentity | null> {
  const res = await fetch("https://id.twitch.tv/oauth2/validate", {
    headers: { Authorization: `OAuth ${token}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { user_id?: string; login?: string };
  if (!data.user_id || !data.login) return null;
  return { userId: data.user_id, login: data.login };
}

export interface TwitchTokenContext {
  token: string;
  userId: string;
  login: string;
  refreshed: RefreshedTwitchToken | null;
}

// Reads the Twitch access token cookie and validates it, transparently
// refreshing via the refresh token cookie if the access token is missing or
// expired. Returns null if the caller has no usable Twitch session at all.
export async function getValidTwitchToken(
  request: NextRequest,
): Promise<TwitchTokenContext | null> {
  let token = request.cookies.get("twitch_access_token")?.value;
  let identity = token ? await validateTwitchToken(token) : null;
  let refreshed: RefreshedTwitchToken | null = null;
  if (!identity) {
    const refreshToken = request.cookies.get("twitch_refresh_token")?.value;
    refreshed = refreshToken
      ? await refreshTwitchAccessToken(refreshToken)
      : null;
    if (refreshed) {
      token = refreshed.accessToken;
      identity = await validateTwitchToken(token);
    }
  }
  if (!token || !identity) return null;
  return { token, userId: identity.userId, login: identity.login, refreshed };
}
