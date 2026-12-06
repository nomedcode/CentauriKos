import { fail } from '#/helpers/http-error.ts'
import { facilityRepository } from './facility.repository.ts'

const ICON_NAME_PATTERN = /^[a-z0-9_]+$/
const DEFAULT_ICON = 'check_circle'

export interface FacilityInput {
  id: number | null
  name: string
  icon: string | null
}

async function save(input: FacilityInput): Promise<void> {
  const icon = input.icon ?? DEFAULT_ICON
  if (!ICON_NAME_PATTERN.test(icon)) {
    fail('Nama ikon tidak valid', 422)
  }
  if (await facilityRepository.nameTakenByOther(input.name, input.id ?? 0)) {
    fail('Fasilitas sudah ada', 409)
  }

  if (input.id) {
    await facilityRepository.update(input.id, input.name, icon)
  } else {
    await facilityRepository.create(input.name, icon)
  }
}

export const facilityService = {
  list: () => facilityRepository.findAll(),
  save,
  delete: (id: number) => facilityRepository.delete(id),
}
