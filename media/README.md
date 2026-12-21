# Pause at 10 · 10 秒暂停挑战

**简体中文**

标题：暂停在 10.000 秒，你只差一帧吗？

文案：不拖动进度条，看到数字接近 10 秒时按暂停。9.967、10.000 和 10.033 在原片里是连续三帧。你第一次停在几秒？想加难度，去 Hugh Games 挑战不看表的 10 秒。

试玩：https://game.chcbz.net/zh/10-second-challenge/#pause

**English**

Title: Can you pause on 10.000 seconds?

Caption: No scrubbing. Pause the timer on your first try. If you got 9.967 or 10.033, you were one frame away in the original clip. Try again with the clock hidden at Hugh Games.

Play: https://game.chcbz.net/10-second-challenge/#pause

## Production

Hugh Games graphics, original timer animation and synthetic musical cues. Created with AI-assisted programming; no human footage, voice recordings or third-party music. This is a pause game, not a recording of a player's score. The downloaded file has sound. All instructions are visible on screen. Optional SRT files provide the prompts, not a transcript of spoken words. Short-video services may change the frame rate. Test the uploaded preview before posting, respect each site's link and content disclosure rules, and do not promise frame accuracy on a transcoded copy.

From the repository root, set PROJECT to a new external directory and PLAYWRIGHT_PATH to an installed Playwright module with Chromium. Use FFmpeg 7 with libx264, AAC and the alimiter filter, and DejaVu Sans, DejaVu Sans Mono and Noto Sans SC fonts.

1. Run `node media/render-pause.cjs` and review frames 0, 299, 300, 301 and 449 in both languages.
2. Run `node media/render-pause.cjs --render`. This writes videos, cover JPEGs and SRTs under PROJECT/out. No API calls, publishing, or deployment.
3. Check full decode and loudness with `ffmpeg -hide_banner -nostats -xerror -i INPUT.mp4 -af ebur128=peak=true:framelog=verbose -f null -`. Expect 450 frames, 1080×1920, 30 fps, 15 seconds, 48 kHz mono. Check the adjacent target frames visually.
4. Publish approved MP4s in public/pause/{en,zh}.mp4. Scale the corresponding covers to 540×960 for the web posters. The page references these files with preload=none; the build does not render video.
