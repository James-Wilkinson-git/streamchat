import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("youtube_access_token")?.value;
  if (!token) {
    return NextResponse.json(
      { error: "Not authenticated with YouTube" },
      { status: 401 }
    );
  }
  const videoId = request.nextUrl.searchParams.get("videoId");
  const channelId = request.nextUrl.searchParams.get("channelId");
  if (!videoId && !channelId) {
    return NextResponse.json(
      { error: "Provide videoId or channelId" },
      { status: 400 }
    );
  }
  let targetVideoId = videoId;
  if (!targetVideoId && channelId) {
    const searchRes = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=id&channelId=${channelId}&eventType=live&type=video&key=${
        process.env.YOUTUBE_API_KEY || ""
      }`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!searchRes.ok) {
      const err = await searchRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: "Failed to find live stream", details: err },
        { status: searchRes.status }
      );
    }
    const searchData = (await searchRes.json()) as {
      items?: { id?: { videoId?: string } }[];
    };
    targetVideoId = searchData.items?.[0]?.id?.videoId ?? null;
    if (!targetVideoId) {
      return NextResponse.json(
        { error: "No live stream found for this channel" },
        { status: 404 }
      );
    }
  }
  const videoRes = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails&id=${targetVideoId}`,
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
    items?: { liveStreamingDetails?: { activeLiveChatId?: string } }[];
  };
  const liveChatId =
    videoData.items?.[0]?.liveStreamingDetails?.activeLiveChatId;
  if (!liveChatId) {
    return NextResponse.json(
      { error: "This video is not live or has no chat" },
      { status: 404 }
    );
  }
  return NextResponse.json({ liveChatId, videoId: targetVideoId });
}
