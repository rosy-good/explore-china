export interface DestinationResult {
  id: string
  name: string
  kind: 'province' | 'city' | 'attraction'
  provinceCode: string
  context: string
  attractionId?: string
}
export function searchDestinations(results: readonly DestinationResult[], input: string): DestinationResult[] {
  const query = input.trim().toLocaleLowerCase()
  if (!query) return []
  const order = { province: 0, city: 1, attraction: 2 }
  return results.filter(r => r.name.toLocaleLowerCase().includes(query)).sort((a, b) =>
    Number(b.name.toLocaleLowerCase() === query) - Number(a.name.toLocaleLowerCase() === query)
    || order[a.kind] - order[b.kind],
  )
}
