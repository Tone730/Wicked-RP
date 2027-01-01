# Harvested ideas (reimplemented, attribution)

Ideas only — no code copied from any of these projects.

- **CustomRP** (maximmax42/Discord-CustomRP, MIT): `.crp` preset
  import/export (JSON + INI), strict presence validation with readable
  errors (byte limits, 1-char fields, button/URL rules), timestamp modes,
  setup manual/FAQ, corrupted-settings recovery.
- **PreMiD** (premid.app): browser-media presences per site with privacy /
  incognito toggle — incognito means no presence at all.
- **Solari RPC** (solarirpc.com): process auto-detection with Eco Mode
  polling (3s while changing → 10s when stable), in-RPC hardware monitor
  (CPU / GPU temp via nvidia-smi / RAM / battery, `{gpu}` template var),
  browser media for YouTube, YouTube Music, Twitch, Netflix, Prime Video
  (+ Spotify/SoundCloud), theme presets, source-priority order
  (game > media > browser > schedule > idle > rotation > ambient > manual).
- **EasyRP** (Pizzabelly/EasyRP): config-file presets (INI/JSON) with your
  own Developer Portal Application ID and art assets.

Already in Wicked RP before this round: game/process detection, active-app
(PreMiD-lite), CPU/RAM/battery stats, 12 themes + custom CSS, time-of-day
schedules, profile scheduler/rotation, CustomRP config import, presence
score/lint. This round adds the gaps: GPU temp, eco polling, browser-media
builder, .crp round-trip, strict validator, widgets (progress bar/clock),
theme preset CSS vars, schedule priority + source priority helpers.
- **Music Presence** (ungive/discord-music-presence): per-player
  allow/block lists, paused-media display, exact playback position —
  now in Now-Playing settings (allow/block, ⏸ Paused opt-in, progress timer).
- **discord-nowcast**: synced lyrics line on the profile — opt-in via
  LRCLIB (free, no key), follows SMTC position.
- **Android CustomRPC**: asset browser via Discord's public endpoint +
  App ID checker — Enhance → Asset Manager. Its user-token gateway route
  is NOT used (against Discord ToS, per its own README).
- **Music Presence (round 2)**: animated album artwork opt-in (your GIF/WebP
  cover per song — Apple Music/TIDAL animated covers sit behind their own
  APIs), keyless static cover lookup (iTunes → Deezer, opt-in), per-player
  setting overrides (`Spotify: paused=off; lyrics=off`), exclude-songs list
  with wildcards, sticky paused pin (minutes or until something else plays,
  "⏸ Paused 5m" label), podcast show/hide/only with 🎙️ label.
- **Solari RPC (round 2, safe versions)**: factory Client IDs = built-in
  Wicked RP app + your own saved Developer Portal app IDs (third-party
  game/service IDs are NOT bundled — that impersonates those apps);
  8 theme CSS presets + copy/clear (sanitized, no @import/url());
  soundboard = local-only file player (no mic injection, no local server
  port; route your own audio device for voice chat).

- **Better Rich Presence / vscord** (MIT): editor + programming-language
  presence from the window title — coding builder with hide-file/workspace.
- **Discrakt / Perplex** (MIT): Trakt/Plex/Jellyfin movie/TV watching
  presence, artwork, progress, minimal mode — watch builder (manual entry;
  live server polling needs the user's own Trakt/Plex credentials).
- **Last.fm integrators**: scrobble listening card — builder + profile pill
  (live polling needs a Last.fm API key, not bundled).
- **geetRPCS**: private-browsing title masking, witty narrative lines,
  mouse-energy level, statistics CSV/JSON export.
- **Solari soundboard (safe version)**: virtual-cable output routing +
  Voicemeeter mic passthrough guide. Mic injection / local server NOT used.
- **Discord Profile Studio**: whole-profile customization + live preview —
  gradient/accent/frame/name-style/bio studio + VFX modes on the 3D card.

- **Harvest round 4 (v3.10.0)**: LIVE stream presence (Twitch/YouTube
  streaming type; Kick = LIVE card + Watch pill, Discord rejects other
  streaming URLs) + go-live checklist, focus/Pomodoro + break presence,
  calendar/event countdown presence, game-session card (mode/map/rank/
  party/Join pill), weather widget presence, profile-pack export/import
  JSON (share a whole setup; junk packs rejected plainly), PreMiD-style
  browser-media payload import by pasting JSON (incognito/private = no
  presence; no extension, no local server, no user tokens).

- **Harvest round 5 (v3.11.0)**: life-card builders seen across presence /
  profile tools, reimplemented — reading progress, workout/streak, LFG
  squad spots, commissions open/closed, tournament competing, mood scale,
  travel countdown + world-clock availability (manual entry, no tracking),
  creative/design presence, link-in-bio pill card.

- CustomRP re-check (2027-01-01): check-for-updates, start minimised, status display type were the relevant missing pieces — added in v3.12.0. Already present: startup, tray, F1 manual, presets/.crp, details/state/image URLs, name field, custom timestamps, languages (4 vs their dozens — roadmap), winget/portable (release packaging, roadmap).

- **Gaps round (v3.13.0)**: Last.fm live recent-tracks, Trakt/Plex/
  Jellyfin now-watching, OBS/Twitch live detection, .ics calendar
  import, PreMiD-style browser-media sync via a local userscript
  snippet (loopback only), profile-pack file import/export, 15
  languages, portable build + winget manifest template. Live polling
  uses the user's own keys/tokens; code signing still needs a paid
  certificate (not code), PR CI/release workflow still needs John's
  one paste, live Windows proof still needs John's install test.
