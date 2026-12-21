# Five-second picture challenge · 五秒记位置

Show **one** card for five seconds. Click it or scan to answer without seeing the pictures again. On a single phone, open [Hugh Games](https://game.chcbz.net/) and enter the card number including **#** in game search. Three rounds, nine points. The first round comes from the card; the next two have their own five-second timers.

任选一张图，看 5 秒后点图或扫码答题。只有一部手机时，在 [Hugh Games 首页](https://game.chcbz.net/zh/)搜索井号加编号（如 **#513**）。第一轮直接答题，后两轮自动计时看新图，三轮共 9 分。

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
