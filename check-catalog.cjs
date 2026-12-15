// node check-catalog.cjs — no remote tools or skill scripts executed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/public/'+file,'utf8');
const curated=vm.runInNewContext(read('catalog.js')+';catalog');
const community=JSON.parse(read('community.json'));
const rows=JSON.parse(read('inventory.json'));
const inventory=new Map(rows.map(r=>[r.id,r]));
const ids=new Set(), paths=new Set(), blobs=new Set(), packs=new Set(), groups=new Set();
function check(id,g,type,url,pack){
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)&&id.length<=64&&!ids.has(id),id);
  assert(Number.isInteger(g)&&g>=1&&g<=23,id);
  assert(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/[a-f0-9]{40}\/(?:.+\/)?SKILL\.md$/.test(url)&&!paths.has(url),url);
  const item=inventory.get(id);
  assert.equal(item?.url,url);
  assert.equal(item.category,g);
  assert.equal(item.type,type);
  assert.equal(item.pack,pack);
  assert(item.files>0&&/^[0-9a-f]{40}$/.test(item.blob)&&!blobs.has(item.blob),id);
  ids.add(id);paths.add(url);packs.add(pack);groups.add(g);blobs.add(item.blob);
}
for(const [g,author,id,en,cn,icon,path] of curated){
  assert(en.length===3&&cn.length===3&&cn.every(s=>/\p{Script=Han}/u.test(s)),id);
  for(const s of [author,...en,...cn])assert(s.trim()&&!/[<>]/.test(s),id);
  check(id,g,'pick','https://github.com/'+path.replace('/tree/','/blob/')+'/SKILL.md','core');
}
for(const [g,id,en,cn,repo,rev,path,kind,pack] of community){
  assert(/^[\w.-]+\/[\w.-]+$/.test(repo)&&!repo.includes('..')&&!path.includes('..'),id);
  assert(en.trim()&&/\p{Script=Han}/u.test(cn)&&!/[<>]/.test(en+cn),id);
  assert(['single','source'].includes(kind),id);
  const origin=kind==='single'?'majiayu000/claude-skill-registry-data':repo;
  const dir=path?'/'+path.split('/').map(s=>encodeURIComponent(s).replaceAll('(','%28').replaceAll(')','%29')).join('/'):'';
  check(id,g,kind,'https://github.com/'+origin+'/blob/'+rev+dir+'/SKILL.md',pack);
}
assert.equal(curated.length,120);
assert.equal(community.length,4880);
assert.equal(rows.length,5000);
assert.equal(ids.size,5000);
assert.equal(groups.size,23);
assert.equal(packs.size,16);
console.log(ids.size,'unique skills and Git blobs;',groups.size,'categories;',packs.size,'packs');
