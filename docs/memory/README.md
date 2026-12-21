# Five-second picture challenge · 五秒记位置

Show **one** card for five seconds. Click it or scan to answer without seeing the pictures again. On a single phone, open [Hugh Games](https://game.chcbz.net/) and enter the card number including **#** in game search. Three rounds, nine points. The first round comes from the card; the next two have their own five-second timers.

任选一张图，看 5 秒后点图或扫码答题。只有一部手机时，在 [Hugh Games 首页](https://game.chcbz.net/zh/)搜索井号加编号（如 **#513**）。第一轮直接答题，后两轮自动计时看新图，三轮共 9 分。

## 13-second memory video · 竖屏记忆挑战

[Try the video](https://game.chcbz.net/visual-memory-test/#video) · [中文试玩](https://game.chcbz.net/zh/visual-memory-test/#video) · [English MP4](https://game.chcbz.net/memory/en.mp4) · [中文 MP4](https://game.chcbz.net/memory/zh.mp4)

Watch for five seconds, then pick a square in three seconds. After the reveal, scan or search #914 on Hugh Games to locate two other objects. The bonus question is not part of the nine-point score. To make a new clip, select New puzzle in solo mode, then Make 13s video. Keep the tab visible. Save the MP4 or WebM when ready. The browser records only a generated canvas, never the screen, camera or microphone. No automatic publishing.

先看五秒，三秒内猜一格。揭晓后扫码或在 Hugh Games 搜 #914，继续找另外两个图案。视频题不计入网页的九分。单人模式点「换一组」，在支持录制的浏览器中点「生成 13 秒竖屏视频」，保持页面在前台，完成后保存。仅在允许分享二维码和链接的平台使用，发布前请检查平台转码后的二维码。

Production: serve the build on 127.0.0.1:18817, set CLIP_DIR to a writable external directory, and provide Playwright Chromium via PLAYWRIGHT_PATH and FFmpeg via FFMPEG. Run `node media/memory-clip.cjs` to preview, then append `--render`. Use frames -1 as 540×960 JPEG posters, and copy the MP4s to public/memory/{en,zh}.mp4. Rebuild and run `VERIFY_QR=1 node check-memory-clip.cjs` with pngjs and jsqr available. These are silent original animations; no player footage or published scores.

## Printable classroom game · 课堂打印版

[Free A4 worksheet](https://game.chcbz.net/print/memory-en.pdf) · [中文 A4 打印包](https://game.chcbz.net/print/memory-zh.pdf) · [Make a new set](https://game.chcbz.net/visual-memory-test/#worksheet) · [生成新题](https://game.chcbz.net/zh/visual-memory-test/#worksheet)

Print single-sided. Show boards 1–3 for five seconds each, hand out page 4 and keep page 5 for checking. Cover each board before revealing the matching question row. A correct position is worth one point. Both QR codes open the full timed set after play, unlike the single-picture cards below.

请单面打印。第 1–3 页每张看 5 秒，收起图板后再看对应问题。第 4 页答题纸每人一份，第 5 页供主持人核对，每答对一个位置得 1 分。题包二维码从第一轮计时看图开始，不同于下方跳过第一张图的单卡。

To rebuild set #513, run `node memory-sheet.mjs` with Playwright Chromium available, then `npm run build`. Serve the output on port 18817 and run `node check-memory-sheet.cjs` for the online download and offline custom print checks.

## Single cards · 单张挑战卡

| English | 中文 |
|---|---|
| [![Answer card 513](../../public/rounds/en-memory.png)](https://game.chcbz.net/visual-memory-test/#card/513) | [![挑战卡 513](../../public/rounds/zh-memory.png)](https://game.chcbz.net/zh/visual-memory-test/#card/513) |
| [![Answer card 914](en-914.png)](https://game.chcbz.net/visual-memory-test/#card/914) | [![挑战卡 914](zh-914.png)](https://game.chcbz.net/zh/visual-memory-test/#card/914) |
| [![Answer card 628](en-628.png)](https://game.chcbz.net/visual-memory-test/#card/628) | [![挑战卡 628](zh-628.png)](https://game.chcbz.net/zh/visual-memory-test/#card/628) |

[Play today’s puzzle and make a card](https://game.chcbz.net/visual-memory-test/) · [玩每日题并制作新卡](https://game.chcbz.net/zh/visual-memory-test/)

The card number selects the same three boards and questions in either language. Printed cards do not include a player’s results. Senders can share their final score separately via the game’s share button.

同一个编号的中英文版题目与顺序一致。卡片不含个人得分，想比成绩可以在第三轮结束后另发题目链接。

[Caption ideas · 配文](posts.md)

To regenerate the six 1080×1350 PNGs, serve a built site at http://127.0.0.1:18817/ and run `node media/picture-pack.cjs` with Playwright Chromium, pngjs, jpeg-js and jsQR available. The script verifies each code on the original image and a half-size JPEG before writing. Rebuild the site afterwards.
