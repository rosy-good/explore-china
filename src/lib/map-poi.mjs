// Query aliases refer to the same place, never a nearby substitute.
const aliases = {
  'hangzhou-xihu': ['杭州西湖风景名胜区'],
  'hangzhou-faxisi': ['上天竺法喜讲寺'],
  'hangzhou-guozhuang': ['杭州西湖风景名胜区-郭庄'],
  'xian-qinshihuang': ['秦始皇帝陵博物院', '秦始皇兵马俑博物馆'],
  'xian-shaanxi-history-museum': ['陕西历史博物馆'],
  'xian-hanyangling': ['汉景帝阳陵博物院', '汉阳陵博物院'],
  'xian-chengqiang': ['西安城墙', '西安城墙永宁门'],
  'xian-xiaoyanta': ['西安博物院', '小雁塔'],
  'beijing-gugong': ['故宫博物院'],
  'chengdu-panda-base': ['成都大熊猫繁育研究基地'],
  'lanzhou-huanghe': ['黄河风情线', '中山桥'],
  'hefei-chaohu': ['巢湖中庙', '中庙寺'],
  'guilin-liangjiangsihu': ['两江四湖景区', '两江四湖'],
  'urumqi-tianshan': ['天山大峡谷景区'],
  'hong-kong-palace-museum': ['香港故宫文化博物馆'],
  'jingdezhen-taoci-bowuguan': ['景德镇中国陶瓷博物馆'],
  'macao-dasanba': ['大三巴牌坊'],
  'macao-tourism-tower': ['澳门旅游塔'],
}

export const poiQueries = a => [...new Set([...(aliases[a.id] ?? []), a.name])]
export const normalizePlaceName = name => String(name).replace(/[\s·・（）()【】\[\]—-]/g, '').replace(/风景名胜区|风景区|景区|旅游区|及/g, '')

// Reviewed on 2026-12-03 against AMap's place results. Resolve details live;
// retain identifiers rather than storing a copied POI database or guessed coords.
export const reviewedPoiIds = {
  'hangzhou-xihu':'B023B13L9M', 'hangzhou-lingyinsi':'B023B02842',
  'hangzhou-xixi':'B023B06P06', 'hangzhou-leifengta':'B023B09LKR',
  'hangzhou-longjingcun':'B0MG95PP15', 'hangzhou-yunqi':'B023B02796',
  'hangzhou-faxisi':'B023B02054', 'hangzhou-guozhuang':'B023B0A6HW',
}
export function reviewedPoi(pois, id, provinceCode) {
  return pois.find(p=>p.id===id&&Number.isFinite(Number(p.location?.lng))&&Number.isFinite(Number(p.location?.lat))&&Number(p.location.lng)>=73&&Number(p.location.lng)<=136&&Number(p.location.lat)>=3&&Number(p.location.lat)<=54&&(!p.adcode||String(p.adcode).startsWith(provinceCode.slice(0,2)))) ?? null
}

export function choosePoi(pois, attraction, provinceCode) {
  const expected = poiQueries(attraction).map(normalizePlaceName)
  const candidates = pois.filter(p => {
    const lng = Number(p.location?.lng), lat = Number(p.location?.lat)
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < 73 || lng > 136 || lat < 3 || lat > 54) return false
    if (p.adcode && !p.adcode.startsWith(provinceCode.slice(0, 2))) return false
    if (/地铁站|公交站|停车场|售票|游客中心|充电|酒店|宾馆|商店|纪念品|入口|出口|卫生间/.test(p.name)) return false
    const name = normalizePlaceName(p.name)
    const leaf = normalizePlaceName(p.name.split(/[—-]/).at(-1))
    return expected.some(q => q.length >= 2 && (name === q || leaf === q || q.length >= 3 && name.startsWith(q) && name.length <= q.length + 3))
  })
  const exact = candidates.filter(p => expected.includes(normalizePlaceName(p.name)))
  const matching = exact.length ? exact : candidates
  // Prefer the actual attraction over a same-named road, address or transit POI.
  const attractions = matching.filter(p => /风景名胜|博物馆|美术馆/.test(p.type ?? ''))
  const pool = attractions.length ? attractions : matching
  // Multiple branches with the same name require a human choice; do not guess.
  return pool.length === 1 ? pool[0] : null
}
