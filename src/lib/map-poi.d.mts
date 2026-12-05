import type { Attraction } from '@/types/attraction'
export interface MapPoi { id: string; name: string; adcode?: string; address?: string; type?: string; location: { lng: number; lat: number } }
export function poiQueries(a: Pick<Attraction, 'id' | 'name'>): string[]
export function normalizePlaceName(name: string): string
export function choosePoi(pois: MapPoi[], attraction: Pick<Attraction, 'id' | 'name'>, provinceCode: string): MapPoi | null
export const reviewedPoiIds: Record<string,string>
export function reviewedPoi(pois: MapPoi[], id: string, provinceCode: string): MapPoi | null
