import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeExploreState } from '../src/lib/explore-state.ts'
import { searchDestinations } from '../src/lib/search.ts'

const read = file => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'))
const provinces = read('provinces.json')
const cities = read('cities.json')
const attractions = ['chengdu','chongqing','beijing','xian','hangzhou'].flatMap(c => read(`attractions/${c}.json`)).concat(read('basic-cities.json'))
const codes = provinces.map(p => p.geoFeatureId)
const cityById = new Map(cities.map(c => [c.id,c]))
const provinceById = new Map(provinces.map(p => [p.id,p]))
const results = [
  ...provinces.map(p => ({id:p.id,kind:'province',name:p.name,provinceCode:p.geoFeatureId})),
  ...cities.map(c => ({id:c.id,kind:'city',name:c.name,provinceCode:provinceById.get(c.provinceId).geoFeatureId})),
  ...attractions.map(a => ({id:a.id,kind:'attraction',name:a.name,provinceCode:provinceById.get(cityById.get(a.cityId).provinceId).geoFeatureId})),
]

test('34 个省份均关联真实存在的代表城市，且只有五城有深度入口', () => {
  assert.equal(provinces.length,34)
  for(const p of provinces) assert.equal(cityById.get(p.representativeCityId)?.provinceId,p.id)
  assert.deepEqual(cities.filter(c=>c.isFeatured).map(c=>c.id).sort(),['beijing','chengdu','chongqing','hangzhou','xian'])
})
test('搜索支持省份、城市、景点以及首尾空格', () => {
  assert.equal(searchDestinations(results,' 四川 ')[0].provinceCode,'510000')
  assert.equal(searchDestinations(results,'石家庄')[0].provinceCode,'130000')
  assert.equal(searchDestinations(results,'熊猫')[0].provinceCode,'510000')
  assert.equal(searchDestinations(results,'熊猫')[0].kind,'attraction')
})
test('同名结果完全匹配优先，省份排在城市之前', () => {
  assert.deepEqual(searchDestinations(results,'北京').slice(0,2).map(r=>r.kind),['province','city'])
  assert.deepEqual(searchDestinations([{id:'a',name:'XiAn',kind:'city'}],' xian ').map(r=>r.id),['a'])
})
test('空白和不存在的名称不产生结果', () => {
  assert.deepEqual(searchDestinations(results,'  '),[])
  assert.deepEqual(searchDestinations(results,'不存在的地方'),[])
})
test('历史快照保留最新省份、位置和景点，序列化后可恢复', () => {
  const snapshot={selectedAdcode:'500000',mapTransform:{scale:1.5,translateX:-120,translateY:-80},selectedAttractionId:'chongqing-hongyadong'}
  assert.deepEqual(normalizeExploreState(JSON.parse(JSON.stringify(snapshot)),codes),snapshot)
})
test('损坏的历史快照回退默认，缩放和平移不越界', () => {
  for(const raw of [null,{}, {selectedAdcode:'bad',mapTransform:{scale:NaN,translateX:0,translateY:0}}, {mapTransform:{scale:2,translateX:Infinity,translateY:0}}]) {
    const state=normalizeExploreState(raw,codes)
    assert.equal(state.selectedAdcode,null)
    assert.deepEqual(state.mapTransform,{scale:1,translateX:0,translateY:0})
  }
  assert.deepEqual(normalizeExploreState({mapTransform:{scale:9,translateX:-99999,translateY:20}},codes).mapTransform,{scale:3,translateX:-1920,translateY:0})
})
