import test from 'node:test'
import assert from 'node:assert/strict'
import {serveApplication} from '../worker/index.js'
const assetBinding=files=>({fetch:async request=>{
 const path=new URL(request.url).pathname
 return files[path]!==undefined?new Response(files[path],{headers:{'Content-Type':path.endsWith('.html')?'text/html':path.endsWith('.js')?'text/javascript':'image/jpeg'}}):new Response('missing',{status:404})
}})

test('canonical directory indexes serve deep links when index.html redirects',async()=>{
 for(const root of ['/','/client/']){
  const assets={fetch:async request=>{
   const path=new URL(request.url).pathname
   if(path===root)return new Response('<html>canonical app</html>',{headers:{'Content-Type':'text/html'}})
   if(path===root+'index.html')return Response.redirect('https://site.example'+root,308)
   return new Response('missing',{status:404})
  }}
  const response=await serveApplication(new Request('https://site.example/plans?city=hangzhou'),assets)
  assert.equal(response.status,200);assert.equal(await response.text(),'<html>canonical app</html>')
 }
})
test('direct React routes and refreshes serve the app entry from a client-root asset binding',async()=>{
 const assets=assetBinding({'/index.html':'<html>app</html>','/assets/main.js':'script'})
 for(const path of ['/','/explore','/plans?city=hangzhou','/city/urumqi','/province/sichuan','/attraction/hangzhou-xihu']){
  const response=await serveApplication(new Request('https://site.example'+path),assets)
  assert.equal(response.status,200,path);assert.equal(await response.text(),'<html>app</html>')
 }
 assert.equal(await (await serveApplication(new Request('https://site.example/assets/main.js'),assets)).text(),'script')
})
test('archive-root bindings resolve client assets and app routes without HTML for missing files',async()=>{
 const assets=assetBinding({'/client/index.html':'<html>app</html>','/client/assets/main.js':'script','/client/images/test.jpg':'photo'})
 for(const [path,expected] of [['/plans','<html>app</html>'],['/assets/main.js','script'],['/images/test.jpg','photo']])assert.equal(await (await serveApplication(new Request('https://site.example'+path),assets)).text(),expected)
 for(const path of ['/images/missing.jpg','/assets/missing.js','/api/unknown','/unrecognized'])assert.equal((await serveApplication(new Request('https://site.example'+path),assets)).status,404)
 assert.equal((await serveApplication(new Request('https://site.example/plans',{method:'POST'}),assets)).status,404)
})
