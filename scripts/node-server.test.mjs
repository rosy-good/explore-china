import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import worker from '../dist/server/index.js'
import {createApp} from '../server/app.mjs'

test('Node host serves deep links, assets and APIs without exposing files or accepting cross-origin AI calls',async()=>{
 const root=mkdtempSync(join(tmpdir(),'explore-node-'))
 writeFileSync(join(root,'index.html'),'<html>app</html>');writeFileSync(join(root,'.env.local'),'must-not-be-served')
 const app=createApp({worker,assetsDirectory:root,aiLimit:1})
 app.listen(0,'127.0.0.1');await once(app,'listening')
 const base=`http://127.0.0.1:${app.address().port}`
 try{
  for(const path of ['/','/plans?city=hangzhou','/city/chengdu','/province/sichuan']){const r=await fetch(base+path);assert.equal(r.status,200);assert.equal(await r.text(),'<html>app</html>')}
  for(const path of ['/.env.local','/%2e%2e%2f.env.local','/assets/missing.js'])assert.equal((await fetch(base+path)).status,404)
  assert.equal((await fetch(base+'/healthz')).status,200)
  assert.deepEqual(await (await fetch(base+'/api/ai-plan/config')).json(),{available:false})
  assert.equal((await fetch(base+'/api/ai-plan',{method:'POST',headers:{Origin:'https://other.example','Content-Type':'application/json'},body:'{}'})).status,403)
  assert.equal((await fetch(base+'/api/ai-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,429)
  assert.equal((await fetch(base+'/api/ai-plan',{method:'POST',body:'a'.repeat(16385)})).status,413)
  assert.equal((await fetch(base+'/plans',{method:'HEAD'})).status,200)
 }finally{await new Promise(resolve=>app.close(resolve));rmSync(root,{recursive:true,force:true})}
})
