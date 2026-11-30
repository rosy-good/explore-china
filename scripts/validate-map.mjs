import { readFileSync } from 'node:fs'

const geo = JSON.parse(readFileSync('src/assets/maps/china-provinces.geojson', 'utf-8'))
const provinces = JSON.parse(readFileSync('data/provinces.json', 'utf-8'))

const features = geo.features ?? []
// 省级行政区：adcode 为 6 位数字；九段线等附属要素为 "100000_JD"（name 为空）
const provinceFeatures = features.filter((f) => /^\d{6}$/.test(String(f.properties?.adcode)))
const auxFeatures = features.filter((f) => !/^\d{6}$/.test(String(f.properties?.adcode)))

console.log('=== GeoJSON 概览 ===')
console.log('type:', geo.type)
console.log('crs 字段:', geo.crs ? JSON.stringify(geo.crs) : '(无；坐标按 GCJ-02 处理，见 README)')
console.log('Feature 总数:', features.length, `（省级行政区 ${provinceFeatures.length} + 附属要素 ${auxFeatures.length}）`)

// 坐标范围
let minLng = Infinity
let maxLng = -Infinity
let minLat = Infinity
let maxLat = -Infinity
function walk(p) {
  minLng = Math.min(minLng, p[0]); maxLng = Math.max(maxLng, p[0])
  minLat = Math.min(minLat, p[1]); maxLat = Math.max(maxLat, p[1])
}
for (const f of provinceFeatures) {
  const g = f.geometry
  if (g.type === 'Polygon') { for (const ring of g.coordinates) for (const p of ring) walk(p) }
  else if (g.type === 'MultiPolygon') { for (const poly of g.coordinates) for (const ring of poly) for (const p of ring) walk(p) }
}
console.log('经度范围:', minLng, '~', maxLng)
console.log('纬度范围:', minLat, '~', maxLat)

// 省级 feature 名称与 adcode
console.log('\n=== 省级 Feature 名称 / adcode ===')
const byCode = new Map()
for (const f of provinceFeatures) {
  const code = String(f.properties.adcode)
  const name = f.properties.name
  byCode.set(code, { code, name, geomType: f.geometry.type })
  console.log(`${code}  ${name}  (${f.geometry.type})`)
}

// 附属要素
console.log('\n=== 附属要素（非省级行政区）===')
for (const f of auxFeatures) {
  console.log(`  adcode=${f.properties?.adcode}  name="${f.properties?.name}"  (${f.geometry.type})`)
}

// 关键区域检查
console.log('\n=== 关键区域检查（台湾/香港/澳门）===')
for (const [code, label] of [['710000', '台湾'], ['810000', '香港'], ['820000', '澳门']]) {
  console.log(`${label}(${code}):`, byCode.has(code) ? '存在' : '缺失')
}

// 映射检查
console.log('\n=== geoFeatureId 映射检查（adcode ↔ geoFeatureId）===')
const geoIds = new Set(provinces.map((p) => p.geoFeatureId))
const unmatched = []
for (const p of provinces) {
  if (!byCode.has(p.geoFeatureId)) unmatched.push(`${p.geoFeatureId} ${p.name}`)
}
const extraFeatures = [...byCode.keys()].filter((c) => !geoIds.has(c))
console.log(`匹配: ${provinces.length - unmatched.length}/${provinces.length}`)
if (unmatched.length) { console.log('未匹配(provinces.json 有、地图缺):'); unmatched.forEach((x) => console.log('  -', x)) }
if (extraFeatures.length) { console.log('地图多出(provinces.json 无):'); extraFeatures.forEach((c) => console.log('  -', c, byCode.get(c).name)) }

const ok =
  provinces.length === 34 &&
  provinceFeatures.length === 34 &&
  unmatched.length === 0 &&
  byCode.has('710000') &&
  byCode.has('810000') &&
  byCode.has('820000')

console.log('\n=== 结果:', ok ? 'PASS' : 'FAIL', '===')
process.exit(ok ? 0 : 1)
