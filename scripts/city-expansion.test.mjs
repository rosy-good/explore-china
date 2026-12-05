import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createPlan, parsePlans, moveStop } from '../src/lib/plan.ts'
import { searchDestinations } from '../src/lib/search.ts'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const cities = read('../data/cities.json')
const provinces = read('../data/provinces.json')
const basics = read('../data/basic-cities.json')
const featured = ['chengdu','chongqing','beijing','xian','hangzhou'].flatMap(id => read(`../data/attractions/${id}.json`))
const all = [...featured, ...basics]
const guides = read('../data/city-guides.json')
const sources = read('../data/content-sources.json')
const originalCatalog = read('./fixtures/catalog-v1.json')
const owners = new Map(all.map(a => [a.id, a.cityId]))
const cityIds = cities.map(c => c.id)

test('八座扩展城市各有六个有效景点，原有127个ID和城市归属保持兼容', () => {
  assert.equal(all.length, 151)
  assert.equal(owners.size, 151)
  assert.equal(guides.length, 8)
  assert.equal(new Set(guides.map(g => g.cityId)).size, 8)
  for (const original of originalCatalog) assert.equal(owners.get(original.id), original.cityId)
  for (const guide of guides) {
    assert.ok(cityIds.includes(guide.cityId))
    assert.equal(guide.attractionIds.length, 6)
    assert.equal(new Set(guide.attractionIds).size, 6)
    assert.deepEqual(new Set(all.filter(a => a.cityId === guide.cityId).map(a => a.id)), new Set(guide.attractionIds))
  }
})

test('48条景点有非占位内容与可追溯资料，动态票务和照片核实状态不冒填', () => {
  const sourceById = new Map(sources.map(s => [s.id,s]))
  assert.equal(sourceById.size, sources.length)
  const enriched = basics.filter(a => a.guide)
  assert.equal(enriched.length, 48)
  for (const a of enriched) {
    for (const text of [a.summary,a.recommendation,a.guide.planningNote,...a.experiences,...a.photoTips]) {
      assert.ok(text.length >= 10, a.id)
      assert.doesNotMatch(text, /待补充|待采集/, a.id)
    }
    assert.ok(a.experiences.length >= 2)
    assert.ok(a.photoTips.length >= 1)
    assert.equal(a.guide.reviewedAt, '2026-12-02')
    assert.ok(a.guide.sourceIds.length > 0)
    for (const id of a.guide.sourceIds) {
      const source = sourceById.get(id)
      assert.ok(source, `${a.id}: ${id}`)
      const url = new URL(source.url)
      assert.equal(url.protocol, 'https:')
      assert.ok(url.hostname.endsWith('.gov.cn') || url.hostname === 'www.qdseaside.cn')
    }
    assert.equal(a.coordinates, null)
    assert.equal(a.practicalInfo.ticket, '待核实')
    assert.equal(a.practicalInfo.openingHours, '待核实')
    assert.equal(a.practicalInfo.verifiedAt, undefined)
    assert.equal(a.heroImage.license, '待核实')
  }
})

test('新增24个景点可按名称搜索，并映射回正确城市和省份', () => {
  const previousIds = new Set(originalCatalog.map(a => a.id))
  const additions = all.filter(a => !previousIds.has(a.id))
  assert.equal(additions.length, 24)
  const results = all.map(a => {
    const city = cities.find(c => c.id === a.cityId)
    const province = provinces.find(p => p.id === city.provinceId)
    return {id:a.id,name:a.name,kind:'attraction',provinceCode:province.geoFeatureId,attractionId:a.id}
  })
  for (const a of additions) {
    const result = searchDestinations(results, a.name)[0]
    assert.equal(result.attractionId, a.id)
    const city = cities.find(c => c.id === a.cityId)
    assert.equal(result.provinceCode, provinces.find(p => p.id === city.provinceId).geoFeatureId)
  }
})

test('新城市六景点可生成、移动、序列化计划，旧版导出计划仍可读取', () => {
  for (const guide of guides) {
    const city = cities.find(c => c.id === guide.cityId)
    const plan = createPlan(city.id, city.name, guide.attractionIds, 3)
    assert.deepEqual(plan.days.map(d => d.stops.length), [2,2,2])
    const last = plan.days[2].stops[1]
    last.note = '另留交通时间'; last.done = true
    const moved = moveStop(plan,last.id,plan.days[0].id,0)
    assert.equal(moved.days[0].stops[0].note,'另留交通时间')
    assert.equal(moved.days[0].stops[0].done,true)
    assert.deepEqual(parsePlans(JSON.stringify({version:1,plans:[moved]}),cityIds,owners).plans,[moved])
  }
  const old = createPlan('shanghai','上海',['shanghai-waitan','shanghai-yuyuan','shanghai-bowuguan'],2)
  old.title = '旧版上海计划'; old.days[0].stops[0].note = '保留原备注'
  assert.deepEqual(parsePlans(JSON.stringify({version:1,plans:[old]}),cityIds,owners).plans,[old])
})
