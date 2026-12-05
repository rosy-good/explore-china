import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat,realpath} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {Readable} from 'node:stream'

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.geojson':'application/geo+json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2'}
const missing=()=>new Response('Not found',{status:404})
export function fileAssets(directory){
 const root=resolve(directory)
 return {async fetch(request){
  if(!['GET','HEAD'].includes(request.method))return missing()
  let path;try{path=decodeURIComponent(new URL(request.url).pathname)}catch{return missing()}
  if(path.includes('\\')||path.includes('\0')||path.split('/').some(p=>p.startsWith('.')))return missing()
  const candidate=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''))
  if(candidate!==root&&!candidate.startsWith(root+sep))return missing()
  try{
   const canonical=await realpath(candidate)
   if(!canonical.startsWith((await realpath(root))+sep))return missing()
   const info=await stat(canonical);if(!info.isFile())return missing()
   return new Response(request.method==='HEAD'?null:Readable.toWeb(createReadStream(canonical)),{headers:{'Content-Type':types[extname(canonical)]??'application/octet-stream','Content-Length':String(info.size),'X-Content-Type-Options':'nosniff','Cache-Control':extname(canonical)==='.html'?'no-cache':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'public, max-age=3600'}})
  }catch{return missing()}
 }}
}

export function createApp({worker,assetsDirectory,env={},aiLimit=30}){
 const assets=fileAssets(assetsDirectory)
 // A bounded single-process allowance for the public deployment demo.
 let aiWindow=Date.now(),aiCalls=0
 return createServer(async(req,res)=>{
  const abort=new AbortController()
  req.once('aborted',()=>abort.abort());res.once('close',()=>{if(!res.writableEnded)abort.abort()})
  try{
   const protocol=String(req.headers['x-forwarded-proto']??'').split(',')[0].trim()==='https'?'https':'http'
   const origin=env.PUBLIC_ORIGIN||`${protocol}://${req.headers.host}`
   const url=new URL(req.url,origin)
   if(url.origin!==new URL(origin).origin){res.writeHead(400);res.end();return}
   if(url.pathname==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});res.end('{"ok":true}');return}
   const headers=new Headers()
   for(const [key,value] of Object.entries(req.headers))if(value!==undefined&&!['host','connection','transfer-encoding'].includes(key))headers.set(key,Array.isArray(value)?value.join(','):value)
   const chunks=[];let bytes=0
   for await(const chunk of req){bytes+=chunk.length;if(bytes>16_384){res.writeHead(413,{'Content-Type':'application/json'});res.end('{"error":"request_too_large"}');return}chunks.push(chunk)}
   if(url.pathname==='/api/ai-plan'&&req.method==='POST'){
    if(Date.now()-aiWindow>=3600_000){aiWindow=Date.now();aiCalls=0}
    if(aiCalls>=aiLimit){res.writeHead(429,{'Content-Type':'application/json','Retry-After':'3600'});res.end(JSON.stringify({error:'ai_demo_limit',message:'当前演示的 AI 请求较多，请稍后再试，或使用按位置规划。'}));return}
    aiCalls++
   }
   const request=new Request(url,{method:req.method,headers,signal:abort.signal,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})})
   const response=await worker.fetch(request,{...env,ASSETS:assets})
   res.writeHead(response.status,Object.fromEntries(response.headers))
   if(!response.body||req.method==='HEAD'){res.end();return}
   Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res)
  }catch{
   if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'})
   res.end('{"error":"server_error"}')
  }
 })
}
