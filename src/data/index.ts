import provincesData from '../../data/provinces.json'
import citiesData from '../../data/cities.json'
import chengdu from '../../data/attractions/chengdu.json'
import chongqing from '../../data/attractions/chongqing.json'
import beijing from '../../data/attractions/beijing.json'
import xian from '../../data/attractions/xian.json'
import hangzhou from '../../data/attractions/hangzhou.json'
import basicCities from '../../data/basic-cities.json'

import type { Province, ProvinceType } from '@/types/province'
import type { City, CityTheme } from '@/types/city'
import type { Attraction, AttractionCategory } from '@/types/attraction'

const PROVINCE_TYPES: readonly ProvinceType[] = [
  'province',
  'autonomous-region',
  'municipality',
  'special-administrative-region',
]
const CITY_THEMES: readonly CityTheme[] = [
  'chengdu',
  'chongqing',
  'beijing',
  'xian',
  'hangzhou',
  'default',
]
const ATTRACTION_CATEGORIES: readonly AttractionCategory[] = ['classic', 'special']

/**
 * 收窄 JSON 导入中被宽化为 string 的枚举字段，并做运行时取值校验。
 * TypeScript 对 JSON 字符串会宽化为 string，无法直接 satisfies 字面量联合类型，
 * 因此这三个字段（type/theme/category）在运行时断言，其余字段由类型注解在编译期校验。
 */
function asEnum<T extends string>(value: string, allowed: readonly T[], label: string): T {
  if (!allowed.includes(value as T)) {
    throw new Error(`数据校验失败：${label} 的取值 "${value}" 不在允许范围内`)
  }
  return value as T
}

export const provinces: Province[] = provincesData.map((p) => ({
  ...p,
  type: asEnum(p.type, PROVINCE_TYPES, 'ProvinceType'),
}))

export const cities: City[] = citiesData.map((c) => ({
  ...c,
  theme: asEnum(c.theme, CITY_THEMES, 'CityTheme'),
}))

type RawAttraction = Omit<Attraction, 'category'> & { category: string }

function narrowAttraction(a: RawAttraction): Attraction {
  return {
    ...a,
    category: asEnum(a.category, ATTRACTION_CATEGORIES, 'AttractionCategory'),
  }
}

export const featuredAttractions: Record<string, Attraction[]> = {
  chengdu: chengdu.map(narrowAttraction),
  chongqing: chongqing.map(narrowAttraction),
  beijing: beijing.map(narrowAttraction),
  xian: xian.map(narrowAttraction),
  hangzhou: hangzhou.map(narrowAttraction),
}

export const basicCityAttractions: Attraction[] = basicCities.map(narrowAttraction)
