# Changelog
## 3.13.0
- Gaps round — everything code-possible from the gap menu: 🎧 Last.fm live scrobbles (your own free API key), 🎬 Plex/Jellyfin/Trakt now-watching live (your server/token), 🎬 OBS live card (running/scene/stream-active), 📅 calendar .ics import (current/next event), 🌐 browser-media sync snippet (userscript/bookmarklet posts title/artist/url to Wicked RP on 127.0.0.1 only — no extension store, no user tokens, incognito never read), 📦 profile-pack file download/import, 11 more interface languages (15 total, core labels; missing strings fall back to English), portable Windows build target alongside the NSIS installer, winget manifest template + in-app copy. Live buttons fetch once on click and load the form — review, then Apply; keys/tokens are never bundled or saved to the repo.
## 3.12.0
- ⬆️ Auto-update button (Klipz-style): checks GitHub Releases when Wicked RP opens (on by default, Settings → Updates toggle) and every 6 hours, banner + Settings **Check now / Update now / Restart & install**, Later silences that version, download/install click-only, always jumps straight to the latest release, honest states (no release yet / offline / dev build). Feed needs the release workflow + first published release — see docs/RELEASING.md; this version itself installs manually once.
- CustomRP gaps closed: start minimised to tray toggle (off by default), member-list status display type picker (name/details/state).
## 3.11.0
- Harvest round 5 life cards (ideas only, attribution in docs/HARVEST.md): 📖 reading presence with chapter/page progress bar, 🏋️ workout card (sets×reps, streak, session timer), 🔎 LFG squad card (need-X-more + party spots + Join pill), ✅ commissions open/closed card (slots + from-price + Order pill), 🏆 tournament competing card (round/vs/score/bracket pill), 🔥 mood card (1–5 scale), 🧳 travel countdown + 🕐 world-clock availability (manual entry — no live tracking, no location leak), 🎨 creative/design presence, 🔗 link-in-bio card (headline + pill redirects). All in Enhance → More Tools, click-to-load, review then Apply; nothing auto-applies.
## 3.10.0
- Harvest round 4 (ideas only, attribution in docs/HARVEST.md): 🔴 LIVE stream presence (Twitch/YouTube streaming type + Watch Live pill + go-live checklist; Kick correctly builds as a LIVE card with a pill because Discord streaming only accepts Twitch/YouTube URLs), 🎯 focus/Pomodoro + ☕ break presence, 📅 calendar/event countdown, 🎮 game-session card (mode/map/rank/party/Join pill), 🌡️ weather widget, 📦 profile-pack export/import JSON (share a whole setup; junk packs rejected plainly), 🌐 PreMiD-style browser-media import by pasting JSON (incognito/private = no presence; no extension, no local server, no user tokens). All in Enhance → More Tools, click-to-load, review then Apply; nothing auto-applies.
## 3.9.0
- Harvest round 3 (ideas only, attribution in docs/HARVEST.md): coding presence from editor window title (VS Code/Cursor/JetBrains… file + language + workspace, hide-filename/workspace privacy), movie/TV watching presence (season/episode, % watched, poster, minimal mode — Discrakt/Perplex style), Last.fm listening card (profile + find-song pills, no API key), app-activity presence with private/incognito windows auto-masked, witty narrative lines, energy level (sleeping→rush from idle time), presence stats export copy as CSV/JSON.
- Soundboard usable in Discord the safe way: output-device picker routes sounds to a virtual cable (VB-Cable/Voicemeeter auto-detected, choice saved), route status in plain English, Discord setup guide + Voicemeeter mic-passthrough guide (talk + sounds together). No mic injection, no local server — OS audio routing only.
- Profile Customization Studio: 8 banner gradients, accent color, avatar frames, unicode name styles (bold/mono/script/small-caps/spaced/boxed), bio templates, status packs, copyable profile pack/bio/styled name — applied live to the 3D preview (RPC can't change your real Discord banner/bio, copy-paste text provided).
- VFX everywhere on the preview card: animated gradient, glow pulse, shine sweep, floating orbs, falling-code banner, avatar ring glow, display-name glow, button shimmer — mode picker (off/glow/shine/particles/matrix/party) + intensity slider, respects reduced-motion.
## 3.8.0
- Harvest round 2 (Music Presence + Solari ideas, reimplemented, attribution in docs/HARVEST.md): animated album artwork opt-in (your GIF/WebP cover per song, wins over static cover), keyless album cover lookup opt-in (iTunes → Deezer, live-verified), per-player overrides (`Spotify: paused=off; lyrics=off; template=...`), exclude-songs list with `*` wildcards (never show these), sticky paused pin (off by default; minutes or until something else plays, survives the player closing, "⏸ Paused 5m"), podcasts show/hide/only with 🎙️ label + SMTC genre/playback-type detection.
- Factory Client IDs (safe): built-in Wicked RP app zero-setup + named IDs of your own Developer Portal apps — third-party game/service IDs deliberately NOT bundled (impersonation). 8 theme CSS presets (Wicked Glass, Neon Nights, Retro Terminal, Falling Code…) + copy/clear CSS, sanitized. Local-only soundboard: pick MP3/WAV/OGG/M4A/FLAC/WebM files, click to play on this PC, volume + stop-all — no mic injection, no local server; route your own audio device for voice chat.

## 3.7.0
- Live 3D profile preview: card tilts with your mouse (layered depth — banner/avatar/activity/buttons float at different depths, glare + moving shadow), drag to spin further, auto-rotate toggle (off by default), ⛶ Full view stage (Esc exits), Profile/Member-list/DM-header view switcher, live song/timer progress bar, changed text flashes so edits are obvious. Respects reduced-motion.
- Per-app now-playing privacy: allow list (only listed apps show, e.g. Spotify only) or block list (all except listed, e.g. block Chrome), friendly app names from Windows SMTC, empty allow list shows nothing. Paused presence opt-in (⏸ Paused, off by default), exact playback position → Discord progress timer. Synced lyrics line opt-in via LRCLIB (free, no key; only title/artist sent), follows song position, replaces artist line. Asset browser + App ID checker: lists your app's art assets from Discord's public endpoint (no token), click = large image, Shift-click = small; bad App ID gets a plain-English verdict. Harvested ideas (reimplemented, attribution in docs/HARVEST.md): Music Presence per-player lists/paused/position, discord-nowcast lyrics, Android CustomRPC asset browser (its user-token route NOT used — ToS).

## 3.6.0
- Share YouTube music on your profile (Discord maximum): paste any YouTube/YouTube Music link (watch/youtu.be/Shorts/live/playlist/timestamps) in Enhance → More Tools → Listening presence with auto title/channel/thumbnail from keyless oEmbed, cover art, progress timer, ▶ Play on YouTube + 🎵 YouTube Music pill buttons, clickable title/image, Copy Share Text for posting in channels. Now-Playing detection gains an opt-in (off by default) YouTube share-pills toggle. Honest limit in UI + docs/MUSIC.md: profiles cannot play audio directly; pills open the song playing, native in-Discord play is Spotify-connection only. Harvest round (ideas only, attribution in docs/HARVEST.md — CustomRP/PreMiD/Solari/EasyRP): GPU temp in hardware stats ({gpu}), Eco Mode polling 3s→10s when stable, browser-media presence builder (YouTube/YT Music/Twitch/Netflix/Prime/Spotify/SoundCloud, incognito = no presence), .crp preset import/export (JSON+INI), strict presence validator, progress/clock widgets, theme presets, schedule + source priority.

## 3.5.0
- More Tools: presence score/lint with fix list, 12 quick statuses (AFK/BRB/DND/LFG/shop/sleeping…), seasonal preset, countdown + goal presence, server promo kit, shop drop, stream kit + checklist, music-link builder (Spotify/SoundCloud/YouTube), UTM link tagging, asset-key slug helper, unicode text styles, duplicate-profile finder, profile merge with rename, per-account assignment planner with duplicate-account warnings, break reminders, snapshot diff, shuffle bag. Wired into Enhance → More Tools; automation stays click-only.

## 3.4.0
- Multi-account max: Discord/PTB/Canary/Development cards with avatar + real display name/@username from READY, multi-select checkboxes (presence to several accounts at once), primary account, Only this, Select all connected, per-account Apply/Clear/profile, duplicate-account warning, Resync account names (fresh READY read after switching accounts inside a client), sync summary. Deselecting clears presence there; presence never lands on unselected accounts.
- GIF/clip/video max: animated external GIF/WebP/AVIF in BOTH large + small slots, Set Large/Small/Both, clip/video/YouTube/Twitch link as Watch Clip pill button (Streaming type for Twitch/YouTube), rotation playlist with shuffle + slot choice (off by default).
- Pill buttons: customizable label+redirect presets (Join Server/Website/YouTube/Twitch/Shop/DM), plus clickable large/small image and details/state text URLs.
- Fix: connected-user label shows the primary selected account, not whichever client connected last.

## 3.3.0
- Core fix: presence never falls back to a different account when the selected client is disconnected.
- IPC: pending presence calls reject immediately on close/error instead of hanging; write errors surfaced.
- Apply-to-all-accounts toggle (OFF by default), per-account profile assignment applied on switch, plain-English presence health check.
- Tests: health + wrong-account regression.

## 3.0.0
- Bug audit: view switching, media upload, tray connect, profile delete, settings/import hardening, path traversal + API/dashboard XSS fixes, single-instance, battery ambient, game switching, friendly app names.
- Enhance: templates (coding/anime/OBS/creative/clock/weather), animated GIF/WebP presence via external URL, GIF inspector, clip→GIF converter (ffmpeg), rotating animated presence, buttons builder, coding presence, hotkeys, API token + CLI + webhook, themes gallery + custom CSS, declarative plugins, asset guidance.
- Icons (ICO/PNG/tray), NSIS fixes, Actions workflow template, release docs.

## 3.1.0
- Multi-account targeted IPC switching (Discord/PTB/Canary/Development) with account labels
- Full profile + presence card preview
- CustomRP harvest: timestamp modes, config import, manual/FAQ, settings recovery
- Video/clip/GIF presence flow
- Playlists, per-account schedules, streamer mode, QR share, marketplace, history
- Game library, calendar focus, stats, pack install, live templates, onboarding
- Tests 47/47

## 3.2.0
- Visual overhaul: gradients, glass, glow, pulse, toasts
- Suggestions, conflicts, versions, themes, i18n, health
- Tests 52/52
