import { Hono } from 'hono'
import { authRoutes, ownerBankRoutes } from '#/modules/auth/auth.routes.ts'
import { bookingRoutes } from '#/modules/bookings/booking.routes.ts'
import { adminStatsRoutes, ownerStatsRoutes } from '#/modules/dashboard/dashboard.routes.ts'
import { adminFacilityRoutes, facilityRoutes } from '#/modules/facilities/facility.routes.ts'
import { favoriteRoutes } from '#/modules/favorites/favorite.routes.ts'
import { newsletterRoutes } from '#/modules/newsletter/newsletter.routes.ts'
import { paymentRoutes } from '#/modules/payments/payment.routes.ts'
import { ownerPhotoRoutes } from '#/modules/photos/photo.routes.ts'
import { adminPropertyRoutes, ownerPropertyRoutes, propertyRoutes } from '#/modules/properties/property.routes.ts'
import { regionRoutes } from '#/modules/regions/region.routes.ts'
import { reviewRoutes } from '#/modules/reviews/review.routes.ts'
import { ownerRoomRoutes } from '#/modules/rooms/room.routes.ts'
import { adminSettingsRoutes, configRoutes } from '#/modules/settings/settings.routes.ts'
import { uploadRoutes } from '#/modules/uploads/upload.routes.ts'
import { adminUserRoutes } from '#/modules/users/user.routes.ts'
import { adminWithdrawalRoutes, ownerWithdrawalRoutes } from '#/modules/withdrawals/withdrawal.routes.ts'
import type { AppEnv } from '#/types/app-env.ts'

/** Every API route, mounted under /api. */
export const apiRoutes = new Hono<AppEnv>()

// Public and shared
apiRoutes.route('/config', configRoutes)
apiRoutes.route('/facilities', facilityRoutes)
apiRoutes.route('/regions', regionRoutes)
apiRoutes.route('/newsletter', newsletterRoutes)
apiRoutes.route('/auth', authRoutes)
apiRoutes.route('/uploads', uploadRoutes)
apiRoutes.route('/properties', propertyRoutes)
apiRoutes.route('/favorites', favoriteRoutes)
apiRoutes.route('/bookings', bookingRoutes)
apiRoutes.route('/payments', paymentRoutes)
apiRoutes.route('/reviews', reviewRoutes)

// Owner
apiRoutes.route('/owner/stats', ownerStatsRoutes)
apiRoutes.route('/owner/properties', ownerPropertyRoutes)
apiRoutes.route('/owner/photos', ownerPhotoRoutes)
apiRoutes.route('/owner/rooms', ownerRoomRoutes)
apiRoutes.route('/owner/bank', ownerBankRoutes)
apiRoutes.route('/owner/withdrawals', ownerWithdrawalRoutes)

// Admin
apiRoutes.route('/admin/stats', adminStatsRoutes)
apiRoutes.route('/admin/users', adminUserRoutes)
apiRoutes.route('/admin/properties', adminPropertyRoutes)
apiRoutes.route('/admin/withdrawals', adminWithdrawalRoutes)
apiRoutes.route('/admin/facilities', adminFacilityRoutes)
apiRoutes.route('/admin/settings', adminSettingsRoutes)
