export type CityTheme =
  | 'chengdu'
  | 'chongqing'
  | 'beijing'
  | 'xian'
  | 'hangzhou'
  | 'default'

export interface City {
  id: string
  name: string
  /** 所属行政区 id，关联 Province.id */
  provinceId: string
  /** 是否为重点城市（成都/重庆/北京/西安/杭州） */
  isFeatured: boolean
  theme: CityTheme
  intro: string
  /** 城市代表图 */
  coverImage: string
}
