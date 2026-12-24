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
      active: 1, longest: 1, total: 5, keyboard: 3, mouse: 2, end: '2026-01-01',
    })
    expect(computeYearReview(days, 2025, '2026-01-01')).toMatchObject({ total: 9, end: '2025-12-31' })
  })

  it('counts leap days, gaps, zero days, and the earliest tied peak', () => {
    const days = ['03-07', '03-05', '03-03', '03-01', '02-29', '02-28'].map(d => day('2024-' + d, 5))
    days.push(day('2024-03-02', 0))
    const review = computeYearReview(days, 2024, '2024-12-31')
    expect(review).toMatchObject({
      active: 6, longest: 3, bestMonth: 2, bestDay: { date: '2024-02-28', total: 5 }, peakHour: null,
    })
    expect(review.months[1]).toEqual({ total: 10, active: 2 })
    expect(review.months[2]).toEqual({ total: 20, active: 4 })
  })

  it('combines historical hourly aggregates with today once, including midnight', async () => {
    const days = [
      { ...day('2026-02-02', 2), hourly: [day('', 2)] },
      { ...day('2026-02-01', 9), hourly: [] },
      day('2025-08-01', 1),
    ]
    vi.mocked(invoke).mockResolvedValueOnce({ hourly: [day('', 4), day('', 5)] })
    expect((await loadYearReview(days, 2026)).peakHour).toBe(0)
    expect(invoke).toHaveBeenLastCalledWith('get_history_aggregates', {
      startKey: '2026-01-01', endKey: '2026-02-01',
    })
    vi.mocked(invoke).mockResolvedValueOnce({ hourly: [day('', 0), day('', 1)] })
    expect((await loadYearReview(days, 2025)).peakHour).toBe(1)
    expect(invoke).toHaveBeenLastCalledWith('get_history_aggregates', {
      startKey: '2025-01-01', endKey: '2025-12-31',
    })
  })

  it('keeps the current year available without inventing activity', () => {
    expect(reviewYears([], '2026-01-01')).toEqual([2026])
    expect(computeYearReview([day('2026-02-29', 1)], 2026, '2026-12-31')).toMatchObject({
      active: 0, longest: 0, bestDay: null, peakHour: null, total: 0,
    })
  })
})
