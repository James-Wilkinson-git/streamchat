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

// YouTube API types (simplified to the fields this app reads)
export interface YouTubeSuperChatDetails {
  amountMicros: string;
  currency: string;
  amountDisplayString: string;
  userComment?: string;
  tier: number;
}

export interface YouTubeSuperStickerDetails {
  superStickerMetadata: {
    stickerId: string;
    altText: string;
    language?: string;
  };
  amountMicros: string;
  currency: string;
  amountDisplayString: string;
  tier: number;
}

export interface YouTubeNewSponsorDetails {
  memberLevelName: string;
  isUpgrade: boolean;
}

export interface YouTubeMemberMilestoneChatDetails {
  userComment?: string;
  memberMonth: number;
  memberLevelName: string;
}

export interface YouTubeMembershipGiftingDetails {
  giftMembershipsCount: number;
  giftMembershipsLevelName: string;
}

export interface YouTubeGiftMembershipReceivedDetails {
  memberLevelName: string;
  gifterChannelId: string;
  associatedMembershipGiftingMessageId: string;
}

export interface YouTubeLiveChatMessage {
  id: string;
  snippet: {
    displayMessage?: string;
    publishedAt: string;
    type: string;
    superChatDetails?: YouTubeSuperChatDetails;
    superStickerDetails?: YouTubeSuperStickerDetails;
    newSponsorDetails?: YouTubeNewSponsorDetails;
    memberMilestoneChatDetails?: YouTubeMemberMilestoneChatDetails;
    membershipGiftingDetails?: YouTubeMembershipGiftingDetails;
    giftMembershipReceivedDetails?: YouTubeGiftMembershipReceivedDetails;
  };
  authorDetails?: {
    displayName: string;
    profileImageUrl?: string;
    channelId?: string;
    isVerified?: boolean;
    isChatOwner?: boolean;
    isChatSponsor?: boolean;
    isChatModerator?: boolean;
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
