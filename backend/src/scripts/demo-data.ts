import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { execute, query, queryValue } from '#/db/query.ts'
import { addDays, addMonths, compactDate, todayUtc } from '#/helpers/date.ts'
import { hashPassword } from '#/helpers/password.ts'
import { randomHex } from '#/helpers/random.ts'
import { calculateQuote } from '#/modules/bookings/pricing.ts'
import { regionService } from '#/modules/regions/region.service.ts'
import { settingsService } from '#/modules/settings/settings.service.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import { withdrawalService } from '#/modules/withdrawals/withdrawal.service.ts'
import { getStorage } from '#/storage/storage.ts'
import fixtureCatalog from '../../database/fixtures/demo-catalog.json' with { type: 'json' }
import { placeholderPng } from './demo-png.ts'
import { SeededRandom } from './seeded-random.ts'

/**
 * Fills an empty database with demo owners, seekers, kos (with photos from
 * database/demo), room types, paid bookings, reviews and a withdrawal.
 */

/** An entry of `database/demo/kos.json`. Keys follow that file. */
interface CatalogItem {
  photos: string
  city: string
  district: string
  type: 'putra' | 'putri' | 'campur'
  price_monthly: number
  facilities: string[]
  files: string[]
}

interface DemoRoom {
  id: number
  price: number
  units: number
  activeBookings: number
}

const OWNERS: [name: string, email: string, bank: string][] = [
  ['Budi Santoso', 'pemilik@kost.local', 'BCA'],
  ['Siti Rahmawati', 'pemilik2@kost.local', 'Mandiri'],
  ['Andi Wijaya', 'pemilik3@kost.local', 'BRI'],
  ['Dewi Lestari', 'pemilik4@kost.local', 'BNI'],
  ['Rudi Hartono', 'pemilik5@kost.local', 'BCA'],
  ['Maya Puspita', 'pemilik6@kost.local', 'BSI'],
]

const SEEKER_NAMES = [
  'Sari Pencari', 'Rina Amelia', 'Fajar Nugroho', 'Intan Permata', 'Dimas Prakoso', 'Nadia Safitri', 'Rizky Ramadhan', 'Putri Ayu',
  'Yoga Pratama', 'Laras Wulandari', 'Bayu Saputra', 'Citra Kirana', 'Hendra Gunawan', 'Anisa Rahma', 'Galih Permana', 'Tasya Maharani',
]

const NAME_PREFIXES = ['Kos', 'Wisma', 'Griya', 'Rumah Kos', 'Pondok', 'Kost']

const NAME_WORDS = [
  'Kenanga', 'Cempaka', 'Flamboyan', 'Anggrek', 'Seruni', 'Kamboja', 'Teratai', 'Dahlia', 'Bougenville', 'Lavender', 'Nusa Indah', 'Asoka',
  'Kemuning', 'Sakura', 'Edelweis', 'Tulip', 'Jasmine', 'Cendana', 'Gardenia', 'Aster', 'Bintaro', 'Palem', 'Cemara', 'Pinus', 'Mahoni', 'Akasia',
  'Sentosa', 'Harmoni', 'Damai', 'Sejahtera', 'Lestari', 'Bahagia', 'Asri', 'Permai', 'Indah', 'Nyaman', 'Ceria', 'Pelangi', 'Mentari', 'Rembulan',
]

const STREETS = ['Kenari', 'Cendrawasih', 'Mangga', 'Rambutan', 'Kemuning', 'Merpati', 'Kutilang', 'Belimbing', 'Jambu', 'Nangka', 'Kelapa', 'Delima', 'Salak', 'Durian']

const NEARBY_PLACES = ['stasiun KRL', 'halte TransJakarta', 'stasiun MRT', 'pusat perbelanjaan', 'kampus', 'kawasan perkantoran', 'rumah sakit', 'minimarket 24 jam']

const REVIEWS: Record<number, string[]> = {
  5: [
    'Kamarnya bersih dan wangi, persis seperti di foto. Pemiliknya juga ramah dan cepat tanggap.',
    'Lokasi strategis, dekat ke mana-mana. AC dingin, kamar mandi bersih. Recommended!',
    'Betah banget di sini, lingkungannya tenang dan aman. Sudah perpanjang dua kali.',
    'Worth it untuk harganya. Fasilitas lengkap dan WiFi kencang buat kerja dari kamar.',
    'Pengelolanya responsif, ada kerusakan langsung diperbaiki. Mantap.',
  ],
  4: [
    'Overall nyaman, cuma parkiran agak sempit kalau malam.',
    'Kamar bersih dan rapi, sayang air panasnya kadang lama keluar.',
    'Lokasi enak, dekat tempat makan. Kamarnya sedikit lebih kecil dari bayangan tapi tetap nyaman.',
    'Pemilik baik, kamar sesuai foto. WiFi kadang lambat di jam sibuk.',
    'Tempatnya tenang dan aman, cocok buat yang kerja. Jemuran agak terbatas.',
  ],
  3: [
    'Cukup oke untuk harganya, tapi kebersihan area bersama perlu ditingkatkan.',
    'Kamar lumayan, hanya saja agak bising karena dekat jalan besar.',
    'Standar saja. Fasilitas sesuai deskripsi, tapi respon pemilik agak lama.',
  ],
}

const RULES_BY_TYPE = {
  putra: ['Khusus putra', 'Tamu perempuan dilarang masuk kamar'],
  putri: ['Khusus putri', 'Tamu laki-laki hanya sampai ruang tamu'],
  campur: ['Untuk putra dan putri', 'Pasangan wajib menunjukkan buku nikah'],
}

const EXTRA_RULES = [
  'Jam malam pukul 23.00', 'Dilarang merokok di dalam kamar', 'Tidak boleh membawa hewan peliharaan',
  'Tamu menginap wajib lapor pengelola', 'Jaga kebersihan dan ketenangan bersama', 'Listrik sudah termasuk biaya sewa',
]

/** Extra facilities and the chance (in %) that a kos has them. */
const COMMON_FACILITIES: [name: string, percent: number][] = [
  ['WiFi', 90], ['Parkir Motor', 80], ['CCTV', 65], ['Dapur Bersama', 50], ['Laundry', 30], ['Parkir Mobil', 20], ['Lemari', 60],
]

const ROOM_TYPES: [name: string, size: string, priceFactor: number][] = [
  ['Standar', '3x3 m', 1],
  ['Deluxe', '3x4 m', 1.25],
  ['Eksklusif', '4x4 m', 1.5],
]

const PAYMENT_ISSUERS = ['BCA', 'GoPay', 'OVO', 'DANA', 'Mandiri', 'ShopeePay']

const random = new SeededRandom(2027)

const DAY_MS = 24 * 60 * 60 * 1000

/** A moment some days (and a few random minutes) in the past. */
function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS - random.int(0, 600) * 60 * 1000)
}

/** A moment on a calendar date, at the given UTC hour. */
function atHour(date: string, hour: number): Date {
  return new Date(`${date}T${String(hour).padStart(2, '0')}:00:00Z`)
}

function bookingCode(moment: Date): string {
  return 'KS' + compactDate(moment) + randomHex(4).toUpperCase()
}

/** A random kelurahan code inside the given city and district names, or null. */
async function randomVillageCode(city: string, district: string): Promise<string | null> {
  const normalize = (value: string) => value.toLowerCase().replaceAll(' ', '')
  const cityCode = await queryValue<string>("SELECT code FROM regions WHERE LENGTH(code) = 5 AND REPLACE(LOWER(name), ' ', '') = ?", [normalize(city)])
  if (!cityCode) {
    return null
  }
  const districtCode = await queryValue<string>(
    "SELECT code FROM regions WHERE code LIKE ? AND LENGTH(code) = 8 AND REPLACE(LOWER(name), ' ', '') = ?",
    [`${cityCode}.%`, normalize(district)],
  )
  if (!districtCode) {
    return null
  }
  return queryValue<string>('SELECT code FROM regions WHERE code LIKE ? ORDER BY RAND() LIMIT 1', [`${districtCode}.%`])
}

async function createUsers(passwordHash: string) {
  const ownerIds: number[] = []
  for (const [index, [name, email, bank]] of OWNERS.entries()) {
    const result = await execute(
      `INSERT INTO users (role, name, email, phone, password_hash, bank_name, bank_account_no, bank_account_name, created_at)
       VALUES ('owner', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, '0812' + random.int(10_000_000, 99_999_999), passwordHash, bank, String(random.int(1_000_000_000, 2_000_000_000)), name, daysAgo(200 + index)],
    )
    ownerIds.push(result.insertId)
  }

  const seekerIds: number[] = []
  for (const [index, name] of SEEKER_NAMES.entries()) {
    const email = index === 0 ? 'pencari@kost.local' : `pencari${index + 1}@kost.local`
    const result = await execute("INSERT INTO users (role, name, email, phone, password_hash, created_at) VALUES ('seeker', ?, ?, ?, ?, ?)", [
      name,
      email,
      '0857' + random.int(10_000_000, 99_999_999),
      passwordHash,
      daysAgo(180 - index * 5),
    ])
    seekerIds.push(result.insertId)
  }

  return { ownerIds, seekerIds }
}

async function createKos(item: CatalogItem, ownerId: number, name: string, demoDir: string, facilityIds: Map<string, number>): Promise<number> {
  const extraRulesStart = random.int(0, 2)
  const rules = [...RULES_BY_TYPE[item.type], ...EXTRA_RULES.slice(extraRulesStart, extraRulesStart + 3)]
  const description =
    `${name} berada di kawasan ${item.district}, ${item.city}, hanya beberapa menit dari ${random.pick(NEARBY_PLACES)} dan ${random.pick(NEARBY_PLACES)}. ` +
    'Kamar bersih dan terawat dengan pencahayaan alami yang baik.\n\n' +
    `Cocok untuk ${random.pick(['mahasiswa', 'karyawan', 'mahasiswa dan karyawan', 'pekerja kantoran'])} ` +
    'yang mencari hunian nyaman, aman, dan dekat akses transportasi umum. Area bersama dibersihkan secara rutin.'
  const address =
    `Jl. ${random.pick(STREETS)} ${random.pick(['', 'II', 'III', 'Raya'])} No. ${random.int(1, 120)}, ` +
    `RT ${String(random.int(1, 12)).padStart(2, '0')}/RW ${String(random.int(1, 9)).padStart(2, '0')}`

  const regionCode = await randomVillageCode(item.city, item.district)
  const region = (await regionService.resolvePath(regionCode)) ?? { province: null, city: item.city, district: item.district, village: null }

  const result = await execute(
    `INSERT INTO kos (owner_id, name, type, description, rules, address, province, city, district, village, region_code, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [ownerId, name, item.type, description, rules.join('\n'), address.replace('  ', ' '), region.province, region.city, region.district, region.village, regionCode, daysAgo(random.int(3, 150))],
  )
  const kosId = result.insertId

  const facilities = new Set(item.facilities)
  for (const [facility, percent] of COMMON_FACILITIES) {
    if (random.chance(percent)) {
      facilities.add(facility)
    }
  }
  for (const facility of facilities) {
    const facilityId = facilityIds.get(facility)
    if (facilityId) {
      await execute('INSERT IGNORE INTO kos_facilities (kos_id, facility_id) VALUES (?, ?)', [kosId, facilityId])
    }
  }

  for (const [order, file] of item.files.entries()) {
    // Real photos from database/demo when present, otherwise a generated placeholder (committed fixture).
    const source = join(demoDir, 'photos', item.photos, file)
    const photo = existsSync(source)
      ? { body: readFileSync(source), extension: 'jpg', contentType: 'image/jpeg' }
      : { body: placeholderPng(kosId * 10 + order), extension: 'png', contentType: 'image/png' }
    const key = `uploads/properties/${randomHex(16)}.${photo.extension}`
    await getStorage().put(key, photo.body, photo.contentType)
    await execute('INSERT INTO kos_photos (kos_id, path, sort_order) VALUES (?, ?, ?)', [kosId, '/' + key, order])
  }

  return kosId
}

async function createRooms(kosId: number, basePrice: number): Promise<DemoRoom[]> {
  const typeCount = random.chance(35) ? 1 : random.chance(70) ? 2 : 3
  const rooms: DemoRoom[] = []
  for (const [index, [name, size, priceFactor]] of ROOM_TYPES.slice(0, typeCount).entries()) {
    const price = Math.round((basePrice * priceFactor) / 50_000) * 50_000
    const units = random.int(3, 10)
    const description = index === 0 ? 'Kamar nyaman dengan fasilitas lengkap.' : 'Kamar lebih luas dengan perabot tambahan.'
    const result = await execute('INSERT INTO room_types (kos_id, name, size, description, price_monthly, total_units) VALUES (?, ?, ?, ?, ?, ?)', [
      kosId,
      name,
      size,
      description,
      price,
      units,
    ])
    rooms.push({ id: result.insertId, price, units, activeBookings: 0 })
  }
  return rooms
}

/** Paid past bookings (with payments and some reviews). Returns how many were created. */
async function createPaidBookings(kosId: number, rooms: DemoRoom[], seekerIds: number[], feePercent: number): Promise<number> {
  const today = todayUtc()
  const usedSeekers = new Set<number>()
  let created = 0

  for (let remaining = random.int(1, 5); remaining > 0; remaining--) {
    const room = random.pick(rooms)
    const seekerId = random.pick(seekerIds)
    if (usedSeekers.has(seekerId) || room.activeBookings >= room.units - 1) {
      continue
    }
    usedSeekers.add(seekerId)

    const months = random.pick([1, 1, 3, 3, 6, 12])
    const startDate = addDays(today, -random.int(5, 140))
    const endDate = addMonths(startDate, months)
    if (endDate > today) {
      room.activeBookings++
    }

    const quote = calculateQuote(room.price, months, feePercent)
    const paidAt = new Date(atHour(startDate, 3).getTime() - random.int(1, 5) * DAY_MS)
    const code = bookingCode(paidAt)
    const booking = await execute(
      `INSERT INTO bookings (code, seeker_id, kos_id, room_type_id, start_date, months, end_date, price_monthly, subtotal, fee_percent,
         platform_fee, total, status, approved_at, payment_due_at, paid_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?, ?)`,
      [code, seekerId, kosId, room.id, startDate, months, endDate, quote.priceMonthly, quote.subtotal, quote.feePercent, quote.platformFee, quote.total, paidAt, paidAt, paidAt, paidAt],
    )
    created++

    const seekerName = (await queryValue<string>('SELECT name FROM users WHERE id = ?', [seekerId])) ?? ''
    await execute(
      `INSERT INTO payments (booking_id, partner_reference_no, reference_no, amount, status, expires_at, paid_at, payer_name, issuer_name, created_at)
       VALUES (?, ?, ?, ?, 'paid', ?, ?, ?, ?, ?)`,
      [booking.insertId, `${code}-1`, `DEMO-${code}-1`, quote.total, paidAt, paidAt, seekerName.toUpperCase(), random.pick(PAYMENT_ISSUERS), paidAt],
    )

    if (random.chance(75)) {
      const rating = random.pick([5, 5, 5, 4, 4, 4, 3])
      const reviewedAt = atHour(addDays(startDate, random.int(7, 30)), 3)
      await execute('INSERT INTO reviews (booking_id, kos_id, seeker_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
        booking.insertId,
        kosId,
        seekerId,
        rating,
        random.pick(REVIEWS[rating]),
        reviewedAt,
      ])
    }
  }
  return created
}

/** Open requests for the main demo owner, so the dashboard has something to act on. */
async function createOpenRequests(mainOwnerId: number, seekerIds: number[], feePercent: number, paymentWindowHours: number): Promise<void> {
  const rooms = await query<{ kos_id: number; room_id: number; price_monthly: number }>(
    `SELECT r.kos_id, r.id AS room_id, r.price_monthly
     FROM room_types r JOIN kos k ON k.id = r.kos_id
     WHERE k.owner_id = ? AND r.name = 'Standar'
     ORDER BY r.kos_id LIMIT 3`,
    [mainOwnerId],
  )
  const statuses = ['pending', 'awaiting_payment', 'pending'] as const
  const now = new Date()

  for (const [index, room] of rooms.entries()) {
    const status = statuses[index]
    const seekerId = index === 1 ? seekerIds[0] : seekerIds[2 + index]
    const quote = calculateQuote(room.price_monthly, 3, feePercent)
    const startDate = addDays(todayUtc(), 7 + index * 5)
    const isAwaitingPayment = status === 'awaiting_payment'

    await execute(
      `INSERT INTO bookings (code, seeker_id, kos_id, room_type_id, start_date, months, end_date, price_monthly, subtotal, fee_percent,
         platform_fee, total, status, note, approved_at, payment_due_at)
       VALUES (?, ?, ?, ?, ?, 3, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        bookingCode(now),
        seekerId,
        room.kos_id,
        room.room_id,
        startDate,
        addMonths(startDate, 3),
        quote.priceMonthly,
        quote.subtotal,
        quote.feePercent,
        quote.platformFee,
        quote.total,
        status,
        random.pick(['Saya karyawan, rencana masuk awal bulan.', 'Apakah bisa survei dulu hari Sabtu?', null]),
        isAwaitingPayment ? now : null,
        isAwaitingPayment ? new Date(now.getTime() + paymentWindowHours * 3600 * 1000) : null,
      ],
    )
  }
}

async function createPaidWithdrawal(ownerId: number): Promise<void> {
  const { balance } = await withdrawalService.getBalance(ownerId)
  if (balance <= 1_000_000) {
    return
  }
  const owner = await userRepository.findById(ownerId)
  await execute(
    `INSERT INTO withdrawals (owner_id, amount, bank_name, bank_account_no, bank_account_name, status, transfer_ref, created_at, processed_at)
     VALUES (?, ?, ?, ?, ?, 'paid', ?, ?, ?)`,
    [ownerId, 1_000_000, owner!.bankName, owner!.bankAccountNo, owner!.bankAccountName, 'TRF' + random.int(100_000, 999_999), daysAgo(10), daysAgo(9)],
  )
}

/**
 * Uses database/demo/kos.json (private, gitignored) when it exists, otherwise the committed
 * database/fixtures/demo-catalog.json with generated photos.
 */
export async function seedDemoData(demoDir: string, demoPassword: string): Promise<void> {
  const catalogFile = join(demoDir, 'kos.json')
  const catalog: CatalogItem[] = existsSync(catalogFile) ? JSON.parse(readFileSync(catalogFile, 'utf8')) : (fixtureCatalog as CatalogItem[])
  const settings = await settingsService.getSettings()

  const { ownerIds, seekerIds } = await createUsers(await hashPassword(demoPassword))
  const facilityRows = await query<{ id: number; name: string }>('SELECT id, name FROM facilities')
  const facilityIds = new Map(facilityRows.map((facility) => [facility.name, facility.id]))

  const usedNames = new Set<string>()
  let paidBookings = 0

  for (const [index, item] of catalog.entries()) {
    let name: string
    do {
      name = `${random.pick(NAME_PREFIXES)} ${random.pick(NAME_WORDS)} ${item.district}`
    } while (usedNames.has(name))
    usedNames.add(name)

    const kosId = await createKos(item, ownerIds[index % ownerIds.length], name, demoDir, facilityIds)
    const rooms = await createRooms(kosId, item.price_monthly)
    if (random.chance(80)) {
      paidBookings += await createPaidBookings(kosId, rooms, seekerIds, settings.platformFeePercent)
    }
  }

  await createOpenRequests(ownerIds[0], seekerIds, settings.platformFeePercent, settings.paymentWindowHours)
  await createPaidWithdrawal(ownerIds[0])

  console.log(
    `Data demo dibuat: ${catalog.length} kos, ${paidBookings} booking lunas ` +
      '(pemilik@kost.local / pencari@kost.local, password dari DEMO_PASSWORD)',
  )
}
