// A short, static rules check for each captured game state.
// Scene, question, options, correct option (zero based), explanation.
const checks = {
  flash: [
    ["GO has appeared on both pads.", "两边都刚出现 GO。"],
    ["When should you press?", "什么时候按？"],
    ["Right now", "现在就按"],
    ["After your rival", "等对手先按"],
    0,
    [
      "Both players get a time. The shorter reaction wins. Pressing before GO loses the round.",
      "双方都能测出反应时间，用时更短者胜。GO 出现前按下会直接输掉这一局。",
    ],
  ],
  tug: [
    ["Orange has 14 taps. Purple has 11.", "橙方 14 次，紫方 11 次。"],
    [
      "If orange stops, how many more taps give purple the lead?",
      "如果橙方停手，紫方还要按几次才能反超？",
    ],
    ["3", "3 次"],
    ["4", "4 次"],
    1,
    [
      "Three would tie at 14. Four makes it 15–14. Keep the lead until the five seconds end.",
      "再按 3 次只会追到 14 平，按 4 次才是 15 比 14。要把领先保持到 5 秒结束。",
    ],
  ],
  stop: [
    [
      "The moving dot is centered inside the target ring.",
      "移动的圆点正好位于目标圈中心。",
    ],
    ["Stop now or wait for the dot to turn back?", "现在停，还是等圆点折返？"],
    ["Wait", "等折返"],
    ["Stop now", "立刻停"],
    1,
    [
      "The distance at the instant you press sets your score. A centered stop earns 1,000 points.",
      "得分取决于按下瞬间圆点到圆心的距离。正中圆心得 1000 分。",
    ],
  ],
  bank: [
    [
      "The pot shows 1,650 and neither player has banked.",
      "奖金涨到了 1650，双方都还没锁定。",
    ],
    [
      "How much do you keep if you wait until it bursts?",
      "如果一直等到爆掉，能保留多少？",
    ],
    ["0", "0"],
    ["1,650", "1650"],
    0,
    [
      "Only a press before the burst locks in the amount. A rising number is not a guaranteed score.",
      "只有爆掉前按下才能锁定金额。屏幕上的数字还不是你的得分。",
    ],
  ],
  beat: [
    [
      "The two markers overlap in the green zone on beat two.",
      "第 2 拍，两个圆点在绿色区域中央重合。",
    ],
    ["What does one tap earn here?", "这时按一次会怎样？"],
    ["+1 point", "加 1 分"],
    ["−1 point", "扣 1 分"],
    0,
    [
      "The center is 300 ms into each 600 ms beat. A tap within 135 ms either side scores. Only your first tap per beat counts.",
      "每拍 600 毫秒，正中是第 300 毫秒。前后 135 毫秒内按下都能得分，每拍只算第一次。",
    ],
  ],
  echo: [
    [
      "A star is flashing above the word Count.",
      "星形正在闪烁，下方提示记次数。",
    ],
    ["Do you copy each flash as it happens?", "每闪一次就跟着按一次吗？"],
    ["Tap along", "跟着闪光按"],
    ["Count silently", "先默数"],
    1,
    [
      "Presses during the flashes do not count. Wait for GO, then enter the total with that many taps.",
      "闪烁阶段按下不计数。等 GO 出现后，再一次性按出记住的次数。",
    ],
  ],
  odd: [
    ["The second of eight numbers is 5.", "第 2 个数字是 5，共 8 个数字。"],
    ["What scores a point on this number?", "这时怎么做能得 1 分？"],
    ["Tap once", "按一下"],
    ["Skip it", "跳过"],
    0,
    [
      "Five is odd. The next number can be different, so release and read it before pressing again.",
      "5 是奇数。下一张可能是偶数，先松手看清再按。",
    ],
  ],
  reverse: [
    ["Both pads say GO in Reverse Call.", "反向指令中，两边都显示 GO。"],
    ["Is GO the signal to press in this round?", "这一局看到 GO 就该按吗？"],
    ["Tap on GO", "看到 GO 就按"],
    ["Wait for STOP", "等 STOP"],
    1,
    [
      "This is the reverse rule. GO is a decoy. A tap before STOP is a false start and loses the round.",
      "这一局规则相反，GO 是干扰信号。STOP 出现前按下算抢跑，直接判负。",
    ],
  ],
  match: [
    [
      "Each player sees a triangle next to a square.",
      "两位玩家各自看到一个三角形和一个方形。",
    ],
    ["Both screens look alike. Should you tap?", "两边画面一样，要按吗？"],
    ["Skip this pair", "跳过这组"],
    ["Tap once", "按一下"],
    0,
    [
      "Compare the two shapes on your own side, not the two players’ screens. These shapes differ, so tapping costs a point.",
      "要比较自己这一侧的两个图形，不是比较两位玩家的画面。这两个图形不同，按下会扣 1 分。",
    ],
  ],
  clock: [
    ["GO starts a hidden four-second timer.", "GO 出现，目标时间为 4 秒。"],
    ["Who is closer: 3.900 s or 4.100 s?", "3.900 秒和 4.100 秒，谁更准？"],
    ["3.900 s", "3.900 秒"],
    ["It’s a tie", "平局"],
    1,
    [
      "Both presses miss by 100 ms. Count from GO, not from the start of the countdown.",
      "两次都偏差 100 毫秒。从 GO 出现时开始默数，不要把倒数算进去。",
    ],
  ],
  dash: [
    [
      "Orange has 16 taps and purple has 13. The finish is 20.",
      "橙方 16 次，紫方 13 次，终点是 20 次。",
    ],
    [
      "How many more taps does orange need to finish?",
      "橙方还要按几次才能冲线？",
    ],
    ["4", "4 次"],
    ["7", "7 次"],
    0,
    [
      "Twenty minus sixteen is four. The first player to reach 20 wins immediately, even with time left.",
      "20 减 16 等于 4。先到 20 次就立即获胜，不必等计时结束。",
    ],
  ],
  guard: [
    [
      "The target is a triangle. Your shield is a circle.",
      "目标是三角形，你的护盾是圆形。",
    ],
    ["How should you finish this interval?", "这一段结束前应该怎么操作？"],
    ["Keep the circle", "保留圆形"],
    ["Switch once", "切换一次"],
    1,
    [
      "One tap changes the circle into a triangle. Hold that shape until the bar runs out. A second tap would undo it.",
      "按一下就会变成三角形，保持到进度条走完。再按一次反而会切回圆形。",
    ],
  ],
};
export function warmup(item, next, base, L) {
  const [scene, prompt, a, b, answer, reason] = checks[item[0]];
  const src = "/rounds/" + L("en", "zh") + "-" + item[0] + ".png";
  const alt = L(item[2] + " gameplay: ", item[3] + "对局：") + L(...scene);
  return {
    src,
    alt,
    html: `<section class="info" id="quiz" aria-labelledby="quiz-title">
 <figure><img src="${src}" width="1200" height="630" loading="lazy" decoding="async" alt="${alt}"><figcaption>${L(...scene)}</figcaption></figure>
 <div><small>${L("Quick practice", "开局练习")} · ${L(item[2], item[3])}</small>
 <h2 id="quiz-title">${L(...prompt)}</h2>
 <div class="actions" id="answers">${[a, b].map((option, i) => `<button class="btn" disabled data-correct="${i === answer}">${L(...option)}</button>`).join("")}</div>
 <div role="status" id="quiz-feedback"></div>
 <details id="why"><summary>${L("See the rule", "查看规则")}</summary><p>${L(...reason)}</p></details>
 <div class="actions"><button id="quiz-play" class="btn dark" disabled>${L("Try vs CPU", "人机实战")} ↗</button><button id="quiz-send" disabled>${L("Ask a friend", "考考好友")} ↗</button></div>
 <button id="quiz-card" hidden>${L("Download question card","下载题目卡")} ↓</button>
 <output id="quiz-link"></output>
 <a href="${base}play/${next[0]}/#quiz">${L("Next question: ", "下一题：")}${L(next[2], next[3])} →</a>
 </div></section>`,
  };
}
