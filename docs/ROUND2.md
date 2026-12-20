# Wicked RP Round 2

By John / Wicked Development.

## Variables & macros
Presence text supports `{time} {date} {elapsed} {countdown} {app} {window}
{cpu} {ram} {battery} {weather} {title} {artist} {game} {scene} {file}
{branch}` with live preview and unknown-variable warnings. No shell execution.

## Automation rules
Triggers: app/process, time/day, idle/AFK, battery, network, media, OBS,
schedule, game. Priority, cooldowns, temporary overrides, rotation playlists,
return-to-previous. Discord Stable/PTB/Canary awareness (local process
detection only — no tokens, no client modification).

## Integrations (read-only, opt-in)
Spotify/media session, YouTube, Twitch, OBS, VS Code, games, anime,
weather (Open-Meteo), news, sports, stocks, crypto. Official/public APIs
only, privacy label per integration, caching + stale indicators.
Presence-card export (SVG/HTML) and OBS browser-source overlay included.
RPC field validation warns before Discord truncates/rejects.

## Packs, analytics, accessibility, performance
Template/asset packs with manifests + SHA-256 checksums (no executable code
in packs), gallery/share codes, local-only analytics, keyboard navigation,
reduced motion, high contrast/colorblind-safe themes, larger text,
screen-reader labels, low-power mode (slower polling, change-only updates).
