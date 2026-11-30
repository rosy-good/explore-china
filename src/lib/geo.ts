export type GeoPoint = [number, number]
export type Polygon = GeoPoint[][]
export type MultiPolygon = Polygon[]

export interface GeoFeature {
  type: 'Feature'
  properties: { adcode: number | string; name?: string; [k: string]: unknown }
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: Polygon | MultiPolygon }
}

export interface GeoData {
  type: 'FeatureCollection'
  features: GeoFeature[]
}

export interface BBox {
  minLon: number
  maxLon: number
  minLat: number
  maxLat: number
}

export type Projector = (p: GeoPoint) => [number, number]

/** 等距圆柱投影（带 cos(纬度) 经度修正），将 lon/lat 包围盒自适应拟合到目标矩形。 */
export function fitProjection(
  bbox: BBox,
  x: number,
  y: number,
  w: number,
  h: number,
  padding = 0,
): Projector {
  const midLat = (bbox.minLat + bbox.maxLat) / 2
  const k = Math.cos((midLat * Math.PI) / 180)
  const lonSpan = (bbox.maxLon - bbox.minLon) * k
  const latSpan = bbox.maxLat - bbox.minLat
  const scale = Math.min((w - padding * 2) / lonSpan, (h - padding * 2) / latSpan)
  const midLon = (bbox.minLon + bbox.maxLon) / 2
  const cx = x + w / 2
  const cy = y + h / 2
  return ([lon, lat]) => [cx + (lon - midLon) * k * scale, cy - (lat - midLat) * scale]
}

function ringToPath(ring: GeoPoint[], project: Projector): string {
  let d = ''
  for (let i = 0; i < ring.length; i++) {
    const [px, py] = project(ring[i])
    d += `${i === 0 ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`
  }
  return d + 'Z'
}

export function polygonToPath(coords: Polygon, project: Projector): string {
  return coords.map((ring) => ringToPath(ring, project)).join(' ')
}

function polygonMaxLat(coords: Polygon): number {
  let max = -Infinity
  for (const ring of coords) for (const p of ring) max = Math.max(max, p[1])
  return max
}

function bboxOfPolygons(polys: Polygon[]): BBox {
  const b: BBox = { minLon: Infinity, maxLon: -Infinity, minLat: Infinity, maxLat: -Infinity }
  for (const poly of polys)
    for (const ring of poly)
      for (const p of ring) {
        b.minLon = Math.min(b.minLon, p[0])
        b.maxLon = Math.max(b.maxLon, p[0])
        b.minLat = Math.min(b.minLat, p[1])
        b.maxLat = Math.max(b.maxLat, p[1])
      }
  return b
}

/** 南海诸岛与海南本岛的分界纬度（海南本岛 ≥18°，南海诸岛 <18°） */
const SOUTH_LAT = 18

export interface ProvinceShape {
  adcode: string
  name: string
  mainPaths: string[]
  scsPaths: string[]
}

export interface MapData {
  provinces: ProvinceShape[]
  nineDashPaths: string[]
}

const MAIN_RECT = { x: 8, y: 8, w: 944, h: 664 }
const SCS_RECT = { x: 760, y: 460, w: 186, h: 200 }

export function buildChinaMap(geo: GeoData): MapData {
  const provincePolys: { adcode: string; name: string; main: Polygon[]; scs: Polygon[] }[] = []
  const jdPolys: Polygon[] = []

  for (const f of geo.features) {
    const adcode = String(f.properties?.adcode)
    const name = f.properties?.name ?? ''
    const geom = f.geometry
    const polys: Polygon[] = geom.type === 'Polygon' ? [geom.coordinates as Polygon] : (geom.coordinates as MultiPolygon)

    if (adcode === '100000_JD') {
      jdPolys.push(...polys)
      continue
    }
    const entry = { adcode, name, main: [] as Polygon[], scs: [] as Polygon[] }
    for (const poly of polys) {
      if (polygonMaxLat(poly) >= SOUTH_LAT) entry.main.push(poly)
      else entry.scs.push(poly)
    }
    provincePolys.push(entry)
  }

  const mainPolys = provincePolys.flatMap((p) => p.main)
  const scsPolys = provincePolys.flatMap((p) => p.scs)
  const mainBBox = bboxOfPolygons(mainPolys)
  const scsBBox = bboxOfPolygons([...scsPolys, ...jdPolys])

  const projectMain = fitProjection(mainBBox, MAIN_RECT.x, MAIN_RECT.y, MAIN_RECT.w, MAIN_RECT.h, 10)
  const projectScs = fitProjection(scsBBox, SCS_RECT.x, SCS_RECT.y, SCS_RECT.w, SCS_RECT.h, 10)

  const provinces: ProvinceShape[] = provincePolys.map((p) => ({
    adcode: p.adcode,
    name: p.name,
    mainPaths: p.main.map((poly) => polygonToPath(poly, projectMain)),
    scsPaths: p.scs.map((poly) => polygonToPath(poly, projectScs)),
  }))

  const nineDashPaths = jdPolys.map((poly) => polygonToPath(poly, projectScs))

  return { provinces, nineDashPaths }
}
