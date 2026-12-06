import { describe, expect, it } from 'vitest'
import { addDays, addMonths, compactDateInJakarta, isValidDate, sqlDateTimeToIso, todayInJakarta, toJakartaIso, toSqlDateTime } from '#/helpers/date.ts'

describe('date helpers (Asia/Jakarta)', () => {
  it('uses Jakarta time regardless of the server zone', () => {
    const lateEveningUtc = new Date('2026-01-31T18:30:00Z') // 01:30 on Feb 1st in Jakarta
    expect(todayInJakarta(lateEveningUtc)).toBe('2026-02-01')
    expect(toSqlDateTime(lateEveningUtc)).toBe('2026-02-01 01:30:00')
    expect(toJakartaIso(lateEveningUtc)).toBe('2026-02-01T01:30:00+07:00')
    expect(compactDateInJakarta(lateEveningUtc)).toBe('260201')
  })

  it('converts MySQL datetimes to ISO with offset', () => {
    expect(sqlDateTimeToIso('2026-03-04 05:06:07')).toBe('2026-03-04T05:06:07+07:00')
  })

  it('adds months with day clamping', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15')
    expect(addMonths('2026-05-31', 12)).toBe('2027-05-31')
  })

  it('adds days across months', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('validates real calendar dates only', () => {
    expect(isValidDate('2026-02-28')).toBe(true)
    expect(isValidDate('2026-02-30')).toBe(false)
    expect(isValidDate('2026-1-1')).toBe(false)
    expect(isValidDate('')).toBe(false)
  })
})
