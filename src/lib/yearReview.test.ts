import { describe, expect, it, vi } from 'vitest'
import { invoke } from '@tauri-apps/api/core'
import { computeYearReview, loadYearReview, reviewYears } from './yearReview'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))

function day(date: string, total: number) {
  return { date, total, keyboard: total, mouse_single: 0 }
}

describe('year review', () => {
  it('uses the live day once, excludes future dates and cuts off at year boundaries', () => {
    const days = [
      { ...day('2026-01-01', 5), keyboard: 3, mouse_single: 2 },
      day('2026-01-01', 3), day('2026-01-02', 8), day('2025-12-31', 9), day('2023-01-01', 0),
    ]
    expect(reviewYears(days, '2026-01-01')).toEqual([2026, 2025])
    expect(computeYearReview(days, 2026, '2026-01-01')).toMatchObject({
      active: 1,
      longest: 1,
      longestRange: { start: '2026-01-01', end: '2026-01-01' },
      total: 5,
      keyboard: 3,
      mouse: 2,
      end: '2026-01-01',
      firstDay: '2026-01-01',
      elapsedDays: 1,
      activeRate: 1,
      avgPerActiveDay: 5,
      inputStyle: 'balanced',
    })
    expect(computeYearReview(days, 2025, '2026-01-01')).toMatchObject({
      total: 9,
      end: '2025-12-31',
      elapsedDays: 365,
      inputStyle: 'keyboard',
    })
  })

  it('counts leap days, gaps, zero days, seasons, weekdays, and the earliest tied peak', () => {
    const days = ['03-07', '03-05', '03-03', '03-01', '02-29', '02-28'].map(d => day('2024-' + d, 5))
    days.push(day('2024-03-02', 0))
    const review = computeYearReview(days, 2024, '2024-12-31')
    expect(review).toMatchObject({
      active: 6,
      longest: 3,
      longestRange: { start: '2024-02-28', end: '2024-03-01' },
      bestMonth: 2,
      bestSeason: 'spring',
      bestDay: { date: '2024-02-28', total: 5, keyboard: 5, mouse: 0 },
      peakHour: null,
      archetype: 'timeless',
      firstDay: '2024-02-28',
      elapsedDays: 366,
    })
    expect(review.months[1]).toEqual({ total: 10, active: 2 })
    expect(review.months[2]).toEqual({ total: 20, active: 4 })
    expect(review.seasons.find(s => s.key === 'spring')).toEqual({ key: 'spring', total: 20, active: 4 })
    expect(review.seasons.find(s => s.key === 'winter')).toEqual({ key: 'winter', total: 10, active: 2 })
  })

  it('combines historical hourly aggregates with today once, including midnight', async () => {
    const days = [
      { ...day('2026-02-02', 2), hourly: [day('', 2)] },
      { ...day('2026-02-01', 9), hourly: [] },
      day('2025-08-01', 1),
    ]
    vi.mocked(invoke).mockResolvedValueOnce({ hourly: [day('', 4), day('', 5)] })
    const rev2026 = await loadYearReview(days, 2026)
    expect(rev2026.peakHour).toBe(0)
    expect(rev2026.archetype).toBe('night')
    expect(rev2026.hours[0]).toBe(6)
    expect(rev2026.hours[1]).toBe(5)
    expect(invoke).toHaveBeenLastCalledWith('get_history_aggregates', {
      startKey: '2026-01-01', endKey: '2026-02-01',
    })
    vi.mocked(invoke).mockResolvedValueOnce({ hourly: [day('', 0), day('', 1)] })
    expect((await loadYearReview(days, 2025)).peakHour).toBe(1)
    expect(invoke).toHaveBeenLastCalledWith('get_history_aggregates', {
      startKey: '2025-01-01', endKey: '2025-12-31',
    })
  })

  it('tracks mouse distance, deepest late-night activity, input style, and merit realm', () => {
    const late23 = new Date(2026, 4, 10, 23, 45).getTime()
    const late02 = new Date(2026, 6, 12, 2, 18).getTime()
    const daytime = new Date(2026, 6, 13, 15, 20).getTime()
    const days = [
      { date: '2026-05-10', total: 10000, keyboard: 2000, mouse_single: 8000, mouse_move_distance_px: 100000, last_event_at_ms: late23 },
      { date: '2026-07-12', total: 15000, keyboard: 3000, mouse_single: 12000, mouse_move_distance_px: 200000, last_event_at_ms: late02 },
      { date: '2026-07-13', total: 5000, keyboard: 1000, mouse_single: 4000, last_event_at_ms: daytime },
    ]
    const review = computeYearReview(days, 2026, '2026-12-31')
    expect(review.inputStyle).toBe('mouse')
    expect(review.latestNight).toEqual({ date: '2026-07-12', hour: 2, minute: 18 })
    expect(review.mouseDistanceMeters).toBeCloseTo((300000 * 2.54) / 96 / 100, 3)
    expect(review.meritLevel.levelNumber).toBeGreaterThan(1)
  })

  it('keeps the current year available without inventing activity', () => {
    expect(reviewYears([], '2026-01-01')).toEqual([2026])
    expect(computeYearReview([day('2026-02-29', 1)], 2026, '2026-12-31')).toMatchObject({
      active: 0,
      longest: 0,
      longestRange: null,
      bestDay: null,
      bestSeason: null,
      bestWeekday: null,
      peakHour: null,
      firstDay: null,
      latestNight: null,
      mouseDistanceMeters: 0,
      total: 0,
    })
  })
})
