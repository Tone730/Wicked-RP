# Video, clips & GIF presence — Discord maximum

Official Discord behavior: external https image URLs support GIF, animated
WebP, and AVIF in **both** the large and small asset slots. Portal-uploaded
assets are stills only (PNG/JPEG/WebP). Raw MP4/WebM/MOV cannot be presence
images.

Wicked RP flow (Enhance tab):
1. Large animated URL → Set Large. Small animated URL → Set Small.
   **Set Both** fills both moving slots at once.
2. Short clip / video / YouTube / Twitch link → **Add Watch Button**
   (pill button redirect; YouTube/Twitch can also be Streaming type).
3. Rotation playlist (one animated URL per line, off by default):
   sequential or shuffle, applied to large, small, or both slots.
4. Local clip → GIF converter (ffmpeg, 3–5s, square 512, 15fps), host the
   GIF https, paste the direct .gif URL.
5. Giphy/Tenor page links are rejected with guidance — paste the direct
   media file URL ending in .gif.

Pill buttons (max 2, Discord limit): custom label + any https redirect —
Join Server (discord.gg), Website, YouTube, Twitch, shop, clip. Large/small
image and details/state text can also carry click URLs.
