import { NextRequest, NextResponse } from "next/server";
import {
  applyRefreshedYouTubeCookie,
  refreshYouTubeAccessToken,
  type RefreshedYouTubeToken,
} from "@/lib/youtube-auth";

export async function GET(request: NextRequest) {
  let token = request.cookies.get("youtube_access_token")?.value;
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
  let refreshed: RefreshedYouTubeToken | null = null;
  let targetVideoId = videoId;
  if (!targetVideoId && channelId) {
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=id&channelId=${channelId}&eventType=live&type=video&key=${
      process.env.YOUTUBE_API_KEY || ""
    }`;
    let searchRes = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (searchRes.status === 401) {
      const refreshToken = request.cookies.get("youtube_refresh_token")?.value;
      refreshed = refreshToken ? await refreshYouTubeAccessToken(refreshToken) : null;
      if (refreshed) {
        token = refreshed.accessToken;
        searchRes = await fetch(searchUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }
    if (!searchRes.ok) {
      const err = await searchRes.json().catch(() => ({}));
      const errorResponse = NextResponse.json(
        { error: "Failed to find live stream", details: err },
        { status: searchRes.status }
      );
      applyRefreshedYouTubeCookie(errorResponse, refreshed);
      return errorResponse;
    }
    const searchData = (await searchRes.json()) as {
      items?: { id?: { videoId?: string } }[];
    };
    targetVideoId = searchData.items?.[0]?.id?.videoId ?? null;
    if (!targetVideoId) {
      const errorResponse = NextResponse.json(
        { error: "No live stream found for this channel" },
        { status: 404 }
      );
      applyRefreshedYouTubeCookie(errorResponse, refreshed);
      return errorResponse;
    }
  }
  const videoUrl = `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails&id=${targetVideoId}`;
  let videoRes = await fetch(videoUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (videoRes.status === 401 && !refreshed) {
    const refreshToken = request.cookies.get("youtube_refresh_token")?.value;
    refreshed = refreshToken ? await refreshYouTubeAccessToken(refreshToken) : null;
    if (refreshed) {
      token = refreshed.accessToken;
      videoRes = await fetch(videoUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }
  if (!videoRes.ok) {
    const err = await videoRes.json().catch(() => ({}));
    const errorResponse = NextResponse.json(
      { error: "Failed to get video details", details: err },
      { status: videoRes.status }
    );
    applyRefreshedYouTubeCookie(errorResponse, refreshed);
    return errorResponse;
  }
  const videoData = (await videoRes.json()) as {
    items?: { liveStreamingDetails?: { activeLiveChatId?: string } }[];
  };
  const liveChatId =
    videoData.items?.[0]?.liveStreamingDetails?.activeLiveChatId;
  if (!liveChatId) {
    const errorResponse = NextResponse.json(
      { error: "This video is not live or has no chat" },
      { status: 404 }
    );
    applyRefreshedYouTubeCookie(errorResponse, refreshed);
    return errorResponse;
  }
  const response = NextResponse.json({ liveChatId, videoId: targetVideoId });
  applyRefreshedYouTubeCookie(response, refreshed);
  return response;
}
