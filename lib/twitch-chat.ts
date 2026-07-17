// In-memory store for Twitch chat messages per channel (server-side)
// tmi.js runs in API route; we accumulate messages here for SSE or polling

import type { ChatUserstate } from "tmi.js";

export interface StoredTwitchMessage {
  id: string;
  username: string;
  displayName: string;
  userId?: string; // Twitch user id for moderation (ban/timeout)
  message: string;
  timestamp: number;
  color?: string;
  /** Emote positions from IRC tags: emote_id -> ['start-end', ...] (zero-based) */
  emotes?: Record<string, string[]>;
  /** Chat badges from IRC tags: badge set_id -> version_id */
  badges?: Record<string, string | undefined>;
}

const channelMessages = new Map<string, StoredTwitchMessage[]>();
const MAX_MESSAGES_PER_CHANNEL = 500;

export function getTwitchMessages(channel: string): StoredTwitchMessage[] {
  const normalized = channel.toLowerCase().replace(/^#/, "");
  return channelMessages.get(normalized) ?? [];
}

export function addTwitchMessage(
  channel: string,
  userstate: ChatUserstate,
  message: string
): void {
  const normalized = channel.toLowerCase().replace(/^#/, "");
  let list = channelMessages.get(normalized);
  if (!list) {
    list = [];
    channelMessages.set(normalized, list);
  }
  const id =
    userstate.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  list.push({
    id,
    username: userstate.username ?? "?",
    displayName: userstate["display-name"] ?? userstate.username ?? "?",
    userId: userstate["user-id"],
    message,
    timestamp: Date.now(),
    color: userstate.color,
    emotes: userstate.emotes,
    badges: userstate.badges,
  });
  if (list.length > MAX_MESSAGES_PER_CHANNEL) {
    list.splice(0, list.length - MAX_MESSAGES_PER_CHANNEL);
  }
}

export function clearTwitchChannel(channel: string): void {
  const normalized = channel.toLowerCase().replace(/^#/, "");
  channelMessages.delete(normalized);
}
