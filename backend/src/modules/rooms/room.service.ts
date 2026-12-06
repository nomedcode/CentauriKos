import { fail } from '#/helpers/http-error.ts'
import { propertyRepository } from '#/modules/properties/property.repository.ts'
import { roomRepository } from './room.repository.ts'
import type { RoomFields, RoomType } from './room.repository.ts'

/** Units of a room type that are still free to book. */
async function availableUnits(room: RoomType): Promise<number> {
  const occupied = await roomRepository.countOccupiedUnits(room.id)
  return Math.max(0, room.total_units - occupied)
}

/** Creates a room type (when `roomId` is null) or updates one. Returns the room id. */
async function save(ownerId: number, kosId: number, roomId: number | null, fields: RoomFields): Promise<number> {
  if (!(await propertyRepository.isOwnedBy(kosId, ownerId))) {
    fail('Kos tidak ditemukan', 404)
  }

  if (!roomId) {
    return roomRepository.create(kosId, fields)
  }

  const changedRows = await roomRepository.update(roomId, kosId, fields)
  if (changedRows === 0 && !(await roomRepository.existsInKos(roomId, kosId))) {
    fail('Tipe kamar tidak ditemukan', 404)
  }
  return roomId
}

async function remove(ownerId: number, roomId: number): Promise<void> {
  const room = await roomRepository.findOwned(roomId, ownerId)
  if (!room) {
    fail('Tipe kamar tidak ditemukan', 404)
  }
  if (await roomRepository.hasActiveBookings(roomId)) {
    fail('Tipe kamar masih memiliki booking aktif', 409)
  }
  await roomRepository.softDelete(roomId)
}

export const roomService = {
  availableUnits,
  save,
  remove,
}
