# Changelog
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
