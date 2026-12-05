import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createPlan, moveStop, parsePlans, emptyDay } from '../src/lib/plan.ts'
import { restoreCityView } from '../src/lib/city-state.ts'
const read = file => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'))
const cities = read('cities.json')
const attractions = ['chengdu','chongqing','beijing','xian','hangzhou'].flatMap(c => read(`attractions/${c}.json`)).concat(read('basic-cities.json'))
const cityIds = cities.map(c => c.id)
const attractionCities = new Map(attractions.map(a => [a.id, a.cityId]))

test('34 城均有实际简介，五城各 8 条简介和分散的示意位置，稳定关系完整', () => {
  assert.equal(cities.length, 34)
  for (const city of cities) assert.ok(city.intro.length > 20 && !/待补充/.test(city.intro))
  assert.equal(attractions.length, 151)
  assert.equal(new Set(attractions.map(a => a.id)).size, 151)
  for (const id of ['chengdu','chongqing','beijing','xian','hangzhou']) {
    const list = attractions.filter(a => a.cityId === id)
    assert.equal(list.length, 8)
    assert.equal(new Set(list.map(a => `${a.mapPosition.x},${a.mapPosition.y}`)).size, 8)
    assert.ok(list.every(a => a.summary.length > 10 && !/待补充/.test(a.summary)))
  }
})
test('生成草稿按天分配、不重复景点、尊重 1–14 天边界', () => {
  const p = createPlan('chengdu', '成都', ['a','b','a','c','d','e'], 3)
  assert.deepEqual(p.days.map(d => d.stops.map(s => s.attractionId)), [['a','b'],['c','d'],['e']])
  assert.equal(p.status, 'draft')
  assert.equal(createPlan('chengdu','成都',[],0).days.length, 1)
  assert.equal(createPlan('chengdu','成都',[],99).days.length, 14)
})
test('排序与跨天移动不丢失景点备注和状态，也不修改原计划', () => {
  const p = createPlan('chengdu','成都',['a','b','c'],1)
  p.days[0].stops[0].note = '提前预约'; p.days[0].stops[0].done = true
  p.days.push(emptyDay())
  const stop = structuredClone(p.days[0].stops[0])
  const reordered = moveStop(p, stop.id, p.days[0].id, 1)
  assert.deepEqual(reordered.days[0].stops.map(s => s.attractionId), ['b','a','c'])
  const moved = moveStop(reordered, stop.id, p.days[1].id, 999)
  assert.deepEqual(moved.days[1].stops, [stop])
  assert.equal(p.days[0].stops[0].attractionId, 'a')
  assert.equal(p.days[1].stops.length, 0)
  assert.equal(moveStop(p, stop.id, 'bad', 0), p)
})
test('刷新序列化可恢复标题、备注、日期和状态；损坏数据拒绝覆盖', () => {
  const p = createPlan('chengdu','成都',['chengdu-panda-base'],2)
  p.startDate='2027-01-05'; p.status='planned'; p.days[0].note='第一天慢慢逛'
  const raw=JSON.stringify({ version:1, plans:[p] })
  assert.deepEqual(parsePlans(raw,cityIds,attractionCities).plans,[p])
  for (const bad of ['{', 'null', '{"version":2,"plans":[]}', JSON.stringify({version:1,plans:[{...p,days:[]}]}), JSON.stringify({version:1,plans:[{...p,cityId:'beijing'}]})]) assert.throws(()=>parsePlans(bad,cityIds,attractionCities))
  assert.deepEqual(parsePlans(null,cityIds,attractionCities),{ version:1, plans:[] })
})
test('城市快照隔离城市、恢复画廊位置并过滤非法选中', () => {
  const state={cityView:{cityId:'chengdu',selectedAttractionId:'a',galleryScrollLeft:512}}
  assert.deepEqual(restoreCityView(state,'chengdu',['a']),state.cityView)
  assert.deepEqual(restoreCityView(state,'beijing',['b']),{cityId:'beijing',selectedAttractionId:null,galleryScrollLeft:0})
  assert.equal(restoreCityView({cityView:{cityId:'chengdu',galleryScrollLeft:Infinity}},'chengdu',[]).galleryScrollLeft,0)
  assert.equal(restoreCityView({selectedAttractionId:'a'},'chengdu',['a']).selectedAttractionId,'a')
})
