import { expireOverdueBookings } from '#/modules/bookings/booking-expiry.ts'
import { bookingRepository } from '#/modules/bookings/booking.repository.ts'
import { propertyRepository } from '#/modules/properties/property.repository.ts'
import { roomRepository } from '#/modules/rooms/room.repository.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import { withdrawalRepository } from '#/modules/withdrawals/withdrawal.repository.ts'
import { withdrawalService } from '#/modules/withdrawals/withdrawal.service.ts'

async function getOwnerStats(ownerId: number) {
  await expireOverdueBookings()
  return {
    kos_count: await propertyRepository.countForOwner(ownerId),
    total_units: await roomRepository.countTotalUnitsForOwner(ownerId),
    occupied_units: await bookingRepository.countOwnerOccupiedUnits(ownerId),
    pending_bookings: await bookingRepository.countOwnerPending(ownerId),
    ...(await withdrawalService.getBalance(ownerId)),
  }
}

async function getAdminStats() {
  return {
    owners: await userRepository.countByRole('owner'),
    seekers: await userRepository.countByRole('seeker'),
    kos: await propertyRepository.countActive(),
    paid_bookings: await bookingRepository.countPaid(),
    gmv: await bookingRepository.sumPaidTotal(),
    fee_revenue: await bookingRepository.sumPaidPlatformFee(),
    pending_withdrawals: await withdrawalRepository.countRequested(),
    pending_withdrawal_amount: await withdrawalRepository.sumRequested(),
  }
}

export const dashboardService = {
  getOwnerStats,
  getAdminStats,
}
