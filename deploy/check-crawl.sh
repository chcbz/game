#!/usr/bin/env bash
# Test in a dedicated loopback vhost. Never generate synthetic crawler visits in production.
set -euo pipefail
ng=${NGINX_HOME:-/home/isp/apps/nginx}
t=$(mktemp -d)
mkdir "$t/logs"
{
 echo "pid $t/pid; error_log $t/error.log; events {} http { include $ng/conf/mime.types; access_log off;"
 sed -e '/listen 80;/,/return 301 https:.*request_uri;/d' -e '/ssl_certificate/d' -e 's/listen 443 ssl http2;/listen 127.0.0.1:18998;/' -e "s@/home/isp/apps/game-site/current/public@$PWD/dist@" -e "s@/var/log/hugh-games@$t@" deploy/game.chcbz.net.conf | sed '/^server {$/N; /server {\n}/d'
 echo '}'
} > "$t/test.conf"
"$ng/sbin/nginx" -p "$t/" -c "$t/test.conf"
trap '"$ng/sbin/nginx" -p "$t/" -s quit -c "$t/test.conf"' EXIT
node --input-type=module - "$t" <<'JS'
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
const dir=process.argv[2];
const paths=["sitemap.xml","video-sitemap.xml"].flatMap(file=>[...readFileSync("dist/"+file,"utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname));
const visit=async(path,ua,method="GET")=>{
  const r=await fetch("http://127.0.0.1:18998"+path,{method,headers:{"User-Agent":ua,"Referer":"https://example.org/private"},redirect:"manual"});
  await r.arrayBuffer();
};
for(const p of paths) await visit(p+"?private=123","Mozilla/5.0 (compatible; Googlebot/2.1; +https://www.google.com/bot.html)");
await visit("/robots.txt","bingbot/2.0");
await visit("/sitemap.xml?private=x","bingbot/2.0");
await visit("/video-sitemap.xml?private=x","bingbot/2.0");
await visit("/pause/zh.mp4","Googlebot");
await visit("/pause-at-10/private/","Googlebot");
await visit("/zh/visual-memory-test/513/","Googlebot");
await visit("/choice-reaction-time-test/index.html","Googlebot");
await visit("/zh/","Baiduspider");
await visit("/zh/","DuckDuckBot");
await visit("/zh/","YandexBot");
await visit("/","Mozilla/5.0");
await visit("/","NotGooglebot");
await visit("/play/secret/","Googlebot");
await visit("/","Googlebot","HEAD");
await visit("/","Googlebot","POST");
await visit("/arena.js","Googlebot");
const visitCount=async(slug)=>fetch("http://127.0.0.1:18998/_counts/zh/"+slug+"/invite/view/none/none",{method:"POST",headers:{Origin:"https://game.chcbz.net"}});
assert.equal((await visitCount("10-second-challenge")).status,204);
assert.notEqual((await visitCount("not-published")).status,204);
assert.match(readFileSync(dir+"/counts.log","utf8").trim(),/^\d{4}-\d\d-\d\d \/_counts\/zh\/10-second-challenge\/invite\/view\/none\/none$/);
assert.equal((await visitCount("pause-at-10")).status,204);
for (const slug of ["2-player-rhythm-game","visual-memory-test","choice-reaction-time-test","5-second-memory-challenge"]) {
  assert.equal((await visitCount(slug)).status,204);
}
const coop = "http://127.0.0.1:18998/_counts/en/2-player-rhythm-game/invite/start/coop/none";
const options = {method:"POST",headers:{Origin:"https://game.chcbz.net"}};
assert.equal((await fetch(coop+"?ignored=1",options)).status,204);
assert.equal((await fetch(coop,{method:"POST"})).status,403);
assert.notEqual((await fetch(coop+"/12",options)).status,204);
const records = readFileSync(dir+"/counts.log","utf8").trim().split("\n");
assert.equal(records.length,7);
assert.ok(records.at(-1).endsWith(" /_counts/en/2-player-rhythm-game/invite/start/coop/none"));
const traffic=execFileSync(process.execPath,["counts-report.js",dir,"--sources"],{encoding:"utf8"});
assert.deepEqual(traffic.trim().split("\n"),["source,view,setup,start,complete,rematch,share","invite,6,0,1,0,0,0"]);
const log=readFileSync(dir+"/crawl.log","utf8").trim().split("\n");
assert.deepEqual(reportPaths(),paths.slice().sort(),"Missing or unexpected public crawler routes");
function reportPaths(){return log.filter(s=>s.includes(" google ")).map(s=>s.split(" ").at(-1)).sort()}
assert.equal(log.length,paths.length+6);
for(const line of log)assert.match(line,/^\d{4}-\d\d-\d\d (google|bing|baidu|duckduckgo|yandex) 200 \/[a-z0-9.\/-]*$/);
const report=JSON.parse(execFileSync(process.execPath,["crawl-report.js",dir])).unverifiedCrawlerClaims;
assert.equal(report.google.pagesFetched,paths.length);
assert.equal(report.bing.sitemap,true);
assert.equal(report.bing.videoSitemap,true);
assert.equal(report.google.videoSitemap,false);
assert.equal(report.bing.robots,true);
assert.equal(report.bing.pagesFetched,0);
assert.equal(Object.keys(report).length,5);
console.log("Crawler log: all sitemap paths, five categories, query stripping and exclusions passed");
JS
if [[ ${CHECK_WIDGET:-0} == 1 ]]; then
  BASE=http://127.0.0.1:18998 node check-widget.cjs
fi
