# Music on profile — share YouTube music

**Honest Discord limit:** a profile/presence cannot embed or play audio
directly. Nobody can press play *inside* your profile card for YouTube.
The maximum Discord allows, and what Wicked RP now does:

1. **Listening presence** (type 2) with the song title, artist/channel,
   YouTube thumbnail as cover art, and a live progress timer
   (start/end timestamps) when you enter the song length.
2. **Two pill buttons** — `▶ Play on YouTube` and `🎵 YouTube Music`.
   One click opens the song playing. Playlist links get an
   `▶ Open Playlist` pill instead.
3. **Clickable title/state/image** linking to the video / YouTube Music.
4. **Copy Share Text** — paste a ready-made `🎵 Artist — Song ▶ link`
   post into any Discord channel.
5. **Now-playing share pills (opt-in, off by default):** with
   Now-Playing detection on, detected songs (Spotify/browser/YouTube)
   can carry `▶ Find on YouTube` + `🎵 YouTube Music` search pills so
   anyone viewing your profile can play what you're hearing.

## Use it
Enhance → More Tools → paste any YouTube / YouTube Music link
(watch, youtu.be, Shorts, live, playlist, `t=1m30s` timestamps) →
**Build**. Title, channel, and thumbnail auto-fill from YouTube's
keyless oEmbed; override title/artist or add the length in seconds for
the progress bar. Review, then **Apply**.

## Real in-Discord play (Spotify only)
Discord Settings → Connections → connect Spotify and enable
"Display Spotify as your status". That native integration is the only
presence with play controls inside Discord — it is an account feature,
not something Rich Presence apps can set.

## Per-app lists, paused, lyrics (v3.7)

Automations → Now-Playing: choose All apps / Only these apps (allow) /
All except these (block) and list app names (Spotify, Chrome, VLC…).
Paused presence and the synced lyrics line (LRCLIB, free, no key) are
opt-in toggles, off by default. Exact song position drives the Discord
progress timer.
