export interface MapViewState {
  scale: number
  translateX: number
  translateY: number
}
export interface ExploreNavState {
  selectedAdcode: string | null
  mapTransform: MapViewState
  selectedAttractionId?: string
}
export const DEFAULT_VIEW: MapViewState = { scale: 1, translateX: 0, translateY: 0 }

export function normalizeExploreState(value: unknown, adcodes: readonly string[]): ExploreNavState {
  const raw = value && typeof value === 'object' ? value as Partial<ExploreNavState> : {}
  const v = raw.mapTransform
  const valid = v && [v.scale, v.translateX, v.translateY].every(Number.isFinite)
  const scale = valid ? Math.min(3, Math.max(1, v.scale)) : 1
  return {
    selectedAdcode: typeof raw.selectedAdcode === 'string' && adcodes.includes(raw.selectedAdcode) ? raw.selectedAdcode : null,
    mapTransform: {
      scale,
      translateX: valid ? Math.min(0, Math.max(960 * (1 - scale), v.translateX)) : 0,
      translateY: valid ? Math.min(0, Math.max(680 * (1 - scale), v.translateY)) : 0,
    },
    ...(typeof raw.selectedAttractionId === 'string' ? { selectedAttractionId: raw.selectedAttractionId } : {}),
  }
}
