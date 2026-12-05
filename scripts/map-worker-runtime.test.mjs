import test from 'node:test'
import assert from 'node:assert/strict'
import {Miniflare} from 'miniflare'
import {fileURLToPath} from 'node:url'

test('production-compatible Worker proxies JSONP and rejects redirects without unsupported redirect:error',async()=>{
  const mf=new Miniflare({workers:[{
    name:'app',modules:true,scriptPath:fileURLToPath(new URL('../dist/server/index.js',import.meta.url)),compatibilityDate:'2026-05-15',
    bindings:{AMAP_KEY:'runtime-test-key',AMAP_SECURITY_JS_CODE:'runtime-test-secret'},outboundService:'upstream',
  },{
    name:'upstream',modules:true,compatibilityDate:'2026-05-15',
    script:`export default {fetch(request){const u=new URL(request.url);if(u.searchParams.has('redirect'))return new Response(null,{status:302,headers:{Location:'https://other.example'}});if(u.hostname!=='restapi.amap.com'||u.searchParams.get('jscode')!=='runtime-test-secret')return new Response('bad upstream',{status:400});return new Response('verified({"status":"1"})',{headers:{'Content-Type':'application/json'}})}}`,
  }]})
  try {
    const good=await mf.dispatchFetch('https://site.example/_AMapService/v3/place/text?callback=verified')
    assert.equal(good.status,200)
    assert.equal(good.headers.get('Content-Type'),'application/javascript; charset=utf-8')
    assert.equal(await good.text(),'verified({"status":"1"})')
    const redirect=await mf.dispatchFetch('https://site.example/_AMapService/v3/place/text?redirect=1')
    assert.equal(redirect.status,502)
    assert.equal(redirect.headers.get('Location'),null)
  }finally{await mf.dispose()}
})
