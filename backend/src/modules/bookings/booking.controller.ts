import { z } from 'zod'
import { todayUtc } from '#/helpers/date.ts'
import { factory } from '#/helpers/factory.ts'
import { readPage } from '#/helpers/pagination.ts'
import { readSort } from '#/helpers/sorting.ts'
import { readColumnFilters } from '#/helpers/column-filters.ts'
import { queryInt, queryString } from '#/helpers/request.ts'
import { optionalString, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { BOOKING_STATUSES } from './booking.constants.ts'
import type { BookingStatus } from './booking.constants.ts'
import { bookingService } from './booking.service.ts'

const BOOKING_PAGE_SIZE = 20

const BOOKING_SORT_COLUMNS = {
  code: 'b.code',
  kos: 'k.name',
  room: 'r.name',
  seeker: 's.name',
  startDate: 'b.start_date',
  months: 'b.months',
  subtotal: 'b.subtotal',
  total: 'b.total',
  platformFee: 'b.platform_fee',
  status: 'b.status',
  createdAt: 'b.created_at',
}
// `status` has its own parameter (an exact status value), so it is not listed here.
const BOOKING_FILTER_COLUMNS = {
  code: { sql: 'b.code', match: 'contains' },
  kos: { sql: 'k.name', match: 'contains' },
  room: { sql: 'r.name', match: 'contains' },
  seeker: { sql: 's.name', match: 'contains' },
} as const
const BOOKING_SORT = { defaultKey: 'createdAt', defaultDirection: 'desc', tiebreaker: 'b.id' } as const

const createBookingSchema = z.object({
  roomTypeId: requiredInt('Tipe kamar', { min: 1 }),
  months: requiredInt('Durasi', { min: 1, max: 12 }),
  startDate: requiredString('Tanggal mulai', 10),
  note: optionalString('note', 1000),
})

const bookingIdSchema = z.object({
  id: requiredInt('id', { min: 1 }),
})

const rejectBookingSchema = z.object({
  id: requiredInt('id', { min: 1 }),
  reason: requiredString('Alasan', 500),
})

export const quote = factory.createHandlers(async (c) => {
  const months = Math.min(12, Math.max(1, queryInt(c, 'months', 1)))
  const startDate = queryString(c, 'startDate') || todayUtc()
  return c.json(await bookingService.getQuote(queryInt(c, 'roomTypeId'), months, startDate))
})

export const list = factory.createHandlers(async (c) => {
  const status = queryString(c, 'status') as BookingStatus
  const kosId = queryInt(c, 'kosId')
  const bookings = await bookingService.list(currentUser(c), {
    status: BOOKING_STATUSES.includes(status) ? status : null,
    kosId: kosId > 0 ? kosId : null,
    search: queryString(c, 'q'),
    columns: readColumnFilters(c, BOOKING_FILTER_COLUMNS),
  }, readPage(c, BOOKING_PAGE_SIZE), readSort(c, BOOKING_SORT_COLUMNS, BOOKING_SORT))
  return c.json(bookings)
})

export const detail = factory.createHandlers(async (c) => {
  return c.json(await bookingService.getDetail(queryInt(c, 'id'), currentUser(c)))
})

export const create = factory.createHandlers(validateJson(createBookingSchema), async (c) => {
  const input = c.req.valid('json')
  const booking = await bookingService.create(currentUser(c), {
    roomTypeId: input.roomTypeId,
    months: input.months,
    startDate: input.startDate,
    note: input.note,
  })
  return c.json(booking)
})

export const approve = factory.createHandlers(validateJson(bookingIdSchema), async (c) => {
  return c.json(await bookingService.approve(currentUser(c), c.req.valid('json').id))
})

export const reject = factory.createHandlers(validateJson(rejectBookingSchema), async (c) => {
  const input = c.req.valid('json')
  return c.json(await bookingService.reject(currentUser(c), input.id, input.reason))
})

export const cancel = factory.createHandlers(validateJson(bookingIdSchema), async (c) => {
  return c.json(await bookingService.cancel(currentUser(c), c.req.valid('json').id))
})
