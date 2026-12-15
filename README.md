# Power Hour

A power hour app that uses AI to generate a themed playlist of 60 songs, then plays each song's most iconic section for 60 seconds using Spotify. Features smooth fade-out transitions and a drink buzzer between songs.

## How It Works

1. **Connect Spotify** — Log in with your Spotify Premium account
2. **Describe your vibe** — Enter a natural language prompt like "90s rock bangers", "summer pool party hits", or "throwback hip hop from the 2000s"
3. **AI generates your playlist** — GPT-4o (or Claude) creates 75 song suggestions with the timestamp of each song's most recognizable moment (chorus, hook, drop)
4. **Spotify matching** — The app searches Spotify for each song and keeps the first 60 matches, using exact Spotify track names and artwork
5. **Pick your device** — Choose which Spotify device to play on (your Mac, phone, speaker, etc.)
6. **Play** — Each song plays for 60 seconds starting at its iconic section. In the last 3 seconds, the volume fades out, a buzzer sounds, and the next song starts automatically

## Requirements

- **Spotify Premium** — Required for playback control via the Spotify API
- **OpenAI API key** or **Anthropic API key** — For AI playlist generation
- **Node.js 18+**
- **A browser** — Safari, Chrome, Firefox all work. Audio plays through your Spotify app, not the browser
- **Spotify app open** — The app controls your Spotify desktop/mobile app via Spotify Connect (not in-browser playback)

## Setup

### 1. Spotify Developer App

1. Go to [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard)
2. Click **Create App**
3. Set the **Redirect URI** to `http://127.0.0.1:3000/api/spotify/callback`
4. Check **Web API** under "Which API/SDKs are you planning to use?"
5. Save and copy your **Client ID** and **Client Secret**

### 2. Environment Variables

Copy the example file and fill in your keys:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```
OPENAI_API_KEY=sk-proj-...        # GPT-4o for playlist generation
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
```

If you prefer Claude over GPT, set `ANTHROPIC_API_KEY` instead of `OPENAI_API_KEY`. The app checks for OpenAI first.

### 3. Install and Run

```bash
npm install
npm run dev -- --hostname 127.0.0.1
```

Open **http://127.0.0.1:3000** in your browser.

**Important:** Use `127.0.0.1`, not `localhost`. Spotify requires the exact redirect URI to match, and `localhost` is not allowed by Spotify's security policy.

## Architecture

```
app/
├── page.tsx                        # Main page — state machine (disconnected → connected → generating → ready → playing)
├── components/
│   ├── SpotifyLogin.tsx            # "Connect Spotify" button
│   ├── PromptInput.tsx             # Natural language textarea
│   ├── Playlist.tsx                # 60-song list with album art
│   └── Player.tsx                  # Playback controls, timer, fade, drink buzzer
├── api/
│   ├── generate/route.ts           # AI song generation (OpenAI or Anthropic)
│   └── spotify/
│       ├── login/route.ts          # OAuth redirect to Spotify
│       ├── callback/route.ts       # OAuth callback, stores tokens
│       ├── token/route.ts          # Returns access token (auto-refreshes)
│       ├── refresh/route.ts        # Manual token refresh
│       └── search/route.ts         # Batch search songs on Spotify
├── callback/
│   └── page.tsx                    # Intermediate page for OAuth token handoff
lib/
├── types.ts                        # Shared TypeScript types
├── spotify.ts                      # Spotify API helpers (search, play, volume)
└── spotify-sdk.d.ts                # Spotify Web Playback SDK type declarations
```

### Playback Flow

The app does **not** play audio in the browser. Instead, it uses the Spotify Web API to control whichever Spotify app you have open:

1. `GET /v1/me/player/devices` — Lists your active Spotify devices
2. `PUT /v1/me/player/play` — Plays a track at a specific position on a specific device
3. `PUT /v1/me/player/volume` — Controls volume for fade-out transitions
4. `PUT /v1/me/player/pause` — Pauses playback

### Song Generation

The AI is prompted to return 75 songs (buffer for Spotify search misses) as JSON:

```json
[
  { "title": "Bohemian Rhapsody", "artist": "Queen", "startTimestamp": 55 },
  ...
]
```

`startTimestamp` is the number of seconds into the song where the most iconic part begins. The app seeks to that position when playing.

### Token Management

Spotify tokens are stored in HTTP-only cookies via `NextResponse.cookies.set()`. The `/api/spotify/token` endpoint auto-refreshes expired tokens using the stored refresh token. The access token is passed to client-side code for Spotify API calls.

## Troubleshooting

| Problem | Solution |
|---|---|
| "SPOTIFY_CLIENT_ID not configured" | Make sure `.env.local` exists (not just `.env.local.example`) |
| Redirect URI error on Spotify auth | Must be exactly `http://127.0.0.1:3000/api/spotify/callback` in your Spotify app settings |
| Still on "Connect Spotify" after auth | Make sure you're accessing the app at `http://127.0.0.1:3000`, not `localhost:3000` |
| No devices found | Open the Spotify app on your computer or phone, play any song briefly to wake it up, then refresh devices |
| No sound | Make sure Spotify is open and not muted. The app controls your Spotify app, not the browser |
| "Failed to play" error | Requires Spotify Premium. Free accounts can't be controlled via the API |
| Song names don't match | The app now shows the actual Spotify track name, not the AI suggestion. If a wrong track plays, the AI's search query matched a different song |

## Tech Stack

- **Next.js 16** (App Router, Turbopack)
- **Tailwind CSS** (styling)
- **OpenAI API / Anthropic API** (playlist generation)
- **Spotify Web API** (search, playback control, OAuth)
- **Web Audio API** (drink buzzer sound)
