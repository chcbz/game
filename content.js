// A collection is a playable preset. Keep its ID and game order stable for shared links.
export const collections = [
  {
    slug: "daily-challenge",
    ids: "flash tug stop bank beat echo odd reverse match clock dash guard",
    modes: ["daily"],
    name: ["Daily challenge / Solo vs CPU", "每日挑战 / 人机对战"],
    title: ["Daily Mini Games", "每日挑战小游戏"],
    intro: [
      "Play free daily mini games against the CPU. Win two rounds, send a score challenge to a friend on another phone or replay the last six days.",
      "每天一组免费小游戏，和电脑比拼，先赢两局获胜。把比分发给好友，用不同手机挑战同一组游戏，还能重玩前六天的挑战。",
    ],
    how: [
      "Tap the orange side or press its key (A by default). The CPU plays purple. The first three games above are the opening order, not a checklist: a 2–0 win ends the match early, and ties can take you beyond three rounds.",
      "点击橙色区域或按对应键（默认 A），电脑负责紫色。上方预告显示前三局顺序，并非都要玩完：2 比 0 就能结束，遇到平局也可能超过三局。",
    ],
    tip: [
      "A new challenge starts at midnight UTC. Finish today’s match before the reset with at least one valid input to keep your streak, even if you lose. A win counts once per day. Replays are for practice and cannot fill missed days. Records stay in this browser.",
      "每天 UTC 零点（北京时间早上 8 点）更新。更新前完成当天比赛且有有效操作，输赢都算连续挑战；每日获胜天数最多加一。历史回放只供练习，不能补签。记录只保存在当前浏览器。",
    ],
    challenge: [
      "Want to play daily games with friends on different phones? Finish a match and check “Include my score” before sharing the link or QR code. Your friend plays the same games against the same CPU, not live against you. Compare player vs CPU scores: 2:0 beats 2:1, then 1:2, then 0:2. Ties stay tied. Scores in links are editable, not verified.",
      "两个人用不同手机，怎么玩同一场每日挑战？完赛后勾选「链接和二维码带上我的比分」，再发给好友。双方分别挑战相同的电脑对手，不用同时在线。按玩家对电脑的净胜局比较，2:0 优于 2:1，其次是 1:2、0:2，同分算平手。链接中的比分可修改，不是认证战绩。",
    ],
  },
  {
    slug: "10-second-challenge",
    ids: "clock beat",
    modes: ["duel"],
    name: ["Three timer modes", "三种计时模式"],
    title: ["10 Second Stopwatch Challenge", "10 秒挑战 · 停表游戏"],
    intro: [
      "Can you stop the timer at exactly 10 seconds? Keep it visible, hide it after 5 seconds or count blind. Compare your error in milliseconds with a friend.",
      "能把秒表停在 10.000 秒吗？全程看表、5 秒后隐藏或全程盲计时。每局都能看到提前或晚了多少毫秒。",
    ],
    how: [
      "Choose Visible, Hide at 5s or Blind, then open the stopwatch. Tap Start and tap the same pad again to stop, or press and release Space twice. The clock starts from your first press, not when the page loads. Switching tabs interrupts the attempt.",
      "选择看表、5 秒后隐藏或盲计时，打开秒表。点一次开始，再点同一区域停表；也可以按两次空格键，每次按完松开。从第一次按下开始计时，切换标签页会中断本局。",
    ],
    tip: [
      "Try three visible runs before hiding the digits. If you keep stopping at 10.140, try pressing when the screen shows 9.860. In blind mode, count ten even beats instead. Display refresh and input delays vary, so compare attempts on the same device.",
      "先看表试三局。如果每次都停在 10.140 秒左右，下一次可以在显示 9.860 秒时就按下。盲计时则试着默数十个等长的拍子。屏幕刷新与输入都有延迟，用同一设备对比更有参考价值。",
    ],
    challenge: [
      "9.970 and 10.030 both miss by 30 ms. Share a link or score card to challenge a friend in the same mode. The smaller absolute error wins. Targets are editable, not verified records. For a shared screen, try Blind Timer and Beat Drop below.",
      "9.970 秒和 10.030 秒都差 30 毫秒，算平局。发送挑战链接或成绩卡，好友用相同模式比拼，绝对误差小的赢。目标可以编辑，不是认证纪录。想同屏比试？下方还有盲计时和节奏对决。",
    ],
  },
  {
    slug: "cps-test",
    ids: "tug dash",
    modes: ["duel"],
    name: ["Mouse / touch / space bar", "鼠标 / 触屏 / 空格键"],
    title: ["Click Speed Test (CPS)", "CPS 手速测试"],
    intro: [
      "Test clicks, taps or spacebar speed in 1–60 seconds. Race to 100 clicks solo or compare CPS in a two-player tapping game on one phone or keyboard.",
      "测鼠标左右键、手机点按或空格键手速。单人挑战 100 次点击，也可两人共用手机或键盘对战，比较双方 CPS 和分段次数。",
    ],
    how: [
      "Choose a duration and start the test. The first press on the pad counts and starts the clock. Stick to one input: a left click, a right click, a single touch, a pen tip or a space bar press. Lift between presses. Holding Space does not repeat.",
      "选好时长并打开测试区。第一次按下就开始计时，也计入成绩。每局只接受第一种输入方式：鼠标左键、右键、单指触屏、触控笔或空格键。每次按完都要松开，长按空格不会连发。",
    ],
    tip: [
      "Divide the number of presses by the full test duration. For example, 37 clicks in 5 seconds is 7.4 CPS. One second measures a burst. Longer tests include every second, even when you pause. Compare runs on the same device, not with a supposed world ranking.",
      "点击总数除以完整测试秒数就是 CPS。例如 5 秒内点了 37 次，平均就是 7.4 CPS。1 秒看爆发，10 秒看能否保持节奏。建议用同一设备对比，不以此判断世界排名。",
    ],
    challenge: [
      "Download a score card for a group chat or send a link. The QR code and link carry only the duration, input type and click target. Open it on a device with the same input to try to beat the score. Sharing a screen instead? Play a two-player match of Power Pull and Sprint 20 using the default A and L keys or opposite sides of the phone.",
      "把成绩卡发到群里，或直接分享链接。二维码和链接只附带时长、输入方式和目标次数。好友使用相同输入方式即可挑战。两人在一起时，点「双人开战」就能玩能量拔河和冲刺二十，用默认键 A、L 或点手机两侧。",
    ],
  },
  {
    slug: "offline-games",
    ids: "clock echo match stop flash tug",
    modes: ["duel", "solo"],
    name: ["Save before you travel", "出发前先联网打开"],
    title: ["Offline Games for Two", "双人离线小游戏"],
    intro: [
      "Save six two-player games on your phone or download 12 offline HTML games in a single file from GitHub. Play solo or with friends, no Wi-Fi or installation.",
      "出发前用手机保存六款双人游戏，或从 GitHub 下载包含 12 款小游戏的 HTML 单文件。电脑免安装，断网也能重玩好友挑战和聚会淘汰赛。",
    ],
    how: [
      "Wait for “Ready offline”, then bookmark this page or add Hugh Games to your home screen. Before leaving, switch to airplane mode and reload the page in this same browser. Try Blind Timer if you want a quiet round.",
      "等页面显示「已可离线玩」，再收藏本页或将 Hugh Games 添加到主屏幕。出发前可以打开飞行模式，用同一浏览器刷新确认。想安静地玩一局，试试盲计时。",
    ],
    tip: [
      "Sit across from each other and tap your own half. No room code or second device is needed. Scores stay on this device. Clearing site data, private browsing or low storage can remove saved games. Reopen online if needed.",
      "面对面坐好，各点自己一侧，不需要房间号或第二台设备。成绩保存在本机。清除网站数据、使用隐私模式或存储空间不足，都可能使缓存失效，重新联网打开即可再次保存。",
    ],
  },
  {
    slug: "reaction-time-test",
    ids: "flash reverse",
    modes: ["duel"],
    name: ["5 trials / milliseconds", "5 次测量 / 毫秒"],
    title: ["Reaction Time Test", "反应速度测试"],
    intro: [
      "Test visual or auditory reaction time in five tries. Tap, click or press Space to see your median, average and fastest time in ms. Track your last 10 tests.",
      "通过触屏、鼠标或空格键测视觉或听觉反应速度。测 5 次看中位数、平均用时和最快成绩（毫秒），还能追踪最近 10 轮的变化。",
    ],
    how: [
      "Wait for the panel to say GO, then press once. An early press repeats that trial. Start the next trial when you’re ready. For a two-player match instead, use your keys (A and L by default) and watch for either GO or STOP according to the round.",
      "等测试区出现 GO 再按一次。抢跑只重测当前这次，准备好后再进入下一次。想和朋友比？选择双人开战，按各自的键（默认 A 和 L），根据每回合规则等 GO 或 STOP。",
    ],
    tip: [
      "Lower is faster. For 201, 215, 220, 224 and 590 ms, the average is 290 ms but the middle value is 220 ms. Compare medians on the same device: screen refresh and input delay affect your time. This is a game, not a medical assessment.",
      "数值越小越快。例如 201、215、220、224、590 毫秒，平均值是 290 毫秒，中位数是 220 毫秒。一次分心对中位数影响较小。屏幕刷新和输入延迟都会影响成绩，建议用同一设备比较。仅供娱乐，不用于医学评估。",
    ],
    challenge: [
      "After five attempts, share a score card or challenge link. A friend scans the QR code or opens the link on their own device, takes five fresh trials and sees the difference in milliseconds. The link carries your median, not your identity or individual times. It is a friendly target, not a verified record.",
      "测完 5 次后下载成绩卡或选「挑战好友」。对方用自己的设备扫描卡片二维码或打开链接，独立测 5 次，即可看到相差多少毫秒。链接只附带中位数，不含身份和单次成绩。目标值可以修改，不是认证纪录。",
    ],
  },
  {
    slug: "same-phone-games",
    ids: "tug dash flash stop",
    modes: ["duel", "solo"],
    name: ["One phone", "一部手机"],
    title: ["2 Player Games on One Phone", "一部手机双人游戏"],
    intro: [
      "Put your phone flat between you. Orange plays at the bottom, violet at the top. Both players can tap at once.",
      "把手机平放在桌上，两人面对面坐。下方按橙色，上方按紫色，两侧能同时点击。",
    ],
    how: [
      "Try Power Pull first. Each person taps with one finger for five seconds. If either score stays at zero, move your fingers away from the screen edges and try again.",
      "先玩能量拔河。每人用一根手指连点五秒，如果一方始终是零分，试着把手指移到屏幕中间，避开边缘手势。",
    ],
    tip: [
      "Rotate to landscape to play side by side instead. You share this screen, so there is no room code or second download.",
      "想并排玩就把手机横过来。两人共用这块屏幕，不需要房间号，也不用另一人下载。",
    ],
  },
  {
    slug: "same-keyboard-games",
    ids: "beat match odd guard",
    modes: ["duel", "solo"],
    name: ["One keyboard", "共用键盘"],
    title: ["Two Player Games on One Keyboard", "同键盘双人小游戏"],
    searchTitle: [
      "2 Player Games on One Keyboard – Test & Change Keys",
      "同键盘双人小游戏 · 双键冲突测试与改键",
    ],
    intro: [
      "Play on one laptop with a friend. Test two keys together, choose your controls and compete in four timing and logic games.",
      "两人共用一台电脑，先测键盘能否同时识别两键，再自选键位，挑战四款节奏和判断小游戏。",
    ],
    how: [
      "The default keys are the A and L positions on a QWERTY keyboard. Release between taps: holding a key does not repeat. Press Esc if you need to restart the round.",
      "默认按标准键盘 A 和 L 所在的位置，每次都要松开再按，长按不会连发。需要重开本局时按 Esc。",
    ],
    tip: [
      "In Beat Drop, watch the dots, not your opponent’s hand. In Shield Shift, check your current shield before switching.",
      "节拍碰撞看两点的距离，不要跟着对手的手走。护盾切换先看自己的形状，已经匹配就不用按。",
    ],
  },
  {
    slug: "couples-games",
    ids: "bank clock stop echo",
    modes: ["duel", "solo"],
    name: ["Couples", "情侣约会"],
    title: ["Quick Games for Couples", "情侣约会小游戏"],
    intro: [
      "Waiting for your order? Try a quiet face-off in timing, memory and nerve. No frantic tapping or sound needed.",
      "等餐时来一场安静的对决。比默契、记忆和胆量，不用开声音，也不用疯狂敲桌子。",
    ],
    how: [
      "Pick Cash Out to see who plays it safe. Or start Blind Timer, count silently and compare how early or late each of you stopped.",
      "先试见好就收，看看谁更敢等。也可以从盲计时开始，分别默数，再比较两人提前或延后了多少。",
    ],
    tip: [
      "For a rematch, swap sides. Want to try apart? Share the challenge after the match to replay the same setup independently, not live.",
      "再战时交换座位。想异地玩？赛后分享挑战，两人可以分别重玩相同开局，不是实时连线。",
    ],
  },
  {
    slug: "family-games",
    ids: "echo match stop odd",
    modes: ["duel", "relay"],
    name: ["Family", "家庭"],
    title: ["Family Games on One Screen", "家庭同屏小游戏"],
    intro: [
      "Mix memory, shapes, aim and numbers. Play a pair or pass the screen around a family group of three to eight.",
      "把记忆、图形、瞄准和奇偶判断混在一起。两人直接对战，三到八人轮流上场。",
    ],
    how: [
      "For a warm-up, open Echo Count and count the flashes aloud together. Wait for GO before entering your answers. Then replay silently.",
      "热身时选闪光记忆，一起大声数闪光，看到 GO 再各自按出次数。第二次改成默数。",
    ],
    tip: [
      "In rotation, give everyone a number first. The winner keeps the orange seat for the next match and the next challenger takes violet.",
      "轮换时先给每人分配号码。胜者下一局坐橙色位，下一位挑战者用紫色位。",
    ],
  },
  {
    slug: "party-games",
    ids: "reverse tug bank dash flash",
    modes: ["relay", "cup"],
    name: ["Game night / Bracket generator", "聚会 / 淘汰赛对阵表生成器"],
    title: ["Party Games for 3–8 Friends", "3–8 人聚会游戏"],
    searchTitle: [
      "3–8 Player Bracket Generator – Printable PDF & Party Games",
      "3–8 人聚会游戏 · 可打印单败淘汰赛对阵表",
    ],
    intro: [
      "Generate a free 3–8 player tournament bracket with automatic byes. Record winners, share progress, print an A4 PDF or play on one screen.",
      "免费生成 3–8 人单败淘汰赛对阵表，自动抽签、安排轮空。可手动录入胜者、分享进度、扫码续赛、打印 A4 对阵表，或同屏玩小游戏决出冠军。",
    ],
    how: [
      "Number everyone in seating order. For five players, a cup takes four decisive rounds. Three people skip the opening round; the winner joins them in the semifinals.",
      "按座位给每个人编号。五人淘汰赛只需四场分出胜负的对局。首轮三人轮空，另外两人争夺最后一个半决赛名额。",
    ],
    tip: [
      "Choose Winner stays for more turns. First to three wins for 3–4 people, or one less than the group size for 5–8. Draws do not eliminate anyone.",
      "想多玩几次就选轮换擂台。三四人先赢三场，五到八人需要赢到总人数减一的场数。平局不淘汰。",
    ],
  },
  {
    slug: "team-building-games",
    ids: "clock beat guard match reverse",
    modes: ["cup", "relay"],
    name: ["Team break", "团队破冰"],
    title: ["Round Robin Generator", "循环赛程生成器"],
    searchTitle: [
      "Round Robin Schedule Generator – Single & Double, 3–8 Teams",
      "单循环与双循环赛程生成器 · 3–8 队积分表与 Excel 模板",
    ],
    intro: [
      "Generate single or double round robin schedules for 3–8 teams. Play on one screen, enter results, track standings or download free Excel templates.",
      "免费生成 3–8 队单循环、双循环赛程和积分表。支持主客场换边、奇数队轮空、同屏小游戏和手动记分，可下载 Excel 模板或导出 CSV。",
    ],
    how: [
      "For eight people, start a cup: four opening matches, two semifinals and one final. Pick one host to call out the next pair from the waiting list.",
      "八个人可以打四场首轮、两场半决赛和一场决赛。指定一人当主持，照着等候名单喊下一组上场。",
    ],
    tip: [
      "For mixed experience levels, let everyone practise Blind Timer once. Finish with the downloadable score card, which uses player numbers rather than names.",
      "新手多时先用盲计时热身一次。结束后下载战绩卡，记录的是玩家编号，不需要收集姓名。",
    ],
  },
];
export const tips = {
  flash: [
    "2 Player Reaction Time Test",
    "双人反应速度测试",
    "Wait for the dots to change to GO. Both players have 2.2 seconds from the signal. If A takes 218 ms and L takes 247 ms, A wins by 29 ms. Equal times rounded to the nearest millisecond tie. Swap sides for a rematch to check whether the keyboard or screen makes a difference.",
    "倒数结束不是抢拍信号。等省略号变成 GO，两人各有 2.2 秒按键。比如 A 用了 218 毫秒、L 用了 247 毫秒，A 领先 29 毫秒。四舍五入到毫秒后相同算平局。换边再测一次，看看键盘或屏幕是否影响结果。",
  ],
  tug: [
    "2 Player Tapping Game & 5-Second Click Battle",
    "双人点击拔河与五秒手速对决",
    "Play a two-player tapping game on the same phone or keyboard. Wait for the countdown to disappear, then tap your half as fast as you can. Release between presses. The knot shows the lead, but only the total at five seconds counts.",
    "两人在同一部手机或同一个键盘上玩点击拔河。倒数消失后，在各自一侧快速连点，每次按下后要松开。绳结显示领先方向，最终只比五秒结束时的总次数。",
  ],
  stop: [
    "Precision timing game",
    "移动靶瞄准挑战",
    "Watch the first pass to learn the speed. The dot returns from the edge, so you can wait for a better angle. A perfect stop earns 1,000 points.",
    "先观察第一趟的速度。圆点到边缘会折返，可以等下一次靠近目标再按。正中靶心是 1000 分。",
  ],
  bank: [
    "Push-your-luck game",
    "胆量与时机挑战",
    "A small locked score beats a burst. Both sides share the same deadline. If both wait too long, neither scores.",
    "提前锁定的小分也能赢过爆掉的零分。双方共享同一个截止时刻，两人都错过就平局。",
  ],
  beat: [
    "100 BPM two-player rhythm game",
    "100 BPM 双人节奏挑战",
    "At 100 beats per minute each beat lasts 600 ms. The dots meet 300 ms into each beat. Press when both are in the green zone, within 135 ms of that moment. Only your first press per beat counts. Try four steady beats against the CPU before aiming for eight with a friend.",
    "100 BPM 就是每分钟 100 拍，每拍 600 毫秒。两点在每拍第 300 毫秒相遇，前后 135 毫秒内都算命中。看两点同时进入绿色区域再按，每拍只记第一次。先和电脑练习连续命中四拍，再和朋友挑战八拍全中。",
  ],
  echo: [
    "Flash counting game",
    "闪光计数记忆游戏",
    "Count the bright bursts, not the gaps. If the answer is five, four and six are equally close. Tapping while the lights flash does not count.",
    "只数亮起的瞬间。如果答案是五，按四次和六次的误差一样。闪光阶段按键不会计入。",
  ],
  odd: [
    "Odd number reflex game",
    "奇数反应挑战",
    "Look for 1, 3, 5 and 7. Skip even numbers: not pressing scores zero, while a wrong tap costs a point.",
    "只找 1、3、5、7。偶数不按得零分，按错却会扣一分。",
  ],
  reverse: [
    "Reverse reaction test",
    "反向反应测试",
    "The first GO is a decoy. Wait for STOP. Both players have 2.2 seconds to respond. Compare your times and the gap, then switch to Quick Draw and see whether changing the cue makes you hesitate.",
    "第一个 GO 是干扰项。等 STOP 出现，两人各有 2.2 秒按键。看看双方的毫秒差距，再切换到闪电抢拍，试试更换信号后是否会迟疑。",
  ],
  match: [
    "Shape matching game",
    "图形配对挑战",
    "Compare the outlines, not their positions. A diamond and a square are different. You have one decision per pair.",
    "比较轮廓，菱形和正方形算不同图形。每对只有一次判断机会。",
  ],
  clock: [
    "Blind stopwatch challenge",
    "盲按秒表挑战",
    "Start counting only when GO appears. A tap 100 ms early ties a tap 100 ms late. Missing the deadline loses to any recorded time.",
    "从 GO 出现才开始数。提前 100 毫秒和延后 100 毫秒误差相同。超时没按会输给任何有效成绩。",
  ],
  dash: [
    "20-tap speed challenge",
    "20 次连点竞速",
    "The race ends immediately on tap 20. If nobody gets there in seven seconds, the higher count wins. Holding a key is not a shortcut.",
    "第 20 次有效按键会立刻结束比赛。七秒内没人达标就比次数，长按不会自动连发。",
  ],
  guard: [
    "Shape switching game",
    "图形护盾挑战",
    "The large shape is the target and the smaller one is your shield. Your shield carries over to the next second. If they already match, do nothing.",
    "大图形是目标，小图形是护盾。护盾会保留到下一秒，如果已经相同就不要按。",
  ],
};

export const cardHints = {
  flash: ["Tap first on GO", "看到 GO 抢按"],
  tug: ["Tap most in 5 seconds", "比拼 5 秒手速"],
  stop: ["Stop on the target", "让圆点停在靶心"],
  bank: ["Bank before it bursts", "爆掉前锁定奖金"],
  beat: ["Tap as the dots meet", "两点相遇时按键"],
  echo: ["Repeat the flash count", "按出闪光次数"],
  odd: ["Tap odd numbers only", "只按奇数"],
  reverse: ["Tap on STOP, not GO", "只抢 STOP，不抢 GO"],
  match: ["Tap matching shapes", "图形相同才按"],
  clock: ["Count without a clock", "默数到指定秒数"],
  dash: ["Be first to 20 taps", "抢先按满 20 次"],
  guard: ["Match the shield shape", "切换到对应护盾"],
};
