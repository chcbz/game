const zh = document.documentElement.lang === 'zh-CN';
const t = (english, chinese) => zh ? chinese : english;
const enGroups = ['All','Documents','Data analysis','Design','Development','Teamwork','Audio/video','Marketing','Sales','Support','Product','Operations','HR & careers','Legal','Finance','DevOps','AI agents','Automation','Databases','Frontend','Backend','Testing','Research','Mobile'];
const zhGroups = ['全部','文档办公','数据分析','设计创意','开发测试','团队协作','音频视频','营销推广','销售管理','客户支持','产品管理','业务运营','人事求职','法务合规','财务会计','云与运维','智能体与 AI','自动化工具','数据库','前端开发','后端开发','软件测试','研究与学习','移动开发'];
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
Object.assign(icons,{
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  copy:'M9 9H21V21H9ZM4 15H3V3H15V4',
  share:'M10 14L14 10M8 11L6 13a4 4 0 0 0 6 6l2-2M16 13l2-2a4 4 0 0 0-6-6l-2 2',
  campaign:'M3 9H8L21 4V20L8 15H3ZM8 9V15L10 21H6L4 15',
  trend:'M3 18L10 11L14 15L21 6M14 6H21V13',
  headset:'M3 15V11A9 9 0 0 1 21 11V18L17 21H12M3 12H7V18H3ZM21 12H17V18H21',
  product:'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22',
  checklist:'M2 6L4 8L8 4M11 6H22M2 16L4 18L8 14M11 16H22',
  case:'M3 7H21V20H3ZM8 7V3H16V7M3 12H21M12 11V14',
  legal:'M12 3V21M6 21H18M3 6H21M6 6L2 15Q6 19 10 15ZM18 6L14 15Q18 19 22 15Z',
  money:'M12 2V22M18 6H9C3 6 3 12 9 12H15C21 12 21 18 15 18H5',
  cloud:'M6 19A5 5 0 0 1 5 9A7 7 0 0 1 19 10A4.5 4.5 0 0 1 18 19Z'
});
const tabs = ['grid','doc','chart','pen','code','team','wave','campaign','trend','headset','product','checklist','case','legal','money','cloud','chat','checklist','table','web','code','checklist','book','web'];
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[-_./\s]+/g,' ').trim();
const skills = catalog.map(([group,author,id,en,cn,symbol,path])=>{
 const [title,desc,example]=t(en,cn);
 const repo=path.split('/tree/')[0];
 const names=[id,en[0],cn[0]].map(normalize);
 const search=normalize([id,author,repo,'core',group===15?'cloud':'',...en,...cn,enGroups[group],zhGroups[group]].join(' '));
 return {names,group,author,id,title,desc,example,pack:"core",kind:"pick",icon:symbol||tabs[group],search,repo,url:'https://github.com/'+path};
});

for(const [group,id,en,cn] of workSkills){
 const [title,desc,example]=t(en,cn);
 skills.push({group,id,title,desc,example,author:'Skill Shelf',repo:'Skill Shelf',kind:'original',pack:'work-12',
   icon:tabs[group],url:'/work/'+id,names:[id,en[0],cn[0]].map(normalize),
   search:normalize([id,...en,...cn,'Skill Shelf work-12',enGroups[group],zhGroups[group]].join(' '))});
}
const detailPath=s=>(zh?'/zh/':'/')+'skills/'+s.id+'/';
const $ = selector => document.querySelector(selector);
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const query=$('#query'), source=$('#source'), pack=$('#pack'), grid=$('#grid'), dialog=$('dialog');
let group=0, onlySaved=false, saved=new Set();
try { saved=new Set(JSON.parse(localStorage.getItem('shelf-v1'))); } catch {}
for(const name of [...new Set(skills.map(s=>s.author))].sort()){
  source.add(new Option(name,name));
}
const nav=$('#categories');
const expand=$('#expand');
const pageSize=24;
let page=1, detail=null, results=[];
const language=$('.language');
const otherPath=language.pathname;
const lookup=new Map(skills.map(s=>[s.id,s]));
function canonicalID(id){
  return Object.hasOwn(legacyIDs,id)?legacyIDs[id]:id;
}
function saveURL(push=false){
  const params=new URLSearchParams();
  if(query.value)params.set('q',query.value);
  if(group)params.set('category',String(group));
  if(source.value)params.set('source',source.value);
  if(pack.value)params.set('pack',pack.value);
  if(onlySaved)params.set('saved','1');
  if(page>1)params.set('page',String(page));
  if(detail)params.set('skill',detail.id);
  const hash=params.size?'#'+params:'';
  language.href=otherPath+hash;
  if(location.hash!==hash){
    const state=detail&&push?{fromListing:true}:null;
    history[push?'pushState':'replaceState'](state,'',location.pathname+location.search+hash);
  }
}
function restore(){
  const focused=detail?.id;
  const params=new URLSearchParams(location.hash.slice(1));
  query.value=(params.get('q')||'').slice(0,query.maxLength);
  const cat=Number(params.get('category'));
  group=Number.isInteger(cat)&&cat>=0&&cat<groups.length?cat:0;
  for(const select of [source,pack]){
    select.value=params.get(select.id)||'';
    if(select.selectedIndex<0)select.selectedIndex=0;
  }
  onlySaved=params.get('saved')==='1';
  page=Number(params.get('page'));
  if(!Number.isSafeInteger(page)||page<1)page=1;
  const id=canonicalID(params.get('skill'));
  detail=lookup.get(id)||null;
  if(group>=8)showCategories(true);
  if(!detail && dialog.open && $('#detailSave'))dialog.close();
  render();
  saveURL();
  if(detail)showDetail(detail);
  else if(focused)grid.querySelector('[data-id="'+focused+'"] h3 button')?.focus({preventScroll:true});
}
function update(push=false){
  render();
  saveURL(push);
}
function clearFilters(){
  query.value=source.value=pack.value='';
  group=0;
  onlySaved=false;
  resetPage();
}
$('#clear').onclick=clearFilters;
window.addEventListener('popstate',restore);

function showCategories(open){
  nav.classList.toggle('open',open);
  expand.setAttribute('aria-expanded',open);
  expand.textContent=open?t('Fewer categories −','收起分类 −'):t('All 23 categories +','展开全部 23 个分类 +');
}
showCategories(false);
expand.onclick=()=>showCategories(!nav.classList.contains('open'));
nav.innerHTML=groups.map((name,i)=>'<button>'+icon(tabs[i])+name+'<span></span></button>').join('');
Array.from(nav.children).forEach((button,i)=>button.onclick=()=>{group=i;resetPage()});

function show(content){
  $('article').innerHTML=content;
  $('article h2').id='dialogTitle';
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function closeDialog(){
  if(detail && history.state?.fromListing){
    history.back();
    return;
  }
  detail=null;
  dialog.close();
  saveURL();
}
$('#close').onclick=closeDialog;
dialog.oncancel=e=>{e.preventDefault();closeDialog()};
dialog.onclick=e=>{
  const rect=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))closeDialog();
};
$('#guide').onclick=()=>show(t(`<h2>How to use a skill</h2>
<p>An agent skill gives an AI assistant instructions for a task. It may also include scripts, templates and reference material.</p>
<h3>What’s in the directory?</h3><p>The separate work-12 ZIP adds 12 original, instruction-only skills. For the original 5,000, choose a pack to find the matching folder names in the ZIP. The 120 editor’s picks and 1,202 other source directories link to pinned revisions. Another 3,678 single-file skills link to the archived SKILL.md in the registry. Each pack was checked for file integrity and discovery in Codex CLI, not tested end to end. Use one pack at a time if your client limits discovery. The <a class="read" href="/inventory.json" download>source list</a> includes file counts and Git hashes.</p>
<h3>1. Pick a task</h3><p>Open a card to copy its link or folder path. Bookmarks stay in this browser. Export list saves a JSON file with all matching results, not just this page. It does not download or install skills.</p>
<h3>2. Check the source</h3><p>Open the GitHub folder and read SKILL.md, the license and installation instructions. Check compatibility, scripts, dependencies, account permissions and possible API costs.</p>
<h3>3. Try a sample first</h3><p>Follow your assistant’s instructions to install the full skill folder. Name the skill in your prompt and describe the task. Test it on anonymized data before allowing it to change files or send messages.</p>
<a class="link" href="https://agentskills.io/home" target="_blank" rel="noopener">Agent Skills documentation ${icon('arrow')}</a>`,
`<h2>如何使用技能</h2>
<p>Agent Skill 是给 AI 助手的一组任务说明，可能还包含脚本、模板和参考资料。</p>
<h3>收录方式</h3><p>work-12 增补包有 12 个本站原创纯指令技能。原版 5,000 个技能按分包筛选即可对照 ZIP 内的技能目录名。120 个精选和 1,202 个其他源目录链接到固定版本，另有 3,678 个单文件技能链接到注册表快照。各分包经过文件校验和 Codex CLI 识别测试，未逐项执行。若客户端有扫描上限，请按需使用分包。<a class="read" href="/inventory.json" download>来源清单</a>含文件数和 Git 哈希。</p>
<h3>1. 选择工作任务</h3><p>点击卡片可复制技能链接或目录路径。收藏保存在当前浏览器。“导出清单”会保存全部匹配结果为 JSON，不限当前页，也不会下载安装技能。</p>
<h3>2. 核对原始说明</h3><p>打开 GitHub 来源目录，阅读 SKILL.md、仓库许可与安装说明。确认助手兼容，检查脚本、依赖、账号权限及可能的 API 费用。</p>
<h3>3. 先用样本试跑</h3><p>按助手的安装指南导入完整技能目录，在对话中点名技能并描述任务。先用脱敏样本验证结果，再授权写入或发送。</p>
<a class="link" href="https://agentskills.io/home" target="_blank" rel="noopener">Agent Skills 规范 ${icon('arrow')}</a>`));
function tile(s){
  return `<div class="tile g${s.group}">${icon(s.icon)}</div>`;
}
const pageSelect=$('#page');
const prev=$('#prev'), next=$('#next');
function resetPage(){
  page=1;
  update();
}
function changePage(n){
  page=n;
  update(true);
  $('.row').scrollIntoView({block:'start'});
}
prev.onclick=()=>changePage(page-1);
next.onclick=()=>changePage(page+1);
pageSelect.onchange=()=>changePage(Number(pageSelect.value));
function inScope(s){
  if(pack.value && pack.value!==s.pack)return false;
  switch(source.value){
    case '': return true;
    case 'picks': return s.kind==='pick';
    case 'index': return s.indexed;
    case 'source': case 'single': return s.kind===source.value;
    default: return !s.indexed && s.author===source.value;
  }
}
// Community strings are untrusted data. Escape every value used as HTML.
function escapeText(value){
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
const registry='majiayu000/claude-skill-registry-data';
function communitySkill([group,id,en,cn,repo,revision,path,kind,pack]){
  if(!Number.isInteger(group)||!groups[group]||!group||!/^[a-z0-9-]+$/.test(id)||
    !/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)||repo.includes('..')||
    !/^[a-f0-9]{40}$/.test(revision)||!['source','single'].includes(kind)||
    !/^[a-z0-9-]+$/.test(pack)||path.includes('..')) throw Error('Invalid listing');
  const title=id.split('-').map(word=>/^(ai|ux|ui|cli|sql|llm|api|pdf|mcp|aws|seo|css|gcp|html|sdk|csv)$/.test(word)?word.toUpperCase():word.charAt(0).toUpperCase()+word.slice(1)).join(' ');
  const names=[normalize(id),normalize(title)];
  const search=normalize([id,title,repo,en,cn,enGroups[group],zhGroups[group],pack].join(' '));
  const owner=kind==='single'?registry:repo;
  const folder=path?'/'+path.split('/').map(encodeURIComponent).join('/'):'';
  const url='https://github.com/'+owner+'/tree/'+revision+folder;
  return {names,group,id,repo,title,search,indexed:true,kind,pack,icon:tabs[group],url,
    desc:escapeText(t(en,cn)),original:escapeText(en)};
}
async function loadCommunity(){
  const status=$('#status');
  try{
    const response=await fetch('/community.json?v=7');
    if(!response.ok) throw Error('Index unavailable');
    const indexed=(await response.json()).map(communitySkill);
    if(indexed.length!==4880) throw Error('Incomplete index');
    const all=skills.concat(indexed);
    const available=new Set(all.map(s=>s.id));
    if(available.size!==5012) throw Error('Duplicate IDs');
    const packs=[...new Set(all.map(s=>s.pack))].sort();
    for(const key of packs)pack.add(new Option(key+' ('+all.filter(s=>s.pack===key).length+')',key));
    saved=new Set([...saved].map(canonicalID).filter(id=>available.has(id)));
    skills.push(...indexed);
    for(const s of indexed)lookup.set(s.id,s);
    status.hidden=true;
  }catch{
    status.textContent=t('Community index unavailable. Showing picks and originals. Reload to retry.','社区索引加载失败，目前仅展示精选和原创。请刷新重试。');
  }
  restore();
}
function installedName(id){
  // Preserving the upstream plugin descriptors causes Codex to namespace these three.
  return ['qmd','sw-tech-stack-planner','playwright-e2e-tester'].includes(id)?id+':'+id:id;
}
// Name matches outrank mentions in descriptions. Ties retain the curated order.
function rank(s,term,words){
  if(s.names.includes(term))return 0;
  if(s.names.some(name=>name.startsWith(term+' ')))return 1;
  if(s.names.some(name=>name.startsWith(term)))return 2;
  if(s.names.some(name=>words.every(w=>name.includes(w))))return 3;
  return 4;
}
function render(){
  const term=normalize(canonicalID(query.value.trim().toLowerCase()));
  const words=term.split(' ');
  const matches=skills.filter(s=>(!onlySaved||saved.has(s.id))&&
    inScope(s)&&words.every(w=>s.search.includes(w)));
  results=matches.filter(s=>!group||s.group===group);
  if(term){
    const buckets=[[],[],[],[],[]];
    for(const s of results)buckets[rank(s,term,words)].push(s);
    results=buckets.flat();
  }
  $('#clear').hidden=!(group||query.value||pack.value||source.value||onlySaved);
  $('#export').disabled=!results.length;
  const counts=groups.map(()=>0);
  counts[0]=matches.length;
  for(const s of matches) counts[s.group]++;
  Array.from(nav.children).forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===group);
    b.querySelector('span').textContent=counts[i];
  });
  $('#heading').textContent=onlySaved?t('Saved','我的收藏'):group?groups[group]:term?t('Search results','搜索结果'):t('All skills','全部技能');
  $('#count').textContent=String(results.length);
  $('#saved').setAttribute('aria-pressed',onlySaved);
  $('#total').textContent=saved.size;
  const pages=Math.ceil(results.length/pageSize);
  page=Math.max(1,Math.min(page,pages));
  $('#pager').hidden=pages<=1;
  if(pageSelect.length!==pages){
    const options=Array.from({length:pages},(_,index)=>new Option(t('Page ','第 ')+(index+1)+' / '+pages+t('',' 页'),index+1));
    pageSelect.replaceChildren(...options);
  }
  pageSelect.value=page;
  prev.disabled=page===1;
  next.disabled=page>=pages;
  grid.replaceChildren();
  if(!results.length){
    grid.innerHTML='<div><p>'+(onlySaved&&!saved.size?t('No saved skills yet. Select the bookmark on a card to save it.','还没有收藏，点击卡片上的书签即可收藏。'):t('No matching skills. Try another search or filter.','没有匹配的技能，请尝试其他关键词。'))+'</p><button class="reset">' + t('Show all skills','查看全部技能') + '</button></div>';
    $('.reset').onclick=clearFilters;
  }
  const fragment=document.createDocumentFragment();
  for(const s of results.slice((page-1)*pageSize,page*pageSize)){
    const card=document.createElement('div');
    card.className='card';
    card.dataset.id=s.id;
    const link=`href="${detailPath(s)}"`;
    const bookmarked=saved.has(s.id);
    const label=bookmarked?t('Remove bookmark','取消收藏'):t('Save','收藏');
    card.innerHTML=`<div class="top">${tile(s)}<div><h3><button>${s.title}</button></h3><small>${s.id}</small></div>
      <button class="save" aria-pressed="${bookmarked}" aria-label="${label}" title="${label}">${icon('mark')}</button></div>
      <p>${s.desc}</p><div class="bottom"><span>${groups[s.group]}</span>${s.indexed?s.pack:s.author}<a ${link}>${t('Details','详情')} ${icon('arrow')}</a></div>`;
    card.querySelector('h3 button').onclick=()=>{
      detail=s;
      saveURL(true);
      showDetail(s);
    };
    const save=card.querySelector('.save');
    save.setAttribute('aria-label',label+' · '+s.title);
    save.onclick=()=>toggleBookmark(s);
    fragment.append(card);
  }
  grid.append(fragment);
}
function directLink(s){
  return location.origin+location.pathname+'#skill='+encodeURIComponent(s.id);
}
function toggleBookmark(s){
  if(saved.has(s.id))saved.delete(s.id);
  else saved.add(s.id);
  update();
  if(detail)refreshBookmark(s);
  else grid.querySelector('[data-id="'+s.id+'"] .save')?.focus({preventScroll:true});
  try{localStorage.setItem('shelf-v1',JSON.stringify([...saved]))}
  catch{
    const notice=t('Browser storage unavailable. Bookmarks are temporary.','浏览器无法保存收藏，仅本次页面有效。');
    if(detail)$('#feedback').textContent=notice;
    else show('<h2>'+t('Bookmarks','收藏')+'</h2><p>'+notice+'</p>');
  }
}
function refreshBookmark(s){
  const button=$('#detailSave');
  button.setAttribute('aria-pressed',saved.has(s.id));
  button.innerHTML=icon('mark')+(saved.has(s.id)?t('Saved','已收藏'):t('Save','收藏'));
}
async function copyValue(value){
  const feedback=$('#feedback');
  feedback.replaceChildren();
  try{
    await navigator.clipboard.writeText(value);
    feedback.textContent=t('Copied','已复制');
  }catch{
    const field=document.createElement('input');
    field.readOnly=true;
    field.value=value;
    field.setAttribute('aria-label',t('Copy this text','复制以下内容'));
    feedback.textContent=t('Select and copy: ','请手动复制：');
    feedback.append(field);
    field.select();
  }
}
function showDetail(s){
  const folder='skills/'+s.id+'/';
  const original=s.kind==='original';
  const kind=original?t('Original','本站原创'):s.kind==='single'?t('Single-file skill','单文件技能'):
    s.indexed?t('Source directory','源目录'):t('Editor’s pick','编辑精选');
  const note=s.kind==='single'?t('The snapshot contains instructions, not the entire upstream project.','快照仅含技能说明，不含上游完整项目。'):'';
  show(`<div class="top">${tile(s)}<div><h2>${s.title}</h2><small>${groups[s.group]} · ${kind}</small></div></div>
    <p>${s.desc}</p>
    ${zh&&s.indexed?`<details><summary>英文原文 · 中文为机器翻译</summary><p lang="en">${s.original}</p></details>`:''}
    <div class="info">
      <div>${t('Pack','分包')} <strong>${s.pack}</strong></div>
      <div>${t('Repository','来源仓库')} ${original?'Skill Shelf':`<a href="https://github.com/${s.repo}" target="_blank" rel="noopener">${s.repo} ↗</a>`}</div>
      <button id="path" title="${t('Copy folder path','复制目录路径')}"><code>${folder}</code>${icon('copy')}<span>${t('Copy path','复制路径')}</span></button>
      ${installedName(s.id)!==s.id?'<small>Codex: '+installedName(s.id)+'</small>':''}
    </div>
    ${s.indexed?'':`<h3>${t('Example prompt','示例任务')}</h3><p>${s.example}</p>`}
    <small>${note} ${t('Review scripts, requirements and permissions before use.','使用前请核对脚本、依赖和权限。')}</small>
    <div class="tools">
      <button id="detailSave"></button>
      <button id="share">${icon('share')}${t('Copy link','复制链接')}</button>
      <a href="${detailPath(s)}">${t("Full page","详情页")}</a>
      <a href="${language.href}" lang="${zh?'en':'zh-CN'}">${zh?'English':'中文'}</a>
    </div>
    <div id="feedback" role="status"></div>
    <div class="actions"><a class="link" href="${s.url.replace('/tree/','/blob/')}/SKILL.md" target="_blank" rel="noopener">${t('Read','阅读')} SKILL.md ${icon('arrow')}</a>
    ${original?`<a class="read" download href="/work-12.zip">${t('Work pack ZIP','增补包 ZIP')}</a>`:`<a class="read" href="${s.url}"  target="_blank" rel="noopener">${s.kind==='single'?t('Snapshot','快照目录'):t('GitHub folder','GitHub 目录')} ↗</a>`}</div>`);
  refreshBookmark(s);
  $('#path').onclick=()=>copyValue(folder);
  $('#share').onclick=()=>copyValue(directLink(s));
  $('#detailSave').onclick=()=>toggleBookmark(s);
}
$('#export').onclick=()=>{
  const rows=results.map(s=>({
    id:s.id,title:s.title,category:groups[s.group],pack:s.pack,repository:s.repo,
    folder:'skills/'+s.id+'/',skill:directLink(s),page:location.origin+detailPath(s),source:new URL(s.url,location.origin).href.replace('/tree/','/blob/')+'/SKILL.md'
  }));
  const url=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='skill-shelf-'+(onlySaved?'saved-':'results-')+rows.length+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
};

$('#saved').onclick=()=>{onlySaved=!onlySaved;resetPage()};
query.oninput=source.onchange=pack.onchange=resetPage;
window.addEventListener('storage',e=>{
  if(e.key!=='shelf-v1')return;
  try{
    const ids=JSON.parse(e.newValue||'[]');
    if(!Array.isArray(ids))return;
    saved=new Set(ids.map(canonicalID).filter(id=>lookup.has(id)));
    update();
    if(detail)refreshBookmark(detail);
  }catch{}
});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!dialog.open&&document.activeElement!==query&&!e.ctrlKey&&!e.metaKey){e.preventDefault();query.focus()}
});
render();
loadCommunity();
