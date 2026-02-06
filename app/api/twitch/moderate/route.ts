import { NextRequest, NextResponse } from "next/server";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

async function getTwitchUserFromToken(accessToken: string) {
  const res = await fetch("https://id.twitch.tv/oauth2/validate", {
    headers: { Authorization: `OAuth ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { user_id?: string; login?: string };
  return data.user_id ? { userId: data.user_id, login: data.login } : null;
}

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
  const token = request.cookies.get("twitch_access_token")?.value;
  if (!token || !TWITCH_CLIENT_ID) {
    return NextResponse.json(
      { error: "Not authenticated with Twitch or Twitch not configured" },
      { status: 401 }
    );
  }
  const moderator = await getTwitchUserFromToken(token);
  if (!moderator) {
    return NextResponse.json(
      { error: "Invalid Twitch token" },
      { status: 401 }
    );
  }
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
    return NextResponse.json(
      { error: "channel (broadcaster login) required" },
      { status: 400 }
    );
  }
  const broadcasterId = await getUserIdByLogin(token, channel.trim());
  if (!broadcasterId) {
    return NextResponse.json(
      { error: "Could not resolve broadcaster" },
      { status: 400 }
    );
  }
  if (action === "delete") {
    if (!messageId) {
      return NextResponse.json(
        { error: "messageId required for delete" },
        { status: 400 }
      );
    }
    const params = new URLSearchParams({
      broadcaster_id: broadcasterId,
      moderator_id: moderator.userId,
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
      return NextResponse.json(
        { error: "Failed to delete message", details: err },
        { status: res.status }
      );
    }
    return NextResponse.json({ ok: true });
  }
  if (action === "timeout" || action === "ban") {
    let targetUserId = userId;
    if (!targetUserId && userLogin) {
      targetUserId = (await getUserIdByLogin(token, userLogin)) ?? undefined;
    }
    if (!targetUserId) {
      return NextResponse.json(
        { error: "userId or userLogin required for timeout/ban" },
        { status: 400 }
      );
    }
    const duration = action === "timeout" ? durationSeconds ?? 300 : undefined;
    const res = await fetch(
      `https://api.twitch.tv/helix/moderation/bans?broadcaster_id=${broadcasterId}&moderator_id=${moderator.userId}`,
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
      return NextResponse.json(
        { error: "Failed to timeout/ban user", details: err },
        { status: res.status }
      );
    }
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json(
    { error: "action must be delete, timeout, or ban" },
    { status: 400 }
  );
}
