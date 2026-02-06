import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("youtube_access_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated with YouTube" }, { status: 401 });
  }
  const channelsRes = await fetch(
    "https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true",
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!channelsRes.ok) {
    const err = await channelsRes.json().catch(() => ({}));
    return NextResponse.json(
      { error: "Failed to get channel", details: err },
      { status: channelsRes.status }
    );
  }
  const channelsData = (await channelsRes.json()) as { items?: { id: string }[] };
  const channelId = channelsData.items?.[0]?.id;
  if (!channelId) {
    return NextResponse.json({ error: "No channel found" }, { status: 404 });
  }
  const searchRes = await fetch(
    `https://www.googleapis.com/youtube/v3/search?part=id,snippet&channelId=${channelId}&eventType=live&type=video`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!searchRes.ok) {
    const err = await searchRes.json().catch(() => ({}));
    return NextResponse.json(
      { error: "Failed to find live stream", details: err },
      { status: searchRes.status }
    );
  }
  const searchData = (await searchRes.json()) as { items?: { id?: { videoId?: string } }[] };
  const videoId = searchData.items?.[0]?.id?.videoId ?? null;
  if (!videoId) {
    return NextResponse.json(
      { error: "You are not live", live: false },
      { status: 404 }
    );
  }
  const videoRes = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails,snippet&id=${videoId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!videoRes.ok) {
    const err = await videoRes.json().catch(() => ({}));
    return NextResponse.json(
      { error: "Failed to get video details", details: err },
      { status: videoRes.status }
    );
  }
  const videoData = (await videoRes.json()) as {
    items?: { liveStreamingDetails?: { activeLiveChatId?: string }; snippet?: { title?: string } }[];
  };
  const liveChatId = videoData.items?.[0]?.liveStreamingDetails?.activeLiveChatId;
  const title = videoData.items?.[0]?.snippet?.title ?? "Live";
  if (!liveChatId) {
    return NextResponse.json(
      { error: "No active chat for this stream", live: true, videoId },
      { status: 404 }
    );
  }
  return NextResponse.json({ liveChatId, videoId, title });
}
