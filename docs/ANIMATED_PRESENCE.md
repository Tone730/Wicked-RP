# Animated presence (GIFs, clips, video) — what Discord actually allows

Researched against Discord developer docs (Dec 2026):

- **Uploaded Developer Portal art assets: PNG/JPEG/WebP only. Animated images are NOT supported there.** Up to 300 assets per app, recommended 1024×1024, keys are lowercased.
- **External image URLs DO support GIF, animated WebP, and AVIF.** Put the full `https://…/animation.gif` URL in Wicked RP's Large/Small Image field — that's the animated-presence route.
- **Local files cannot animate on Discord by themselves.** Discord's servers fetch the image; a file only on your PC has no public URL. Convert/optimize locally in Wicked RP, host the GIF somewhere public (your site/CDN/image host), paste the https URL.
- **Video (MP4/WebM) cannot be a rich-presence image.** Convert a short clip to GIF (Enhance → Clip → GIF, uses ffmpeg if installed), host it, use the GIF URL. Or link the video with a presence **button** ("▶ Watch Clip").
- **Buttons** (max 2) can link anywhere https — clips, streams, servers.
- **Avatar decorations / profile effects / animated avatar & banner** are account/Nitro profile features. Rich Presence RPC cannot set them.
- **Activities / embedded apps** are separate Discord apps with their own review/SDK; RPC presence cannot embed a playable video/app in the profile card.
- Keep GIFs square (1024×1024 ideal, 512×512 practical), short loops, modest fps (10–15), and under ~10 MB. Wicked RP's GIF inspector warns on size/shape/frames.

Sources: Discord developer docs — Setting Rich Presence; Setting a User's Rich Presence (external URLs support GIF/animated WebP/AVIF; uploaded assets PNG/JPEG/WebP only).
