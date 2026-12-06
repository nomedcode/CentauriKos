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
    kosCount: await propertyRepository.countForOwner(ownerId),
    totalUnits: await roomRepository.countTotalUnitsForOwner(ownerId),
    occupiedUnits: await bookingRepository.countOwnerOccupiedUnits(ownerId),
    pendingBookings: await bookingRepository.countOwnerPending(ownerId),
    ...(await withdrawalService.getBalance(ownerId)),
  }
}

async function getAdminStats() {
  return {
    owners: await userRepository.countByRole('owner'),
    seekers: await userRepository.countByRole('seeker'),
    kos: await propertyRepository.countActive(),
    paidBookings: await bookingRepository.countPaid(),
    gmv: await bookingRepository.sumPaidTotal(),
    feeRevenue: await bookingRepository.sumPaidPlatformFee(),
    pendingWithdrawals: await withdrawalRepository.countRequested(),
    pendingWithdrawalAmount: await withdrawalRepository.sumRequested(),
  }
}

export const dashboardService = {
  getOwnerStats,
  getAdminStats,
}
