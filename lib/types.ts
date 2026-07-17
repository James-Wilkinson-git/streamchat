// Unified chat message shape for all platforms
export type Platform = "youtube" | "twitch" | "tiktok" | "instagram";

export interface UnifiedMessage {
  id: string;
  platform: Platform;
  author: string;
  authorImage?: string;
  text: string;
  timestamp: number;
  raw?: unknown;
  deleted?: boolean;
}

// YouTube API types (simplified)
export interface YouTubeLiveChatMessage {
  id: string;
  snippet: {
    displayMessage: string;
    publishedAt: string;
    type: string;
  };
  authorDetails?: {
    displayName: string;
    profileImageUrl?: string;
  };
}

// Twitch message (from tmi.js)
export interface TwitchChatMessage {
  username?: string;
  "display-name"?: string;
  message: string;
  id?: string;
  time?: string;
}
