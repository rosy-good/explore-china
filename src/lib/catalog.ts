import { cities, featuredAttractions, basicCityAttractions } from '@/data'
import credits from '../../data/chengdu-photo-credits.json'
import guideData from '../../data/city-guides.json'
import contentSources from '../../data/content-sources.json'
import photoData from '../../data/photo-assets.json'
import type { Attraction } from '@/types/attraction'
import type { PhotoManifest } from '@/types/photo'
import { planningGuideFor } from './planning'

const photos = photoData as PhotoManifest
const photoById = new Map(photos.assets.map(photo => [photo.id, photo]))
const legacyById = new Map(credits.assets.filter(photo => photo.verificationStatus === 'verified' && photo.src && photo.alt).map(photo => [photo.id, {
  id: photo.id, src: photo.src!, alt: photo.alt!, creator: photo.creator ?? '', title: photo.title ?? photo.name, sourceName: photo.sourceName ?? 'Wikimedia Commons', sourceUrl: photo.sourceUrl ?? '', license: photo.license ?? '', licenseUrl: photo.licenseUrl ?? '', modifications: photo.modifications ?? '', objectPosition: undefined as string | undefined, objectFit: undefined as 'cover' | 'contain' | undefined,
}]))
export const attractionPhotoFor = (id: string) => photoById.get(id) ?? photoById.get(photos.attractionPhotos[id]) ?? legacyById.get(id)
export const assetCredit = (id: string) => attractionPhotoFor(id) ?? photoById.get(photos.cityCovers[id])
export const photoPositionFor = (id: string) => (photoById.get(id) ?? photoById.get(photos.cityCovers[id]))?.objectPosition
export const allAttractions: Attraction[] = [...Object.values(featuredAttractions).flat(), ...basicCityAttractions].map(a => {
  const practical = planningGuideFor(a.id)
  if(practical) a = { ...a, practicalInfo: { ...a.practicalInfo, ...practical.practicalInfo } }
  const photo = attractionPhotoFor(a.id)
  return photo ? { ...a, heroImage: { src: photo.src, alt: photo.alt, sourceName: photo.sourceName, sourceUrl: photo.sourceUrl, creator: photo.creator, license: photo.license, isAttractionPhoto: true, objectPosition: photo.objectPosition, objectFit: photo.objectFit } } : { ...a, heroImage: { ...a.heroImage, src: '', alt: `${a.name}实拍待补` } }
})
export const attractionsFor = (cityId: string) => allAttractions.filter(a => a.cityId === cityId)
export const expandedCityGuides = guideData
export const guideForCity = (cityId: string) => guideData.find(g => g.cityId === cityId)
export const sourcesForAttraction = (a: Attraction) => contentSources.filter(s => a.guide?.sourceIds.includes(s.id))
export const hasContent = (value?: string) => !!value?.trim() && !/待补充|待核实|待采集/.test(value)
export const cityCover = (id: string) => assetCredit(id)?.src ?? cities.find(c => c.id === id)?.coverImage
export function attractionSummary(a: Attraction) {
  return hasContent(a.summary) ? a.summary : `${a.name}是${cities.find(c => c.id === a.cityId)?.name ?? '这座城市'}的旅行候选地，可先加入行程清单，再补充你想体验的内容。详细介绍尚待核实。`
}
