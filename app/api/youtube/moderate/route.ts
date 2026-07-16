import { NextRequest, NextResponse } from "next/server";
import {
  applyRefreshedYouTubeCookie,
  refreshYouTubeAccessToken,
  type RefreshedYouTubeToken,
} from "@/lib/youtube-auth";

async function fetchWithRefresh(
  request: NextRequest,
  token: string,
  doFetch: (accessToken: string) => Promise<Response>
): Promise<{ res: Response; token: string; refreshed: RefreshedYouTubeToken | null }> {
  let res = await doFetch(token);
  let refreshed: RefreshedYouTubeToken | null = null;
  if (res.status === 401) {
    const refreshToken = request.cookies.get("youtube_refresh_token")?.value;
    refreshed = refreshToken ? await refreshYouTubeAccessToken(refreshToken) : null;
    if (refreshed) {
      token = refreshed.accessToken;
      res = await doFetch(token);
    }
  }
  return { res, token, refreshed };
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("youtube_access_token")?.value;
  if (!token) {
    return NextResponse.json(
      { error: "Not authenticated with YouTube" },
      { status: 401 }
    );
  }
  const body = await request.json().catch(() => ({}));
  const { action, messageId, liveChatId, channelId, durationSeconds } =
    body as {
      action?: string;
      messageId?: string;
      liveChatId?: string;
      channelId?: string;
      durationSeconds?: number;
    };
  if (action === "delete") {
    if (!messageId) {
      return NextResponse.json(
        { error: "messageId required for delete" },
        { status: 400 }
      );
    }
    const { res, refreshed } = await fetchWithRefresh(request, token, (accessToken) =>
      fetch(
        `https://www.googleapis.com/youtube/v3/liveChat/messages?id=${encodeURIComponent(
          messageId
        )}`,
        { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } }
      )
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const message =
        res.status === 403
          ? "YouTube rejected this moderation action. Try logging out and back into YouTube to re-grant permission."
          : (err as { error?: { message?: string } })?.error?.message ??
            "Failed to delete message";
      const errorResponse = NextResponse.json(
        { error: message, details: err },
        { status: res.status }
      );
      applyRefreshedYouTubeCookie(errorResponse, refreshed);
      return errorResponse;
    }
    const response = NextResponse.json({ ok: true });
    applyRefreshedYouTubeCookie(response, refreshed);
    return response;
  }
  if (action === "timeout" || action === "ban") {
    if (!liveChatId || !channelId) {
      return NextResponse.json(
        { error: "liveChatId and channelId required for ban/timeout" },
        { status: 400 }
      );
    }
    const banBody = {
      snippet: {
        liveChatId,
        type:
          durationSeconds && durationSeconds > 0 ? "temporary" : "permanent",
        banDurationSeconds: durationSeconds ?? 0,
        bannedUserDetails: { channelId },
      },
    };
    const { res, refreshed } = await fetchWithRefresh(request, token, (accessToken) =>
      fetch("https://www.googleapis.com/youtube/v3/liveChat/bans?part=snippet", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(banBody),
      })
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const message =
        res.status === 403
          ? "YouTube rejected this moderation action. Try logging out and back into YouTube to re-grant permission."
          : (err as { error?: { message?: string } })?.error?.message ??
            "Failed to ban/timeout user";
      const errorResponse = NextResponse.json(
        { error: message, details: err },
        { status: res.status }
      );
      applyRefreshedYouTubeCookie(errorResponse, refreshed);
      return errorResponse;
    }
    const response = NextResponse.json({ ok: true });
    applyRefreshedYouTubeCookie(response, refreshed);
    return response;
  }
  return NextResponse.json(
    { error: "action must be delete, timeout, or ban" },
    { status: 400 }
  );
}
