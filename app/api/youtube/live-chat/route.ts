import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("youtube_access_token")?.value;
  if (!token) {
    return NextResponse.json(
      { error: "Not authenticated with YouTube" },
      { status: 401 }
    );
  }
  const liveChatId = request.nextUrl.searchParams.get("liveChatId");
  const pageToken = request.nextUrl.searchParams.get("pageToken") ?? undefined;
  if (!liveChatId) {
    return NextResponse.json({ error: "liveChatId required" }, { status: 400 });
  }
  const params = new URLSearchParams({
    part: "id,snippet,authorDetails",
    liveChatId,
    maxResults: "200",
  });
  if (pageToken) params.set("pageToken", pageToken);
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/liveChat/messages?${params}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return NextResponse.json(
      { error: "YouTube API error", details: err },
      { status: res.status }
    );
  }
  const data = (await res.json()) as {
    items?: unknown[];
    nextPageToken?: string;
    pollingIntervalMillis?: number;
    offlineAt?: string;
  };
  return NextResponse.json({
    items: data.items ?? [],
    nextPageToken: data.nextPageToken,
    pollingIntervalMillis: data.pollingIntervalMillis ?? 5000,
    offlineAt: data.offlineAt,
  });
}
