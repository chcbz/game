export const release =
  "https://github.com/chcbz/game/releases/download/reaction-lab-v1/hugh-reaction-lab.html";
export function groupKit(L, offline = false) {
  return `<section class="info" id="classroom">
 <h2>${L("Reaction time classroom activity", "课堂活动：全组反应时间对比")}</h2>
 <p>${L("Pass one device around. Each person completes a comparison and can choose Add this run at the end. Alternate the starting cue. Each added run counts once, including repeats, so add just one per person for a class comparison.", "同一台设备轮流测，每人完成视听对比后，可自选「本轮加入小组」。轮换起始信号。每次加入都算一轮，复测也算；比较全班时，请每人只加一轮。")}</p>
 <p>${L("No names. The group keeps only the order and two medians per run in this tab. Anyone using it can view or export them. Save before refreshing, changing language or closing.", "不填姓名。仅在当前页面保留每轮的顺序和两项中位数，使用这台设备的人可查看、导出。刷新、切换语言或关闭前请先保存。")}</p>
 <p id="group-summary" role="status"></p>
 <div id="group-actions" hidden><div class="actions">
 <button class="btn dark" id="group-csv">${L("Group CSV", "小组 CSV")}</button>
 <button class="btn" id="group-undo">${L("Undo last", "撤销最后一轮")}</button>
 <button class="btn" id="group-clear">${L("Clear group", "清空小组")}</button></div></div>
 ${
   offline
     ? ""
     : `<h3>${L("Offline reaction time test for school computers", "教室电脑离线反应测试")}</h3>
 <p>${L("Download the bilingual HTML file before class. Open it in a desktop browser without internet. Both A4 worksheets, audio cues and CSV export are built in. No installation or microphone needed.", "课前下载一个中英双语 HTML 文件，用桌面浏览器打开即可断网测试。内含两份 A4 实验单、音频提示和 CSV 导出功能，无需安装或使用麦克风。")}</p>
 <a id="lab-download" href="${release}" rel="noreferrer">${L("Get the single HTML file from GitHub", "从 GitHub 下载课堂单文件版")} ↓</a>`
 }
 </section>`;
}
