// Static, dependency-free server for the built local world. Nothing outside dist is served.
import {createServer} from 'node:http'
import {createReadStream,statSync,realpathSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {fileURLToPath} from 'node:url'
import {resolve,relative,extname} from 'node:path'
const site=fileURLToPath(new URL('../dist/',import.meta.url))
const expose=process.argv.includes('--lan')
const port=Number(process.env.PORT||4178)
const types={html:'text/html',js:'text/javascript',css:'text/css',txt:'text/plain; charset=utf-8',png:'image/png',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',json:'application/json',glb:'model/gltf-binary'}
try{statSync(resolve(site,'index.html'))}catch{console.error('Missing local build. Run npm run build first.');process.exit(1)}
const server=createServer((req,res)=>{
 const reject=(code)=>{res.writeHead(code,{'Content-Type':'text/plain'});res.end(String(code))}
 if(req.method!=='GET'&&req.method!=='HEAD')return reject(405)
 let file,st
 try{
  const page=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  file=realpathSync(resolve(site,page==='/'?'index.html':'.'+page))
  if(relative(site,file).startsWith('..'))return reject(403)
  st=statSync(file)
  if(!st.isFile())return reject(404)
 }catch{return reject(404)}
 const type=types[extname(file).slice(1)]||'application/octet-stream'
 let encoding=''
 if(/\.(js|css|glb|json|html)$/.test(file)){
  res.setHeader('Vary','Accept-Encoding')
  if((req.headers['accept-encoding']||'').split(',').some(s=>/^gzip(?:\s*;\s*q=(?=1|0?\.\d*[1-9])[.\d]+)?$/i.test(s.trim()))){
   try{
    const zip=realpathSync(file+'.gz')
    const info=statSync(zip)
    if(!relative(site,zip).startsWith('..')&&info.isFile()&&info.mtimeMs>=st.mtimeMs){
     file=zip;st=info;encoding='gzip'
     res.setHeader('Content-Encoding',encoding)
    }
   }catch{} // Serving the original file is always safe.
  }
 }
 const tag='"'+st.size+'-'+Math.trunc(st.mtimeMs)+encoding+'"'
 res.setHeader('ETag',tag)
 res.setHeader('Cache-Control','no-cache')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
 if(req.headers['if-none-match']===tag){res.writeHead(304);res.end();return}
 res.writeHead(200,{'Content-Type':type,'Content-Length':st.size})
 if(req.method==='HEAD'){res.end();return}
 const stream=createReadStream(file)
 stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
})
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port '+port+' is already in use. Choose another with PORT=4179 npm start.':e.message);process.exitCode=1})
server.listen(port,expose?'0.0.0.0':'127.0.0.1',()=>{
 console.log('Brooklyn · http://127.0.0.1:'+port+'/')
 if(expose)for(const items of Object.values(networkInterfaces()))for(const a of items??[])if(a.family==='IPv4'&&!a.internal)console.log('LAN · http://'+a.address+':'+port+'/')
})
