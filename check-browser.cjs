// PLAYWRIGHT_PATH=/path/to/playwright CHROME=/path/to/chromium node check-browser.cjs
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const base=process.env.BASE || 'https://skill.chcbz.net/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage();
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  for(const lang of ['','zh/']){
   await p.goto(base+lang);
   await p.locator('#status').waitFor({state:'hidden'});
   const count=async n=>assert.equal(parseInt(await p.textContent('#count')),n);
   await count(5012);
   assert.equal(await p.locator('#pack option').count(),18);
   await p.selectOption('#pack','core');await count(132);
   await p.selectOption('#pack','');
   await p.selectOption('#source','source');await count(1202);
   await p.selectOption('#source','single');await count(3678);
   await p.locator('h3 button').first().click();
   assert.match(await p.getAttribute('article a[href$="SKILL.md"]','href'),/claude-skill-registry-data\/blob\/[a-f0-9]{40}\/.+\/SKILL.md$/);
   await p.click('#close');
   await p.selectOption('#source','');
   assert.equal(await p.evaluate(async()=>{
     const inventory=await (await fetch('/inventory.json')).json();
     const byId=new Map(skills.map(s=>[s.id,s]));
     return inventory.filter(item=>{
       const data=byId.get(item.id);
       return data&&data.pack===item.pack&&item.category===data.group&&decodeURI(item.url)===decodeURI(data.url.replace('/tree/','/blob/')+'/SKILL.md');
     }).length;
   }),5000);
   assert.equal(await p.locator('#grid .card').count(),24);
   assert.equal(await p.locator('#page option').count(),209);
   assert.equal(await p.locator('#categories button').count(),24);
   const totals=await p.locator('#categories span').allTextContents();
   assert.equal(totals.slice(1).reduce((n,c)=>n+Number(c),0),5012);
   for(const width of [1280,1160,768,390,320]){
    await p.setViewportSize({width,height:850});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang+width);
   }
   if(lang){
    await p.click('#saved');await count(1);
    await p.click('.save');await count(0);
    await p.click('.reset');
   }
   await p.selectOption('#page','209');
   assert.equal(await p.locator('.card').count(),20);
   await p.click('#prev');assert.equal(await p.inputValue('#page'),'208');
   await p.click('#next');assert.equal(await p.inputValue('#page'),'209');
   await p.selectOption('#source','picks');await count(120);
   await p.selectOption('#source','index');await count(4880);
   await p.click('#expand');
   await p.locator('#categories button').last().click();
   await count(Number(await p.locator('#categories span').last().textContent()));
   await p.locator('#categories button').first().click();
   await p.fill('#query',lang?'data analysis':'数据分析');
   assert(await p.locator('.card').count()>0);
   await p.locator('.card h3 button').first().click();
   assert.match(await p.getAttribute('article a[href$="SKILL.md"]','href'),/github\.com\/.+\/blob\/[a-f0-9]{40}\/(?:.+\/)?SKILL.md$/);
   await p.click('#close');
   if(!lang)await p.locator('.card .save').first().click();
   await p.fill('#query','');await p.selectOption('#source','ComposioHQ');await count(7);
   console.log(lang||'en','passed');
  }
  // Filters can be shared via fragments; neither the card link nor the
  // exported skill URLs include the search text or the saved-only flag.
  await p.setViewportSize({width:390,height:844});
  const ready=()=>p.locator('#status').waitFor({state:'hidden'});
  const exported=async()=>{
   const [file]=await Promise.all([p.waitForEvent('download'),p.click('#export')]);
   return JSON.parse(await require('node:fs/promises').readFile(await file.path(),'utf8'));
  };
  await p.goto(base+'#source=picks&pack=core&page=2');
  await ready();
  assert.equal(await p.inputValue('#page'),'2');
  const first=await p.locator('.card small').first().textContent();
  const rows=await exported();
  assert.equal(rows.length,120);
  assert.equal(rows[24].id,first);
  assert(rows.every(r=>r.pack==='core'&&r.skill===base+'#skill='+r.id));
  await p.click('.language');
  await ready();
  assert.equal(await p.inputValue('#source'),'picks');
  assert.equal(await p.inputValue('#pack'),'core');
  assert.equal(await p.inputValue('#page'),'2');
  assert.equal(await p.locator('.card small').first().textContent(),first);
  await p.click('#clear');
  await p.fill('#query','ＰＤＦ');
  assert.equal(await p.locator('.card small').first().textContent(),'pdf');
  await p.locator('.card h3 button').first().click();
  assert(p.url().endsWith('&skill=pdf'));
  await p.goBack();
  await p.locator('dialog').waitFor({state:'hidden'});
  assert.equal(await p.inputValue('#query'),'ＰＤＦ');
  await p.goForward();
  await p.locator('#share').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('dialog').waitFor({state:'hidden'});
  await p.goto(base+'#skill=pdf');
  await ready();
  assert.match(await p.textContent('#path'),/skills\/pdf\//);
  await p.click('.tools a[lang]');
  await ready();
  await p.locator('#share').waitFor();
  assert(p.url().endsWith('/zh/#skill=pdf'));
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
    writeText:async text=>{window.copied=text}
  }}));
  await p.click('#share');
  assert.equal(await p.evaluate(()=>window.copied),base+'zh/#skill=pdf');
  await p.click('#path');
  assert.equal(await p.evaluate(()=>window.copied),'skills/pdf/');
  await p.click('#detailSave');
  await p.click('#close');
  await p.click('#saved');
  assert.deepEqual((await exported()).map(r=>r.id),['pdf']);
  await p.click('#clear');
  await p.fill('#query','no-such-skill-12345678');
  assert(await p.isDisabled('#export'));
  await p.click('#clear');
  await p.goto(base+'#skill=not-a-real-id&category=900&page=-1&pack=bad');
  await ready();
  assert.equal(await p.inputValue('#page'),'1');
  assert.equal(await p.textContent('#count'),'5012');
  assert(!await p.locator('dialog').isVisible());
  console.log('Share, bookmarks, search ranking, export and history passed');
  await p.click('.edition a[href$="work-12"]');
  await p.waitForFunction(()=>document.querySelector('#count').textContent==='12');
  await p.locator('h3 button').first().click();
  assert.equal(await p.getAttribute('article a[download]','href'),'/work-12.zip');
  await p.click('.tools a[href*="/skills/"]');
  assert.equal(await p.getAttribute('link[rel=canonical]','href'),'https://skill.chcbz.net/skills/decision-reversal-log/');
  await p.click('.language');
  assert.match(await p.textContent('h1'),/决策变更追踪/);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('.trail a:last-child');
  assert(await p.locator('.listing a').count()>10);
  console.log('Work pack and static pages passed');
  await p.route('**/community.json*',route=>route.abort());
  await p.goto(base);
  await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('unavailable'));
  assert.equal(await p.textContent('#count'),'132');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
