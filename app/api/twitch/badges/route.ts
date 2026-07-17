import { NextRequest, NextResponse } from "next/server";
import { applyRefreshedTwitchCookies, getValidTwitchToken } from "@/lib/twitch-auth";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

interface BadgeVersion {
  id: string;
  image_url_2x: string;
  image_url_4x: string;
}

interface BadgeSet {
  set_id: string;
  versions: BadgeVersion[];
}

async function getUserIdByLogin(
  token: string,
  login: string,
): Promise<string | null> {
  const res = await fetch(
    `https://api.twitch.tv/helix/users?login=${encodeURIComponent(login)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": TWITCH_CLIENT_ID ?? "",
      },
    },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { data?: { id: string }[] };
  return data.data?.[0]?.id ?? null;
}

function mergeBadgeSets(sets: BadgeSet[], into: Map<string, string>): void {
  for (const set of sets) {
    for (const version of set.versions) {
      into.set(
        `${set.set_id}/${version.id}`,
        version.image_url_4x || version.image_url_2x,
      );
    }
  }
}

// Badge sets rarely change; cache per channel to avoid hammering Helix on every chat poll.
const CACHE_TTL_MS = 10 * 60 * 1000;
const badgeCache = new Map<
  string,
  { badges: Record<string, string>; expires: number }
>();

export async function GET(request: NextRequest) {
  const channel = request.nextUrl.searchParams.get("channel");
  if (!channel?.trim()) {
    return NextResponse.json({ error: "channel required" }, { status: 400 });
  }
  const ctx = await getValidTwitchToken(request);
  if (!ctx || !TWITCH_CLIENT_ID) {
    return NextResponse.json(
      { error: "Not authenticated with Twitch" },
      { status: 401 },
    );
  }
  const { token, refreshed } = ctx;

  const normalized = channel.trim().toLowerCase();
  const cached = badgeCache.get(normalized);
  if (cached && cached.expires > Date.now()) {
    const response = NextResponse.json({ badges: cached.badges });
    applyRefreshedTwitchCookies(response, refreshed);
    return response;
  }

  const broadcasterId = await getUserIdByLogin(token, normalized);
  if (!broadcasterId) {
    const errorResponse = NextResponse.json(
      { error: "Could not resolve channel" },
      { status: 400 },
    );
    applyRefreshedTwitchCookies(errorResponse, refreshed);
    return errorResponse;
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    "Client-Id": TWITCH_CLIENT_ID,
  };
  const [globalRes, channelRes] = await Promise.all([
    fetch("https://api.twitch.tv/helix/chat/badges/global", { headers }),
    fetch(
      `https://api.twitch.tv/helix/chat/badges?broadcaster_id=${broadcasterId}`,
      { headers },
    ),
  ]);

  const merged = new Map<string, string>();
  if (globalRes.ok) {
    const data = (await globalRes.json()) as { data?: BadgeSet[] };
    mergeBadgeSets(data.data ?? [], merged);
  }
  if (channelRes.ok) {
    // Channel-specific sets (e.g. custom sub tiers) override global entries with the same set/version.
    const data = (await channelRes.json()) as { data?: BadgeSet[] };
    mergeBadgeSets(data.data ?? [], merged);
  }

  const badges = Object.fromEntries(merged);
  badgeCache.set(normalized, { badges, expires: Date.now() + CACHE_TTL_MS });
  const response = NextResponse.json({ badges });
  applyRefreshedTwitchCookies(response, refreshed);
  return response;
}
