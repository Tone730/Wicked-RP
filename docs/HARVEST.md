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
