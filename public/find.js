// All search terms stay in the browser. Use the same routes as the static page.
export function initFinder({ games, gameHref, zh, data, finder }) {
  const input = finder.querySelector("#query");
  const list = finder.querySelector("#find-list");
  finder.addEventListener("close", () => {
    input.value = "";
  });
  const empty = finder.querySelector("#no-match");
  const normalize = (s) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/\bco[– -]?op\b/g, "coop")
      .replace(/[–-]/g, " ")
      .replace(/(\d)\s+秒/g, "$1秒");
  const entries = [];
  const add = (url, title, terms, icon, id) => {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = title;
    if (link.pathname.endsWith("/reaction-time-test/"))
      terms += " reaction time tracker progress history 反应速度趋势记录 成绩曲线 auditory reaction time test audio reaction time test sound reaction time test beep visual vs auditory reaction time experiment worksheet classroom activity offline reaction time test 课堂反应 小组汇总 视听对比 实验记录单 听觉反应速度测试 声音反应测试 视觉反应";
    if (link.pathname.endsWith("/same-keyboard-games/"))
      terms +=
        " 2 player keyboard change keys 双键同按 改键";
    if (link.pathname.endsWith("/team-building-games/"))
      terms += " team icebreakers for small groups 小团队破冰游戏 free team building games ppt powerpoint download brain break slides classroom games 团建破冰游戏 课间投屏游戏 round robin standings table share QR leaderboard 分享积分榜 扫码看排名 double round robin schedule generator home and away 双循环赛程生成器 主客场循环赛 team tournament standings csv excel xlsx template 积分表模板 单循环赛程生成器 积分表 轮空 3 4 5 6 7 8";
    if (link.pathname.endsWith("/party-games/"))
      terms += " editable tournament bracket maker save progress share bracket generator online 可编辑淘汰赛 手动录入胜者 扫码续赛 printable single elimination tournament brackets PDF team byes 3 4 5 6 7 8 player template 可打印 对阵表 模板 单败淘汰赛 轮空";
    if (link.pathname.endsWith("/offline-games/"))
      terms +=
        " games to play on a plane without wifi airplane mode flight games 飞机上可以玩的手机游戏 飞行模式 无网络 pocket single file html games github download html5 static site zip offline game pack 单文件 离线游戏 下载 电脑离线 静态网站 游戏压缩包";
    if (link.pathname.endsWith("/10-second-challenge/"))
      terms +=
        " challenge disappearing timer hide at 5 seconds 消失的秒表 5秒后隐藏 stopwatch timer blind timer three rounds 10 seconds 盲计时三连 秒表";
    if (link.pathname.endsWith("/cps-test/"))
      terms +=
        " 100 clicks challenge 100 clicks game race to 100 taps 100 次点击挑战 百次挑战 embed cps test widget 嵌入手速测试 2 player clicker battle 2 player clicking challenge tapping game 双人手速赛 双人点击对战 click speed test right click spacebar counter space bar 1 5 10 30 60 seconds 鼠标右键测速 空格键计数器 10秒 30秒 60秒";
    entries.push({ link, terms: normalize(terms), icon, id });
  };
  const base = zh ? "/zh/" : "/";
  add(
    base,
    zh ? "聚会擂台" : "Party Arena",
    "home party arena 聚会擂台 首页 winner stays knockout cup 淘汰赛 轮换擂台",
    "♛",
  );
  add(
    base + "pause-at-10/",
    zh
      ? "暂停在 10 秒 · 双人视频挑战"
      : "Pause at 10 seconds · Video challenge",
    "pause at 10 seconds video challenge two player frame 10.000 双人视频挑战 10秒暂停挑战 视频暂停 帧",
    "Ⅱ",
  );
  for (const a of document.querySelectorAll(".routes a[data-alias]")) {
    add(
      a.href,
      a.textContent.replace(" ↗", ""),
      a.dataset.alias + " " + a.pathname,
      "↗",
    );
  }
  if (document.body.dataset.currentAlias) {
    add(
      location.pathname,
      document.querySelector("h1").textContent,
      document.body.dataset.currentAlias + " " + location.pathname,
      "↗",
    );
  }
  add(base+"mouse-double-click-test/",zh?"鼠标双击测试":"Mouse double click test","mouse double click test online double click tester mouse clicking twice single click right click test middle button scroll wheel test 鼠标双击测试 鼠标单击变双击 鼠标连点检测 鼠标右键测试 滚轮中键测试","↟");
  add(base+"multi-touch-test/",zh?"多点触控测试":"Multi touch test","touch screen dead zone test dead spot full screen touch test online 手机屏幕断触测试 全屏触摸测试 multi touch test online multitouch tester touchscreen screen two fingers iphone android 多点触控测试 触屏测试 屏幕检测 双指同按 手机触摸屏","◉");
  add(base+"keyboard-ghosting-test/",zh?"键盘冲突测试":"Keyboard ghosting test","keyboard test multiple keys anti ghosting online keyboard rollover test 6kro nkro space wasd w and spacebar at the same time shift w space can’t jump while moving 移动时无法跳跃 按住w空格没反应 键盘冲突测试 按键检测 全键无冲 多键同按 空格键","⌨");
  add(base+"embed-games/",zh?"小游戏嵌入工具":"Game embed builder","free games to embed on my website html iframe generator wordpress shortcode plugin github readme memory gif puzzle 记忆动图题 博客动图 game badges generator markdown profile 游戏徽章 短代码 插件 game widgets blog 网站小游戏嵌入工具 网页组件 博客代码","↗");
  add(base+"random-game-picker/",zh?"随机游戏转盘":"Random game picker wheel","offline classroom games no wifi 离线课堂包 无网课堂游戏 printable brain break cards QR game cards 课间小游戏抽签卡 打印游戏卡 二维码游戏卡 random mini games picker wheel spinner what game should we play no repeats 随机游戏转盘 抽签 不重复 玩什么","◉");
  add(base+"choice-reaction-time-test/",zh?"选择反应时测试":"Choice reaction time test","two four 2 4 choice reaction time test online speed accuracy dfjk hick’s law hick's law hicks law experiment psychology worksheet csv 希克定律 席克定律 选择反应时实验 选择反应时测试 二选一 四选一 反应速度游戏","▣");
  add(base+"visual-memory-test/",zh?"视觉记忆力测试":"Visual memory test","memory quiz rss 每日记忆小测 记忆订阅 daily picture memory game 每日看图记忆挑战 make a vertical clip 生成竖屏视频 printable visual memory worksheet pdf answer key classroom 看图记忆游戏打印题包 答题纸 答案 visual memory test online picture game challenge memory game for two players 2 player pass phone 双人看图记忆游戏 5 second grid spatial position 视觉记忆力测试 九宫格 看图记忆挑战 图片 5 秒 位置记忆","▦");
  add(base+"5-second-memory-challenge/",zh?"五秒记忆挑战 · 复原九宫格":"5 second memory challenge · Rebuild the grid","five 5 second picture memory video challenge rebuild the grid 3x3 五秒记忆挑战 5秒看图记忆视频挑战 复原九宫格","▦");
  const more = {
    flash: "2 player two player reaction time test 双人反应速度测试",
    beat: "100 bpm rhythm music 节奏 音乐",
    tug: "2 player tapping game click speed clicking challenge tug of war 手速 双人点击拔河 逐秒节奏",
    dash: "tap race 手速",
    echo: "memory 记忆",
    clock: "stopwatch 秒表",
    guard: "shield 护盾",
  };
  for (const [id, icon, en, cn, rule, ruleZh] of games) {
    add(
      gameHref(id),
      zh ? cn : en,
      [id, en, cn, rule, ruleZh, more[id]].join(" "),
      icon,
      id,
    );
  }
  add(
    base+"2-player-rhythm-game/",
    zh ? "双人节奏默契挑战" : "2 player rhythm game",
    "two 2 player rhythm game online co op music games same keyboard one phone cooperation duet partner sync test bpm rhythm practice online loop four beats 节奏训练 四拍循环练习 双人默契游戏 情侣默契挑战 同键盘 手机 双人合作音游 双人节奏游戏 合拍",
    "♫",
  );
  add(
    "/classic/",
    zh ? "经典街机" : "Classic arcade · 中文",
    "classic arcade snake 2048 贪吃蛇 经典街机 熄灯 lights",
    "▦",
  );
  function render() {
    const query = normalize(input.value).trim();
    const card = /^#(0|[1-9]\d{0,9})$/.exec(query);
    if (card && +card[1] <= 4294967295) {
      const link = document.createElement("a");
      link.href = base + "visual-memory-test/#card/" + card[1];
      link.textContent = (zh ? "看图记忆挑战卡 " : "Picture memory card ") + query;
      link.dataset.icon = "▦";
      list.replaceChildren(link);
      empty.hidden = true;
      return;
    }
    const words = query.split(/\s+/);
    const results = entries.filter((item) =>
      words.every((w) => item.terms.includes(w)),
    );
    const rank = (item) =>
      data.fav.includes(item.id) ? -2 : data.recent.includes(item.id) ? -1 : 0;
    results.sort((a, b) => rank(a) - rank(b));
    list.replaceChildren(
      ...results.map((item) => {
        item.link.dataset.icon = rank(item) === -2 ? "♥" : item.icon;
        return item.link;
      }),
    );
    empty.hidden = results.length !== 0;
    list.scrollTop = 0;
  }
  input.oninput = render;
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      if (e.key === "Enter") list.firstElementChild?.click();
      else list.firstElementChild?.focus();
    }
  };
  list.onclick = () => finder.close();
  list.onkeydown = (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (e.key === "ArrowUp")
        (e.target.previousElementSibling || input).focus();
      else e.target.nextElementSibling?.focus();
    }
  };
  return () => {
    render();
    input.focus();
  };
}
