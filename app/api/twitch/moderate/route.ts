import { NextRequest, NextResponse } from "next/server";
import { applyRefreshedTwitchCookies, getValidTwitchToken } from "@/lib/twitch-auth";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

async function getUserIdByLogin(accessToken: string, login: string) {
  const res = await fetch(
    `https://api.twitch.tv/helix/users?login=${encodeURIComponent(login)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Client-Id": TWITCH_CLIENT_ID ?? "",
      },
    }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { data?: { id: string }[] };
  return data.data?.[0]?.id ?? null;
}

export async function POST(request: NextRequest) {
  const ctx = await getValidTwitchToken(request);
  if (!ctx || !TWITCH_CLIENT_ID) {
    return NextResponse.json(
      { error: "Not authenticated with Twitch or Twitch not configured" },
      { status: 401 }
    );
  }
  const { token, userId: moderatorId, refreshed } = ctx;
  const body = await request.json().catch(() => ({}));
  const { action, channel, messageId, userId, userLogin, durationSeconds } =
    body as {
      action?: string;
      channel?: string;
      messageId?: string;
      userId?: string;
      userLogin?: string;
      durationSeconds?: number;
    };
  if (!channel?.trim()) {
    const errorResponse = NextResponse.json(
      { error: "channel (broadcaster login) required" },
      { status: 400 }
    );
    applyRefreshedTwitchCookies(errorResponse, refreshed);
    return errorResponse;
  }
  const broadcasterId = await getUserIdByLogin(token, channel.trim());
  if (!broadcasterId) {
    const errorResponse = NextResponse.json(
      { error: "Could not resolve broadcaster" },
      { status: 400 }
    );
    applyRefreshedTwitchCookies(errorResponse, refreshed);
    return errorResponse;
  }
  if (action === "delete") {
    if (!messageId) {
      const errorResponse = NextResponse.json(
        { error: "messageId required for delete" },
        { status: 400 }
      );
      applyRefreshedTwitchCookies(errorResponse, refreshed);
      return errorResponse;
    }
    const params = new URLSearchParams({
      broadcaster_id: broadcasterId,
      moderator_id: moderatorId,
      message_id: messageId,
    });
    const res = await fetch(
      `https://api.twitch.tv/helix/moderation/chat?${params}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Client-Id": TWITCH_CLIENT_ID,
        },
      }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const errorResponse = NextResponse.json(
        { error: "Failed to delete message", details: err },
        { status: res.status }
      );
      applyRefreshedTwitchCookies(errorResponse, refreshed);
      return errorResponse;
    }
    const response = NextResponse.json({ ok: true });
    applyRefreshedTwitchCookies(response, refreshed);
    return response;
  }
  if (action === "timeout" || action === "ban") {
    let targetUserId = userId;
    if (!targetUserId && userLogin) {
      targetUserId = (await getUserIdByLogin(token, userLogin)) ?? undefined;
    }
    if (!targetUserId) {
      const errorResponse = NextResponse.json(
        { error: "userId or userLogin required for timeout/ban" },
        { status: 400 }
      );
      applyRefreshedTwitchCookies(errorResponse, refreshed);
      return errorResponse;
    }
    const duration = action === "timeout" ? durationSeconds ?? 300 : undefined;
    const res = await fetch(
      `https://api.twitch.tv/helix/moderation/bans?broadcaster_id=${broadcasterId}&moderator_id=${moderatorId}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Client-Id": TWITCH_CLIENT_ID,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: [
            {
              user_id: targetUserId,
              ...(duration != null && { duration }),
              reason: "Moderated from Stream Chat app",
            },
          ],
        }),
      }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const errorResponse = NextResponse.json(
        { error: "Failed to timeout/ban user", details: err },
        { status: res.status }
      );
      applyRefreshedTwitchCookies(errorResponse, refreshed);
      return errorResponse;
    }
    const response = NextResponse.json({ ok: true });
    applyRefreshedTwitchCookies(response, refreshed);
    return response;
  }
  const errorResponse = NextResponse.json(
    { error: "action must be delete, timeout, or ban" },
    { status: 400 }
  );
  applyRefreshedTwitchCookies(errorResponse, refreshed);
  return errorResponse;
}
