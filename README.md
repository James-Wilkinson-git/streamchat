# Stream Chat

A web app that combines **YouTube** and **Twitch** live chats in one place. Designed to work on iPad and desktop.

- **YouTube**: Log in with Google, paste a live video or channel URL, and see live chat.
- **Twitch**: Enter a channel name (no login required to read chat) and see messages in real time.
- **TikTok & Instagram**: Not supported — these platforms do not offer public live chat APIs for third-party apps.

## Setup

### 1. Install and run

```bash
npm install
cp .env.example .env
# Edit .env with your credentials (see below)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). On iPad, use the same URL (ensure your iPad and dev machine are on the same network, or deploy and use the deployed URL).

### 2. YouTube (required for YouTube chat)

1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project (or pick one) → **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**.
3. Application type: **Web application**.
4. Under **Authorized redirect URIs** add:  
   `http://localhost:3000/api/auth/youtube/callback`  
   (Use your production URL when you deploy, e.g. `https://yourdomain.com/api/auth/youtube/callback`.)
5. Enable **YouTube Data API v3** for the project: **APIs & Services** → **Library** → search “YouTube Data API v3” → Enable.
6. Copy the **Client ID** and **Client secret** into `.env` as `YOUTUBE_CLIENT_ID` and `YOUTUBE_CLIENT_SECRET`.

### 3. Twitch (optional for reading chat; required for “Log in with Twitch”)

1. Go to [Twitch Developer Console](https://dev.twitch.tv/console/apps) → **Register Your Application**.
2. Set **OAuth Redirect URLs** to:  
   `http://localhost:3000/api/auth/twitch/callback`  
   (Again, use your production URL when you deploy.)
3. Copy the **Client ID** and create a **Client Secret**.
4. Put them in `.env` as `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET`.

**Note:** Twitch chat can be read without logging in. You only need Twitch OAuth if you want the “Log in with Twitch” button (e.g. for future features like sending messages).

### 4. Production

Set `NEXT_PUBLIC_APP_URL` to your public URL (e.g. `https://yourdomain.com`) and use that same base URL in your YouTube and Twitch redirect URIs.

## Usage

- **YouTube**: Log in with YouTube, then paste a **live** YouTube video URL, channel URL, or video ID. The app finds the active live chat and polls for new messages.
- **Twitch**: Enter a channel name (e.g. `twitch`) and click “Load Twitch chat”. Messages appear as they’re sent; no login needed to read.

### Moderator actions

If you're a **channel owner or moderator** on YouTube or Twitch and you log in with that account, you can moderate from the app:

- **YouTube**: Load your own (or a channel you moderate) live chat. Use the **⋮** button on a message for: **Delete message**, **Timeout 1/5/10 min**, **Ban user**.
- **Twitch**: Log in with Twitch, load a channel you moderate. Use the **⋮** button on a message for the same actions.

Moderation uses each platform's official APIs. Re-login if you previously authorized with fewer scopes.

## Tech

- **Next.js** (App Router), **TypeScript**, **Tailwind CSS**
- **YouTube**: OAuth 2.0 + YouTube Data API v3 `liveChat/messages` (polling)
- **Twitch**: Anonymous IRC connection via **tmi.js** on the server; client polls for messages

## TikTok & Instagram

TikTok and Instagram do not provide public APIs for third-party apps to read live chat. The app shows a short note explaining this; there are no plans to support them unless those APIs become available.
