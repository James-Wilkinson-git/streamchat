import { NextRequest, NextResponse } from "next/server";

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
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/liveChat/messages?id=${encodeURIComponent(
        messageId
      )}`,
      { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const message =
        res.status === 403
          ? "YouTube moderation requires the manage scope (youtube.force-ssl). This app requests only read-only scope to avoid sensitive scope verification."
          : (err as { error?: { message?: string } })?.error?.message ??
            "Failed to delete message";
      return NextResponse.json(
        { error: message, details: err },
        { status: res.status }
      );
    }
    return NextResponse.json({ ok: true });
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
    const res = await fetch(
      "https://www.googleapis.com/youtube/v3/liveChat/bans?part=snippet",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(banBody),
      }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const message =
        res.status === 403
          ? "YouTube moderation requires the manage scope (youtube.force-ssl). This app requests only read-only scope to avoid sensitive scope verification."
          : (err as { error?: { message?: string } })?.error?.message ??
            "Failed to ban/timeout user";
      return NextResponse.json(
        { error: message, details: err },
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
