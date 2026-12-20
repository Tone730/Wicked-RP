# Video, clips & GIF presence

Discord presence images animate with external https GIF / animated WebP / AVIF URLs (this is how other people do it; CustomRP did not guide it). Raw MP4/WebM/MOV cannot be presence images.

Wicked RP flow:
1. Paste a direct .gif URL → animated large/small image.
2. Giphy/Tenor page link → app tells you to copy the direct .gif media URL.
3. Video clip → convert to GIF (ffmpeg, 3–5s, square 512, 15fps) then host https and paste, or add as Watch Clip button.
4. Preview shows the animation exactly as Discord renders it.
