// Run after npm run build, with npm start in another terminal. Use --soak and
// --measure to include the two long passes. Avoid other GPU work for timings.
import {spawnSync} from 'node:child_process'
import {writeFileSync,mkdirSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const env={...process.env,APP:process.env.APP||'http://127.0.0.1:4178'}
const args=process.argv.slice(2)
const matrix=[
 'tests/geometry.mjs --dist --report','tests/playback.mjs --browser','tests/playback.mjs --browser wk phone','tests/lowrise.mjs check',
 'tests/wburgGround.mjs','tests/wburgGround.mjs phone','tests/wburg-survey.mjs','tests/wburg-survey.mjs phone',
 'tests/wallabout.mjs','tests/domino.mjs','tests/bedford.mjs','tests/dominoViews.mjs',
 ...['wallaboutScene','williamsburgBridge','bedfordScene'].flatMap(s=>['',' wk'].map(x=>'tests/'+s+'.mjs'+x)),
 ...['williamsburg','trace','flyovers','smoke','landing','decks','identify','daylight','placeLinks'].flatMap(s=>['',' wk phone'].map(x=>'tests/'+s+'.mjs'+x)),
 ...['quaywalk','touch','rotation','notebook','recovery','reflections','images','fleet','boundary','shore','ride','lastLight'].flatMap(s=>['',' wk'].map(x=>'tests/'+s+'.mjs'+x)),
 'tests/lock.mjs','tests/traffic-audit.mjs','tests/buses-audit.mjs','tests/buses-audit.mjs wk',
 'tests/ferry-browser.mjs','tests/ferry-browser.mjs wk','tests/ferry-browser.mjs wk wide',
 'tests/concord-audit.mjs',
 ...['streetLife','train','nightMaterials','doorways','fieldNotes','photography','weather','history'].flatMap(s=>['',' wk'].map(x=>'tests/'+s+'.mjs'+x)),
 'tests/neighborhoods.mjs','tests/photography.mjs fallback',
 ...(args.includes('--soak')?['tests/soak.mjs full','tests/soak.mjs full wk phone']:[]),
 ...(args.includes('--measure')?['tests/perf.mjs full name=perf-final','tests/perf.mjs full wide name=perf-wide-final','tests/perf.mjs full wk phone name=perf-touch-final',
   'tests/perf.mjs full minute=1110 name=perf-night-final','tests/perf.mjs full wk phone minute=1110 name=perf-night-touch-final',
   'tests/traverse.mjs','tests/traverse.mjs wk phone']:[])
]
const pattern=args.find(a=>a.startsWith('match='))
const tasks=matrix.filter(s=>!pattern||new RegExp(pattern.slice(6)).test(s))
if(!tasks.length)throw Error('Nothing selected')
if(args.includes('--list')){
 console.log(JSON.stringify(tasks))
 process.exit(0)
}
mkdirSync('evidence/logs',{recursive:true})
const record={node:process.version,bundle:readdirSync('dist/assets').filter(a=>a.endsWith('.js')),checks:[]}
const log='evidence/logs/release'+(pattern?'-selected':'')+'.json'
for(const cmd of tasks){
 const t=Date.now()
 console.log(cmd)
 const r=spawnSync(process.execPath,cmd.split(' '),{env,encoding:'utf8',timeout:900000,maxBuffer:1024*1024*8})
 const elapsedMs=Date.now()-t,ok=r.status===0
 record.checks.push({cmd,ok,elapsedMs})
 writeFileSync(log,JSON.stringify(record,null,2)+'\n')
 if(!ok)console.error(r.error?.message||'',r.stdout.slice(-800),r.stderr.slice(-2100))
 console.log(ok?'PASS':'FAIL',elapsedMs)
}
const bad=record.checks.filter(c=>!c.ok)
console.log(record.checks.length-bad.length,'passed,',bad.length,'failed')
if(bad.length){console.log(bad.map(x=>x.cmd));process.exitCode=1}
