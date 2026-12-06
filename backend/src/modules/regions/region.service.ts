import { fail } from '#/helpers/http-error.ts'
import { regionRepository } from './region.repository.ts'
import type { Region } from './region.repository.ts'

/** Kelurahan/desa code, e.g. "31.74.01.1002". */
const VILLAGE_CODE_PATTERN = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/
/** Province, city or district code, e.g. "31", "31.74", "31.74.01". */
const PARENT_CODE_PATTERN = /^\d{2}(\.\d{2}){0,2}$/

const DISTRICT_CODE_LENGTH = 8
const VILLAGE_CODE_LENGTH = 13

export interface RegionPath {
  province: string
  city: string
  district: string
  village: string
}

/** Provinces when `parentCode` is empty, otherwise the direct children of `parentCode`. */
async function listRegions(parentCode: string): Promise<Region[]> {
  if (parentCode === '') {
    return regionRepository.findProvinces()
  }
  if (!PARENT_CODE_PATTERN.test(parentCode)) {
    fail('Kode wilayah tidak valid', 422)
  }

  // Codes grow by ".XX" per level, except kelurahan/desa which adds ".XXXX".
  const childCodeLength = parentCode.length === DISTRICT_CODE_LENGTH ? VILLAGE_CODE_LENGTH : parentCode.length + 3
  return regionRepository.findChildren(parentCode, childCodeLength)
}

/** Resolves the region names for a kelurahan/desa code, or null if the code is invalid. */
async function resolvePath(villageCode: string | null): Promise<RegionPath | null> {
  if (!villageCode || !VILLAGE_CODE_PATTERN.test(villageCode)) {
    return null
  }

  const [province, city, district] = villageCode.split('.')
  const codes = [province, `${province}.${city}`, `${province}.${city}.${district}`, villageCode]
  const names = new Map((await regionRepository.findByCodes(codes)).map((region) => [region.code, region.name]))
  if (names.size !== codes.length) {
    return null
  }

  return {
    province: names.get(codes[0])!,
    city: names.get(codes[1])!,
    district: names.get(codes[2])!,
    village: names.get(codes[3])!,
  }
}

export const regionService = {
  listRegions,
  resolvePath,
}
