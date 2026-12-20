// Check the files a fresh checkout would contain, even before the first commit.
import {execFileSync} from 'node:child_process'
import {readFileSync,statSync} from 'node:fs'
import {dirname,resolve,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const files=(...args)=>execFileSync('git',['ls-files','-z',...args,'--','.'],{encoding:'utf8'}).split('\0').filter(Boolean)
const tracked=files('--cached'),candidate=new Set([...tracked,...files('--others','--exclude-standard')])
const heroes=new Set([...readFileSync('README.md','utf8').matchAll(/\]\((evidence\/final-[\w-]+\.jpg)\)/g)].map(m=>m[1]))
const places=new Set([...readFileSync('docs/PLACES.md','utf8').matchAll(/\]\((?:https:\/\/brooklyn-explorer-3bhkj\.vercel\.app|http:\/\/127\.0\.0\.1:4178)\/#([\w-]+)\)/g)].map(m=>m[1]))
assert.equal(places.size,53,'The launch guide must include all 53 public viewpoints')
assert(heroes.size>0,'Keep the README captures in Git')
const errors=[]
const hosted=JSON.parse(readFileSync('vercel.json','utf8')).headers
const policy=hosted.find(group=>group.source==='/(.*)').headers.find(h=>h.key==='Content-Security-Policy').value
assert.match(policy,/(?:^|;\s*)media-src\s+'self'\s+blob:(?:;|$)/,'Allow local movie previews in the hosted photo roll')
assert(readFileSync('scripts/serve.mjs','utf8').includes(policy),'Local and hosted content policies must match')
let links=0,largest=0,viewLinks=0
for(const name of candidate){
 const size=statSync(name).size
 largest=Math.max(largest,size)
 if(size>100*1024**2)errors.push(name+' exceeds 100 MiB')
 const generated=/^(Brooklyn-tour\.mp4$|output\/(?:pdf|release)\/|dist\/|cache\/|tmp\/)/.test(name)
 if(generated||name.startsWith('evidence/')&&!heroes.has(name))errors.push(name+' is generated output')
 if(!name.endsWith('.md'))continue
 const content=readFileSync(name,'utf8').replace(/\x60{3}[\s\S]*?\x60{3}/g,'')
 for(const [,url] of content.matchAll(/\]\(([^)\n]*)\)/g)){
  const viewer=url.match(/^https?:\/\/(?:127\.0\.0\.1:\d+|localhost:\d+|brooklyn-explorer-3bhkj\.vercel\.app)\/#(.*)$/)
  if(viewer){
   if(!places.has(viewer[1]))errors.push(name+' → '+url+' (unknown viewpoint)')
   viewLinks++
   continue
  }
  if(/^(?:[a-zA-Z][\w+.-]*:|\/\/)/.test(url))continue
  const [raw,fragment]=url.split('#')
  const path=raw?relative('.',resolve(dirname(name),decodeURIComponent(raw))):name
  if(!candidate.has(path)&&![...candidate].some(file=>file.startsWith(path+'/')))errors.push(name+' → '+url)
  else if(fragment&&path.endsWith('.md')){
   const ids=[...readFileSync(path,'utf8').matchAll(/^#+\s+(.+)$/gm)].map(([,s])=>s.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replace(/ /g,'-'))
   if(!ids.includes(decodeURIComponent(fragment)))errors.push(name+' → '+url+' (section)')
  }
  links++
 }
}
assert(candidate.has('README.md')&&candidate.has('LICENSE')&&candidate.has('DATA-LICENSES.md'))
assert.deepEqual(errors,[])
console.log({tracked:tracked.length,candidate:candidate.size,largestBytes:largest,localLinks:links,viewLinks,heroes:heroes.size})
