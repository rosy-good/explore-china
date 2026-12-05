import test from 'node:test'
import assert from 'node:assert/strict'
import { mapService } from '../worker/index.js'
import { choosePoi, reviewedPoi, reviewedPoiIds } from '../src/lib/map-poi.mjs'

const env = { AMAP_KEY:'test-key', AMAP_SECURITY_JS_CODE:'server-secret' }
const request = path => new Request(`https://example.com${path}`)
test('地图配置只返回公开JS Key，不返回安全密钥', async () => {
  const response = await mapService(request('/api/map-config'),env)
  assert.deepEqual(await response.json(), {key:'test-key',serviceHost:'https://example.com/_AMapService'})
  assert.equal(response.headers.get('Cache-Control'),'no-store')
})
test('高德代理固定上游与本应用凭据，不透传调用方的密钥',async()=>{
  const r=await mapService(request('/_AMapService/v3/place/text?key=foreign&jscode=foreign&keywords=西湖'),env,async(url,init)=>{
    assert.equal(url.origin,'https://restapi.amap.com')
    assert.equal(url.searchParams.get('key'),'test-key')
    assert.equal(url.searchParams.get('jscode'),'server-secret')
    assert.equal(init.redirect,'manual')
    assert.equal(init.headers.Referer,'https://example.com/')
    return Response.json({status:'1',pois:[]})
  })
  assert.equal(r.status,200)
  assert.ok(!(await r.text()).includes('server-secret'))
})
test('地图代理拒绝跨站、写入、任意路径与不安全JSONP，异常不暴露配置',async()=>{
  assert.equal((await mapService(new Request('https://example.com/api/map-config',{headers:{Origin:'https://other.com'}}),env)).status,403)
  assert.equal((await mapService(new Request('https://example.com/api/map-config',{method:'POST'}),env)).status,405)
  assert.equal((await mapService(request('/_AMapService/anything'),env)).status,404)
  assert.equal((await mapService(request('/_AMapService/v3/place/text?callback=alert(1)'),env)).status,400)
  assert.equal((await mapService(request('/api/map-config'),{})).status,503)
  const r=await mapService(request('/_AMapService/v3/place/text'),env,async()=>{throw new Error('server-secret')})
  assert.equal(r.status,502);assert.ok(!(await r.text()).includes('server-secret'))
})
test('高德JSONP规范化脚本类型，与nosniff兼容并保留回调内容',async()=>{
  const r=await mapService(request('/_AMapService/v3/config/district?callback=jsonp_123_'),env,async()=>new Response('jsonp_123_({"status":"1"})',{headers:{'Content-Type':'application/json'}}))
  assert.equal(r.headers.get('Content-Type'),'application/javascript; charset=utf-8')
  assert.equal(await r.text(),'jsonp_123_({"status":"1"})')
})
const poi=(name,adcode='330106',lng=120.14,lat=30.25)=>({id:name,name,adcode,location:{lng,lat}})
test('上游重定向不跟随且不返回含凭据的Location',async()=>{
  let calls=0
  const result=await mapService(request('/_AMapService/v3/place/text'),env,async()=>{calls++;return new Response(null,{status:302,headers:{Location:'https://other.example/?jscode=server-secret'}})})
  assert.equal(calls,1);assert.equal(result.status,502)
  assert.equal(result.headers.get('Location'),null)
  assert.ok(!(await result.text()).includes('server-secret'))
})
test('景点匹配排除同名外省地点、地铁站、停车场及歧义分馆',()=>{
  const a={id:'hangzhou-lingyinsi',name:'灵隐寺'}
  assert.equal(choosePoi([poi('灵隐寺地铁站'),poi('灵隐寺停车场'),poi('灵隐寺','110101')],a,'330000'),null)
  assert.equal(choosePoi([poi('灵隐寺')],a,'330000')?.name,'灵隐寺')
  assert.equal(choosePoi([poi('灵隐寺'),poi('灵隐寺')],a,'330000'),null)
  assert.equal(choosePoi([poi('灵隐寺','330106',0,0)],a,'330000'),null)
})
test('同一地标旧称可匹配，但不会接受不相关的相似名字',()=>{
  assert.equal(choosePoi([poi('西安博物院','610103',108.94,34.23)],{id:'xian-xiaoyanta',name:'小雁塔及西安博物院'},'610000')?.name,'西安博物院')
  assert.equal(choosePoi([poi('西湖大酒店')],{id:'hangzhou-xihu',name:'西湖'},'330000'),null)
})
test('两字地标可精确匹配，同名道路与景区使用景区，分馆歧义仍不猜测',()=>{
  const a={id:'hangzhou-xihu',name:'西湖'}
  assert.equal(choosePoi([poi('西湖')],a,'330000')?.name,'西湖')
  const path={...poi('云栖竹径'),type:'地名地址信息;交通地名;道路名'}
  const scenic={...poi('云栖竹径'),id:'scenic',type:'风景名胜;风景名胜;风景名胜'}
  assert.equal(choosePoi([path,scenic],{id:'hangzhou-yunqi',name:'云栖竹径'},'330000')?.id,'scenic')
  assert.equal(choosePoi([scenic,{...scenic,id:'branch'}],{id:'hangzhou-yunqi',name:'云栖竹径'},'330000'),null)
})

test('已核对的杭州POI仅按唯一ID解析，不接受其他分馆或越界坐标',()=>{
 assert.equal(Object.keys(reviewedPoiIds).length,8)
 const p={...poi('杭州西湖风景名胜区'),id:reviewedPoiIds['hangzhou-xihu']}
 assert.equal(reviewedPoi([p],p.id,'330000')?.id,p.id)
 assert.equal(reviewedPoi([p],'wrong-id','330000'),null)
 assert.equal(reviewedPoi([{...p,location:{lng:0,lat:0}}],p.id,'330000'),null)
})
