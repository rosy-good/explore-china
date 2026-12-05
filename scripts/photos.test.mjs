import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { extname } from 'node:path'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const manifest = read('../data/photo-assets.json')
const cities = read('../data/cities.json')
const legacy = read('../public/images/chengdu/credits.json')
const guides = read('../data/city-guides.json')
const approvedLicense = /^(CC BY(?:-SA|-ND)? (?:1\.0|2\.0|2\.5|3\.0|4\.0)|CC0(?: 1\.0)?|Public domain)$/

test('146张素材ID及字节唯一，原八城48张景点照片和34城头图完整', () => {
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.assets.length, 146)
  assert.equal(manifest.assets.filter(p => p.purpose === 'city-cover').length,25)
  const photos = new Map(manifest.assets.map(p => [p.id,p]))
  assert.equal(photos.size, 146)
  assert.equal(new Set(manifest.assets.map(p => p.sha256)).size,146)
  assert.equal(Object.keys(manifest.cityCovers).length,34)
  assert.deepEqual(new Set(manifest.assets.filter(p => guides.some(g => g.cityId === p.cityId) && p.purpose === 'attraction').map(p => p.id)),new Set(guides.flatMap(g => g.attractionIds)))
  for (const guide of guides) {
    assert.equal(photos.get(manifest.cityCovers[guide.cityId])?.cityId,guide.cityId)
    for (const id of guide.attractionIds) assert.equal(photos.get(id).cityId,guide.cityId)
  }
})

test('所有照片有原始作品页、作者、明确许可与修改说明', () => {
  for (const p of manifest.assets) {
    assert.equal(p.verificationStatus,'verified')
    assert.ok(p.title.length > 0 && p.creator.length > 0 && p.alt.length > 5,p.id)
    assert.match(p.license,approvedLicense,p.id)
    assert.ok(p.modifications.length > 0 && p.verifiedAt.length === 10,p.id)
    assert.ok(['commons.wikimedia.org','www.flickr.com'].includes(new URL(p.sourceUrl).hostname),p.id)
    assert.equal(new URL(p.sourceUrl).protocol,'https:')
    assert.equal(new URL(p.licenseUrl).protocol,'https:')
    assert.ok(['creativecommons.org','commons.wikimedia.org'].includes(new URL(p.licenseUrl).hostname),p.id)
    assert.ok(['upload.wikimedia.org','thumb.wikimedia.org','live.staticflickr.com'].includes(new URL(p.downloadUrl).hostname),p.id)
    assert.doesNotMatch(p.creator,/<[^>]*>/,p.id)
  }
})

test('每张本地照片可读且与核验时字节一致，格式、分辨率和下载大小满足卡片展示', () => {
  for (const p of manifest.assets) {
    assert.match(p.src,/^\/images\/[a-z-]+\/[a-z-]+\.(jpg|png|webp)$/)
    const bytes = readFileSync(new URL(`../public${p.src}`,import.meta.url))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256,p.id)
    assert.ok(p.width >= 600 && p.height >= 350,p.id)
    assert.ok(bytes.length > 10000 && bytes.length < 5*1024*1024,p.id)
    const extension=extname(p.src)
    if(extension==='.jpg')assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff',p.id)
    if(extension==='.png')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',p.id)
    if(extension==='.webp')assert.equal(bytes.subarray(8,12).toString(),'WEBP',p.id)
  }
})

test('全国34座城市均有本城已核验且可读取的头图，名称与资源不遗漏', () => {
  const credits = new Map([...legacy.assets.filter(p => p.verificationStatus === 'verified'),...manifest.assets].map(p => [p.id,p]))
  assert.deepEqual(new Set(Object.keys(manifest.cityCovers)),new Set(cities.map(c => c.id)))
  const ids = new Set(cities.map(c => c.id))
  for (const p of manifest.assets) assert.ok(ids.has(p.cityId),p.id)
  for (const city of cities) {
    const cover = credits.get(manifest.cityCovers[city.id])
    assert.equal(cover?.cityId,city.id)
    assert.ok(cover.alt.length > 5,city.id)
    assert.ok(readFileSync(new URL(`../public${cover.src}`,import.meta.url)).length > 10000,city.id)
  }
})

const featured = ['chengdu','chongqing','beijing','xian','hangzhou'].flatMap(city => read(`../data/attractions/${city}.json`))
test('重点五城40个景点逐一有本城实拍，复用仅限已核验的同一地标', () => {
  assert.equal(featured.length,40)
  const photos=new Map([...legacy.assets.filter(p => p.verificationStatus==='verified'),...manifest.assets].map(p=>[p.id,p]))
  assert.equal(Object.keys(manifest.attractionPhotos).length,22)
  for (const id of ['beijing-tiantan','chongqing-hongyadong','hangzhou-xihu']) assert.ok(manifest.attractionPhotos[id],id)
  for (const a of featured) {
    const p=photos.get(a.id) ?? photos.get(manifest.attractionPhotos[a.id])
    assert.equal(p?.cityId,a.cityId,a.id)
    assert.ok(p.src && p.alt && p.creator && p.sourceUrl && p.licenseUrl,a.id)
    const bytes=readFileSync(new URL(`../public${p.src}`,import.meta.url))
    assert.ok(bytes.length>10000,a.id)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256,a.id)
  }
  for (const [id,ref] of Object.entries(manifest.attractionPhotos)) {
    const a=[...featured,...read('../data/basic-cities.json')].find(a=>a.id===id)
    assert.ok(a,id)
    assert.equal(photos.get(ref)?.cityId,a.cityId,id)
  }
})
test('不可改编照片完整展示，来源与下载文件均可追溯到原作者', () => {
  const p=manifest.assets.find(p=>p.id==='chengdu-sanshenghuaxiang')
  assert.equal(p.sourceName,'Flickr')
  assert.equal(p.license,'CC BY-ND 2.0')
  assert.equal(p.objectFit,'contain')
  assert.match(p.sourceUrl,/flickr\.com\/photos\/45403979@N00\/2521108056/)
  for (const p of manifest.assets.filter(p=>p.license.includes('-ND'))) {
    assert.equal(p.objectFit,'contain',p.id)
    assert.match(p.modifications,/不裁切/,p.id)
  }
})

test('全站151条目的图片覆盖可核对，150个实拍无遗漏且仅嶂石岩尚待授权素材', () => {
  const all=[...featured,...read('../data/basic-cities.json')]
  assert.equal(all.length,151)
  const photos=new Map([...legacy.assets.filter(p=>p.verificationStatus==='verified'),...manifest.assets].map(p=>[p.id,p]))
  const pending=[]
  for (const a of all) {
    const p=photos.get(a.id) ?? photos.get(manifest.attractionPhotos[a.id])
    if(!p){pending.push(a.id);continue}
    assert.equal(p.cityId,a.cityId,a.id)
    assert.equal(p.verificationStatus,'verified',a.id)
    const bytes=readFileSync(new URL(`../public${p.src}`,import.meta.url))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256,a.id)
  }
  assert.deepEqual(pending,['shijiazhuang-zhangshiyan'])
  assert.equal(new Set(all.flatMap(a=>{const p=photos.get(a.id) ?? photos.get(manifest.attractionPhotos[a.id]);return p?[p.sha256]:[]})).size,150)
})
test('成都运行时署名元数据与保留的来源记录一致', () => {
  assert.deepEqual(read('../data/chengdu-photo-credits.json'),legacy)
})
