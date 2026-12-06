export const KOS_TYPES = ['putra', 'putri', 'campur'] as const
export type KosType = (typeof KOS_TYPES)[number]

export type KosStatus = 'active' | 'inactive' | 'suspended'

/** A kos listing (a row of the `kos` table). */
export interface Kos {
  id: number
  ownerId: number
  name: string
  type: KosType
  description: string | null
  rules: string | null
  address: string
  province: string | null
  city: string
  district: string | null
  village: string | null
  postalCode: string | null
  regionCode: string | null
  status: KosStatus
  createdAt: Date
  updatedAt: Date
}

/** Fields an owner can set on a kos. Region names are resolved by the server. */
export interface KosFields {
  name: string
  type: KosType
  description: string | null
  rules: string | null
  address: string
  province: string
  city: string
  district: string
  village: string
  postalCode: string | null
  regionCode: string
}
