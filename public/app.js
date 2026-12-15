const zh = document.documentElement.lang === 'zh-CN';
const t = (english, chinese) => zh ? chinese : english;
const enGroups = ['All','Documents','Data analysis','Design','Development','Teamwork','Audio & video'];
const zhGroups = ['全部','文档办公','数据分析','设计创意','开发测试','团队协作','音频视频'];
const groups = t(enGroups, zhGroups);
const icons = {
  book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  mark:'M5 3H19V21L12 16L5 21Z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0M16 16l5 5',
  close:'M5 5L19 19M5 19L19 5',arrow:'M5 19L19 5M6 5H19V18',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  doc:'M5 2H14L19 7V22H5ZM13 2V8H19M9 12H15M9 16H14',
  chart:'M4 20V11H7V20ZM11 20V4H14V20ZM18 20V8H21V20Z',
  pen:'M3 3L17 7L20 14L14 20L7 17ZM3 3L10 10M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 20L16 22L22 16L20 14',
  code:'M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21',
  team:'M5 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M2 21V19Q2 15 9 15T16 19V21M16 4Q22 8 16 12M18 15Q22 16 22 20',
  wave:'M2 10V14M6 6V18M10 2V22M14 8V16M18 5V19M22 10V14',
  table:'M3 3H21V21H3ZM3 9H21M3 15H21M10 9V21',
  slides:'M2 4H22M4 4V16H20V4M12 16V22M7 21L12 18L17 21M8 12L11 9L14 11L17 8',
  web:'M2 4H22V20H2ZM2 9H22M6 6.5H7M10 6.5H11M7 13H17M7 16H12',
  image:'M3 3H21V21H3ZM3 17L9 11L14 16L17 13L21 17M13 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  chat:'M3 4H21V17H10L4 21V17H3ZM8 9H16M8 12H13'
};
const tabs = ['grid','doc','chart','pen','code','team','wave'];
const repos = { Anthropic:'anthropics/skills/tree/main/skills/', OpenAI:'openai/skills/tree/main/skills/.curated/' };
// Category, source, directory, English and Chinese [title, description, example], optional icon
const A='Anthropic', O='OpenAI';
const skills = [
 [1,A,'docx',
  ["Word documents", "Create and edit Word files with headings, tables of contents, page numbers and tracked changes.", "Format this project draft as a report. Add a table of contents and keep the reviewers’ comments."],
  ['Word 文档处理','创建和编辑 Word 文档，整理标题、目录、页码和修订记录。','把这份项目草稿排成正式报告，生成目录并保留审阅批注。']],
 [2,A,'xlsx',
  ["Excel spreadsheets", "Clean spreadsheet data, calculate metrics with formulas and build editable Excel charts.", "Summarize sales by month, flag missing values, calculate month-over-month changes and add a line chart."],
  ['Excel 表格分析','清洗表格数据，用公式汇总指标，生成可继续编辑的 Excel 图表。','按月汇总销售额，标出缺失值，用公式计算环比并添加折线图。'],'table'],
 [3,A,'frontend-design',
  ["Frontend design", "Design layouts, colors and interactions for websites and apps, then turn them into working code.", "Build a responsive book club page that highlights the next event and makes registration easy to find."],
  ['前端界面设计','为网站和应用设计页面布局、配色与交互，生成可运行的前端代码。','为读书会做一个响应式活动页，突出下一场活动和报名入口。'],'web'],
 [1,A,'pptx',
  ["PowerPoint slides", "Turn an outline into a slide deck or refine layouts and speaker notes in an existing presentation.", "Turn this quarterly report into six slides. Give each slide one takeaway and add speaker notes."],
  ['PPT 演示文稿','从大纲制作幻灯片，也可以调整已有演示文稿的版式和演讲备注。','把季度报告整理成 6 页汇报材料，每页保留一个结论并补充讲稿。'],'slides'],
 [5,O,'notion-meeting-intelligence',
  ["Notion meeting prep", "Use meeting notes and project pages in Notion to draft agendas, briefs and discussion questions.", "Prepare the next review agenda. Include action items and open questions from the last meeting."],
  ['Notion 会议准备','结合 Notion 中的会议纪要和项目资料，准备议程、背景摘要和讨论问题。','为下次评审整理上次会议的待办、未决问题和本次议程。'],'chat'],
 [4,O,'playwright',
  ["Browser automation", "Use Playwright to run workflows in a real browser, inspect pages and capture screenshots.", "Search for a product on my local demo site, change the filters and take a screenshot of the results."],
  ['浏览器自动化','用 Playwright 操作真实浏览器，复现用户流程、检查页面并截图。','在本地演示站搜索一个商品，切换筛选条件并截图记录结果。']],
 [1,A,'pdf',
  ["PDF processing", "Extract text and tables, merge or split PDFs and use OCR to read scanned pages.", "Extract the tables from pages 3–8 of the attachment and label each one with its original page number."],
  ['PDF 文件处理','提取文字和表格，合并或拆分页码，对扫描件进行 OCR 识别。','提取附件第 3 至 8 页的表格，并注明各表对应的原始页码。']],
 [6,O,'transcribe',
  ["Audio transcription", "Turn audio or video into a transcript with optional speaker labels.", "Transcribe this interview, which I have permission to share. Separate speakers and mark unclear passages."],
  ['录音转文字','将音频或视频转成文字，可按说话人区分访谈内容。','转写这段已获授权的访谈，按说话人分段，标记听不清的部分。']],
 [2,O,'jupyter-notebook',
  ["Jupyter notebooks", "Create notebooks that others can rerun to explore data, review charts and check conclusions.", "Build a notebook from this sample CSV. Show the share of missing data in each column and plot numeric distributions."],
  ['Jupyter 数据探索','创建可重复运行的 Notebook，分步记录数据探索、图表和结论。','用示例 CSV 创建分析笔记本，展示缺失率和各列数值分布。']],
 [3,A,'canvas-design',
  ["Poster design", "Create posters and other static graphics for sharing as PNG or PDF files.", "Design a portrait poster for our open house. Make the date, location and theme easy to spot."],
  ['海报与平面设计','设计静态海报和视觉作品，输出适合分享的 PNG 或 PDF。','为团队开放日制作一张竖版海报，突出时间、地点与主题。'],'image'],
 [4,O,'gh-fix-ci',
  ["GitHub CI fixes", "Read failed GitHub Actions logs, pinpoint the failing step and propose a fix.", "Check the failed runs on this pull request. Explain the cause and propose a plan before changing anything."],
  ['GitHub CI 排错','查看 GitHub Actions 失败日志，定位出错步骤并提出修复方案。','检查当前 PR 失败的 Actions，先给我失败原因和修复计划。']],
 [5,A,'internal-comms',
  ["Team updates", "Turn scattered project notes into weekly reports, internal announcements or FAQs.", "Organize this week’s notes into accomplishments, risks and plans for next week."],
  ['团队沟通写作','把零散的项目进展整理成周报、内部公告或常见问题解答。','把本周工作记录写成团队周报，分为成果、风险和下周计划。'],'chat'],
 [1,A,'doc-coauthoring',
  ["Collaborative writing", "Define your audience, refine each section and check whether readers can follow a proposal or technical document.", "Help me write a project proposal. Ask about the intended readers first, then work through one section at a time."],
  ['文档协作写作','逐步梳理读者需求、打磨章节，并检查提案或技术文档是否易懂。','和我一起写项目提案，先问清目标读者，再逐节完善。'],'book'],
 [3,O,'figma-implement-design',
  ["Figma to code", "Use design details and assets from Figma to build interfaces with your existing components.", "Implement the settings panel from this Figma node. Reuse our buttons and type styles."],
  ['Figma 设计还原','从 Figma 获取设计上下文和素材，结合项目组件实现界面。','读取我提供的 Figma 节点，复用现有按钮和字号实现设置面板。']],
 [4,A,'webapp-testing',
  ["Web app testing", "Write interaction tests for local web apps, inspect page state and check browser logs.", "Check that the local form displays a warning when required fields are empty. Record any console errors."],
  ['Web 应用测试','为本地 Web 应用编写交互测试，检查页面状态和浏览器日志。','验证本地表单在必填项为空时是否展示提示，记录控制台错误。'],'web'],
 [5,O,'linear',
  ["Linear issues", "Find and organize issues in Linear, track project progress and review assignments.", "List the blocked issues in this cycle. Group them by owner and suggest a next step for each."],
  ['Linear 任务管理','查找和整理 Linear 工单，跟踪项目进展与任务分配。','汇总当前迭代中被阻塞的工单，按负责人列出下一步。']],
 [6,O,'speech',
  ["Text to speech", "Use the OpenAI speech API to narrate scripts, product demos and accessible versions of written content.", "Read this product introduction in clear Mandarin at a moderate pace."],
  ['文字转语音','用 OpenAI 语音接口为讲稿、产品演示或无障碍内容生成旁白。','把这段产品介绍转为清晰、语速适中的中文音频。']],
 [3,A,'theme-factory',
  ["Visual themes", "Apply consistent colors and fonts to slides, reports and websites or create a custom theme.", "Suggest three print-friendly themes for our annual report. Show the palettes and fonts first."],
  ['视觉主题搭配','为幻灯片、报告和网页统一色板与字体，也可按需求创建主题。','为年度报告推荐三套适合打印的主题，先展示配色和字体。']],
 [4,O,'gh-address-comments',
  ["Code review follow-up", "Review GitHub pull request comments and identify the code changes each one calls for.", "Group the current pull request’s review comments by file. Wait for approval before editing."],
  ['代码评审跟进','读取 GitHub PR 的评审意见，逐条梳理需要修改的代码。','按文件归纳当前 PR 的评审意见，等我确认后再修改。'],'chat'],
 [5,O,'notion-knowledge-capture',
  ["Notion knowledge base", "Turn discussions and decisions into searchable Notion articles, guides or FAQs.", "Draft an FAQ from this onboarding conversation and link to the relevant process documents."],
  ['Notion 知识整理','把讨论记录和决策整理成可检索的知识库条目、操作指南或 FAQ。','把这段入职答疑整理成 FAQ 草稿，关联已有的流程文档。'],'book'],
 [6,A,'slack-gif-creator',
  ["Slack GIFs", "Make animated GIFs for team chats and check dimensions, frame counts and file sizes.", "Create a looping GIF of a green check mark popping up for a task completion message in Slack."],
  ['Slack 动图制作','制作适合团队聊天的 GIF 动图，检查尺寸、帧数与文件大小。','做一个绿色对勾弹出的循环 GIF，用于 Slack 任务完成提醒。'],'image'],
 [4,A,'mcp-builder',
  ["MCP servers", "Design tools for external services, then build and test a Model Context Protocol server.", "Design a read-only MCP search tool for a local catalog of public library books."],
  ['MCP 服务开发','为外部服务设计工具接口，构建并验证 MCP 服务器。','为本地公开图书目录设计一个只读的 MCP 查询工具。']],
 [5,O,'notion-spec-to-implementation',
  ["Notion project plans", "Break product specs in Notion into implementation plans, tasks and milestones.", "Read this requirements page and list dependencies and acceptance criteria. Do not create tickets yet."],
  ['需求拆解与排期','把 Notion 中的产品规格拆分成实施计划、任务和里程碑。','读取这个需求页，列出任务依赖和验收条件，暂不创建工单。']],
 [4,A,'skill-creator',
  ["Skill creation", "Turn a recurring workflow into an agent skill, write instructions and test them on sample tasks.", "Turn my weekly reporting process into a skill. Prepare three examples to check the output format."],
  ['技能创建与评估','从重复工作中提炼 Agent Skill，编写说明并用样例评估效果。','把我的周报流程整理成技能，准备三个示例检查输出格式。']]
].map(([group,author,id,en,cn,icon=tabs[group]])=>{
 const [title,desc,example]=t(en,cn);
 const search=[id,author,...en,...cn,enGroups[group],zhGroups[group]].join(' ').toLowerCase();
 return {group,author,id,title,desc,example,icon,search,url:'https://github.com/'+repos[author]+id};
});

const $ = selector => document.querySelector(selector);
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const query=$('#query'), source=$('#source'), grid=$('#grid'), dialog=$('dialog');
let group=0, onlySaved=false, saved=new Set();
try { saved=new Set(JSON.parse(localStorage.getItem('shelf-v1'))); } catch {}
const nav=$('nav');
nav.innerHTML=groups.map((name,i)=>'<button>'+icon(tabs[i])+name+'</button>').join('');
Array.from(nav.children).forEach((button,i)=>button.onclick=()=>{group=i;render()});

function show(content){
  $('article').innerHTML=content;
  dialog.showModal();
}
$('#close').onclick=()=>dialog.close();
$('#guide').onclick=()=>show(t(`<h2>How to use a skill</h2>
<p>An agent skill gives an AI assistant instructions for a task. It may also include scripts, templates and reference material.</p>
<h3>1. Pick a task</h3><p>Open a card to see an example prompt. Bookmarks stay in this browser. No account is required.</p>
<h3>2. Check the source</h3><p>Open the GitHub folder and read SKILL.md, the license and installation instructions. Check compatibility, scripts, dependencies, account permissions and possible API costs.</p>
<h3>3. Try a sample first</h3><p>Follow your assistant’s instructions to install the full skill folder. Name the skill in your prompt and describe the task. Test it on anonymized data before allowing it to change files or send messages.</p>
<a class="link" href="https://agentskills.io/home" target="_blank" rel="noopener">Agent Skills documentation ${icon('arrow')}</a>`,
`<h2>如何使用技能</h2>
<p>Agent Skill 是给 AI 助手的一组任务说明，可能还包含脚本、模板和参考资料。</p>
<h3>1. 选择工作任务</h3><p>点击卡片查看示例。收藏保存在当前浏览器，不需要登录。</p>
<h3>2. 核对原始说明</h3><p>打开 GitHub 来源目录，阅读 SKILL.md、仓库许可与安装说明。确认助手兼容，检查脚本、依赖、账号权限及可能的 API 费用。</p>
<h3>3. 先用样本试跑</h3><p>按助手的安装指南导入完整技能目录，在对话中点名技能并描述任务。先用脱敏样本验证结果，再授权写入或发送。</p>
<a class="link" href="https://agentskills.io/home" target="_blank" rel="noopener">Agent Skills 规范 ${icon('arrow')}</a>`));
function tile(s){
  return `<div class="tile g${s.group}">${icon(s.icon)}</div>`;
}
function render(){
  const words=query.value.trim().toLowerCase().split(/\s+/);
  const results=skills.filter(s=>(!group||s.group===group)&&(!onlySaved||saved.has(s.id))&&
    (!source.value||s.author===source.value)&&words.every(w=>s.search.includes(w)));
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===group));
  $('#heading').textContent=onlySaved?t('Saved','我的收藏'):group?groups[group]:t('All skills','全部技能');
  $('#count').textContent=results.length+t(results.length===1?' skill':' skills',' 个技能');
  $('#saved').setAttribute('aria-pressed',onlySaved);
  $('#total').textContent=saved.size;
  grid.replaceChildren();
  if(!results.length){
    grid.innerHTML='<div><p>'+(onlySaved&&!saved.size?t('No saved skills yet. Select the bookmark on a card to save it.','还没有收藏，点击卡片上的书签即可收藏。'):t('No matching skills. Try another search or filter.','没有匹配的技能，请尝试其他关键词。'))+'</p><button class="reset">' + t('Show all skills','查看全部技能') + '</button></div>';
    $('.reset').onclick=()=>{query.value=source.value='';group=0;onlySaved=false;render()};
  }
  for(const s of results){
    const card=document.createElement('div');
    card.className='card';
    const link=`href="${s.url}" target="_blank" rel="noopener"`;
    const bookmarked=saved.has(s.id);
    const label=bookmarked?t('Remove bookmark','取消收藏'):t('Save','收藏');
    card.innerHTML=`<div class="top">${tile(s)}<div><h3><button>${s.title}</button></h3><small>${s.id}</small></div>
      <button class="save" aria-pressed="${bookmarked}" aria-label="${label}" title="${label}">${icon('mark')}</button></div>
      <p>${s.desc}</p><div class="bottom"><span>${groups[s.group]}</span>${s.author}<a ${link}>GitHub ${icon('arrow')}</a></div>`;
    card.querySelector('h3 button').onclick=()=>show(`<div class="top">${tile(s)}<div><h2>${s.title}</h2><small>${s.author} / ${s.id}</small></div></div>
      <p>${s.desc}</p><h3>${t('Example prompt','示例任务')}</h3><p>${s.example}</p><small>${t('Read SKILL.md and check dependencies and permissions before use.','使用前请阅读 SKILL.md，确认依赖与权限。')}</small>
      <a class="link" ${link}>${t('View on GitHub','查看 GitHub 原始目录')} ${icon('arrow')}</a>`);
    card.querySelector('.save').onclick=()=>{
      if(saved.has(s.id)) saved.delete(s.id); else saved.add(s.id);
      render();
      try {localStorage.setItem('shelf-v1',JSON.stringify([...saved]))}
      catch {show(t('<p>Bookmarks will be lost when you leave this page. Browser storage is unavailable.</p>','<p>浏览器无法保存收藏，仅本次页面有效。</p>'))}
    };
    grid.append(card);
  }
}
$('#saved').onclick=()=>{onlySaved=!onlySaved;render()};
query.oninput=source.onchange=render;
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!dialog.open&&document.activeElement!==query&&!e.ctrlKey&&!e.metaKey){e.preventDefault();query.focus()}
});
render();
