import { describe, expect, it } from 'vitest'
import { addDays, addMonths, compactDate, isValidDate, todayUtc, toIsoWithOffset } from '#/helpers/date.ts'

describe('date helpers (UTC)', () => {
  it('uses UTC regardless of the process time zone', () => {
    const moment = new Date('2026-01-31T18:30:45.123Z')
    expect(todayUtc(moment)).toBe('2026-01-31')
    expect(compactDate(moment)).toBe('260131')
    expect(toIsoWithOffset(moment)).toBe('2026-01-31T18:30:45+00:00')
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
