export interface PhotoAsset {
  id: string
  cityId: string
  purpose: 'attraction' | 'city-cover'
  src: string
  alt: string
  title: string
  creator: string
  sourceName: string
  sourceUrl: string
  license: string
  licenseUrl: string
  downloadUrl: string
  originalUrl: string
  width: number
  height: number
  sha256: string
  verifiedAt: string
  verificationStatus: 'verified'
  modifications: string
  objectPosition?: string
  objectFit?: 'cover' | 'contain'
}

export interface PhotoManifest {
  schemaVersion: 1
  checkedAt: string
  assets: PhotoAsset[]
  /** 城市头图引用本城实拍；可为地标代表图，成都沿用原有署名清单。 */
  cityCovers: Record<string, string>
  /** 同一已核验地标照片可复用于城市头图与对应景点，避免重复下载。 */
  attractionPhotos: Record<string, string>
}
