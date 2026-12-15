// Simulate the isolated frame locally. No Google requests or real measurements.
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = path => fs.readFileSync(__dirname + '/' + path, 'utf8');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME});
  try {
    for (const lang of ['en', 'zh-CN']) {
      const page = await browser.newPage({viewport:{width:375,height:800}});
      const url = 'https://skill.chcbz.net/' + (lang === 'en' ? '' : 'zh/');
      let tags = 0;
      await page.route('**/*', route => {
        const {origin, pathname} = new URL(route.request().url());
        if (origin === 'https://www.googletagmanager.com') tags++;
        if (origin === 'https://metrics.chcbz.net' && pathname === '/skill/frame.html')
          return route.fulfill({contentType:'text/html',body:read('metrics/frame.html')});
        if (origin === 'https://metrics.chcbz.net' && pathname === '/skill/frame.js')
          return route.fulfill({contentType:'application/javascript',body:read('metrics/frame.js')
            .replace(/const id = '[^']*';/, "const id = 'G-TEST000000';")});
        if (origin === 'https://skill.chcbz.net' && pathname === new URL(url).pathname)
          return route.fulfill({contentType:'text/html',body:read('public'+pathname+'index.html')});
        return route.abort();
      });
      await page.goto(url+'?private=1#q=secret&saved=1');
      await page.addScriptTag({content:read('public/analytics.js')});
      const toggle = page.locator('footer input');
      assert.equal(await toggle.isChecked(),false);
      assert.equal(page.frames().length,1);
      await toggle.check();
      const frame = page.frameLocator('iframe').locator('html');
      await frame.waitFor({state:'attached', timeout:5000});
      await page.frame({url:'https://metrics.chcbz.net/skill/frame.html'})
        .waitForFunction(() => window.dataLayer?.length === 4, null, {timeout:5000});
      const events = await frame.evaluate(() => window.dataLayer.map(item => [...item]));
      assert.deepEqual(events.slice(0,3).map(e=>e[0]), ['set','js','config']);
      assert.equal(events[0][1].page_location,url);
      assert.equal(events[2][2].page_location,url);
      assert.equal(events[2][2].send_page_view,false);
      assert.deepEqual(events.slice(3).map(e => e[1]),['page_view']);
      assert.doesNotMatch(JSON.stringify(events),/secret|private|saved/);
      await toggle.uncheck();
      assert.equal(page.frames().length,1);
      assert.equal(tags,1);
      await page.close();
      console.log(lang,'OK');
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
