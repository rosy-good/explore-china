export interface CityView { cityId: string; selectedAttractionId: string | null; galleryScrollLeft: number }
export function restoreCityView(value: unknown, cityId: string, attractionIds: string[]): CityView {
  const state = value && typeof value === 'object' ? value as { cityView?: Partial<CityView>; selectedAttractionId?: string } : undefined
  const raw = state?.cityView
  const selected = raw?.cityId === cityId ? raw.selectedAttractionId : state?.selectedAttractionId
  return { cityId, selectedAttractionId: attractionIds.includes(selected ?? '') ? selected! : null, galleryScrollLeft: raw?.cityId === cityId && Number.isFinite(raw.galleryScrollLeft) ? Math.max(0, raw.galleryScrollLeft!) : 0 }
}
