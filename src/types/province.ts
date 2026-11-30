export type ProvinceType =
  | 'province'
  | 'autonomous-region'
  | 'municipality'
  | 'special-administrative-region'

export interface Province {
  id: string
  name: string
  type: ProvinceType
  /** 全国地图 GeoJSON/SVG 中对应的 feature id，稳定唯一 */
  geoFeatureId: string
  /** 代表城市 id，关联 City.id */
  representativeCityId: string
}
