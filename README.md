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

### 2. Google Cloud (YouTube chat)

All of this happens in [Google Cloud Console](https://console.cloud.google.com/).

#### A. Create or select a project

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Use the project dropdown at the top. Either **New Project** (e.g. “Stream Chat”) or pick an existing project.

#### B. Enable YouTube Data API v3

1. Go to **APIs & Services** → **Library** (left sidebar).
2. Search for **YouTube Data API v3**.
3. Open it and click **Enable**.

#### C. Configure OAuth consent screen (required for OAuth)

1. Go to **APIs & Services** → **OAuth consent screen**.
2. Choose **External** (unless you use a Google Workspace org) → **Create**.
3. Fill **App information**:
   - **App name:** e.g. `Stream Chat`
   - **User support email:** your email
   - **Developer contact:** your email
4. Click **Save and Continue**.
5. **Scopes:** click **Add or Remove Scopes**, add only:
   - `https://www.googleapis.com/auth/youtube.readonly`
     Then **Save and Continue**.  
     This app requests only read-only scope so you can avoid Google’s sensitive-scope app verification. Viewing your own live chat works with this scope. Moderation (delete/ban/timeout) would require `youtube.force-ssl`, which is a sensitive scope and needs verification.
6. **Test users** (if app is in “Testing”): add your Google account so you can sign in. **Save and Continue**.
7. **Summary** → **Back to Dashboard**.

#### D. Create OAuth 2.0 credentials

1. Go to **APIs & Services** → **Credentials**.
2. **Create Credentials** → **OAuth client ID**.
3. **Application type:** **Web application**.
4. **Name:** e.g. `Stream Chat web`.
5. **Authorized redirect URIs** → **Add URI** for each environment you use:
   - Local: `http://localhost:3000/api/auth/youtube/callback`
   - Production (e.g. Render): `https://YOUR-APP-NAME.onrender.com/api/auth/youtube/callback`
6. Click **Create**.
7. Copy the **Client ID** and **Client secret** (you can download the JSON). Put them in `.env`:
   - `YOUTUBE_CLIENT_ID` = Client ID
   - `YOUTUBE_CLIENT_SECRET` = Client secret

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

### Deploy on Render

1. **Push your repo** to GitHub (or GitLab) and connect it to [Render](https://render.com).

2. **Create a Web Service** (not Static Site), connect the repo. Render usually auto-detects Next.js. If not, set:

   - **Build command:** `npm install && npm run build`
   - **Start command:** `npm start`
   - **Node version:** 20 (or set in **Environment** → `NODE_VERSION` = `20`)

3. **Environment variables** (Render dashboard → your service → **Environment**):

   - `NEXT_PUBLIC_APP_URL` = `https://<your-service-name>.onrender.com` (your actual Render URL)
   - `YOUTUBE_CLIENT_ID` = (from Google Cloud)
   - `YOUTUBE_CLIENT_SECRET` = (from Google Cloud)
   - `TWITCH_CLIENT_ID` = (from Twitch Developer Console)
   - `TWITCH_CLIENT_SECRET` = (from Twitch Developer Console)

4. **OAuth redirect URIs** – use your Render URL:

   - **Google Cloud** (YouTube): add `https://<your-service-name>.onrender.com/api/auth/youtube/callback` to Authorized redirect URIs.
   - **Twitch**: add `https://<your-service-name>.onrender.com/api/auth/twitch/callback` to OAuth Redirect URLs.

5. Deploy. On the free plan the service may spin down after ~15 min idle; the first request after that will be slow (cold start).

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
