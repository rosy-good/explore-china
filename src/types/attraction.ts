export type AttractionCategory =
  | 'classic'
  | 'special'

export interface ImageAsset {
  src: string
  alt: string
  sourceName: string
  sourceUrl: string
  creator: string
  license: string
  localPath?: string
  /** 来源核验、与本景点对应的实拍照片。 */
  isAttractionPhoto?: boolean
  objectPosition?: string
  objectFit?: 'cover' | 'contain'
}

/** 城市艺术地图上的相对布局坐标，取值 0–1，仅用于视觉定位 */
export interface MapPosition {
  x: number
  y: number
}

/** 真实经纬度，必须核实后才能填写，可为 null */
export interface Coordinates {
  longitude: number
  latitude: number
}

export interface PracticalInfo {
  address?: string
  ticket?: string
  openingHours?: string
  transport?: string
  duration?: string
  notice?: string
  verifiedAt?: string
}

export interface Attraction {
  id: string
  /** 所属城市 id，关联 City.id */
  cityId: string
  name: string
  /** 经典(classic) / 特色(special) 标签 */
  category: AttractionCategory
  /** 是否为重点景点（五城深度景点） */
  isFeatured: boolean
  summary: string
  recommendation: string
  heroImage: ImageAsset
  gallery: ImageAsset[]
  /** 真实坐标，未知为 null */
  coordinates: Coordinates | null
  mapPosition: MapPosition
  experiences: string[]
  photoTips: string[]
  nearbyFood: string[]
  practicalInfo: PracticalInfo
  /** 景点介绍的资料来源；不代表票务、开放安排或摄影素材已核实 */
  guide?: {
    reviewedAt: string
    sourceIds: string[]
    planningNote: string
  }
}
