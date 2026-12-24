import { addDaysToNaiveDateKey, daysInMonth, parseNaiveDate } from '@/lib/date'
import { invoke } from '@tauri-apps/api/core'
import { COMMANDS } from '@/types/events'
import type { StatisticsAggregates } from '@/lib/statisticsAggregates'
import type { DailyStatsLite } from '@/types/merit'

// get_recent_days_lite returns today's live snapshot first, then history newest first.
export const REVIEW_DAY_LIMIT = 4000

export function reviewYears(days: DailyStatsLite[], today: string) {
  const current = Number(today.slice(0, 4))
  const years = new Set([current])
  for (const day of days) {
    const date = parseNaiveDate(day.date)
    if (date && day.date <= today && day.total > 0) years.add(date.year)
  }
  // If the query hit its limit, the oldest calendar year may be incomplete.
  const oldest = days[REVIEW_DAY_LIMIT - 1]?.date
  if (oldest && !oldest.endsWith('-01-01')) years.delete(Number(oldest.slice(0, 4)))
  return [...years].sort((a, b) => b - a)
}

// Historical lite rows omit the hourly table. Read it through yesterday,
// then add only the live snapshot so today's events are never counted twice.
export async function loadYearReview(days: DailyStatsLite[], year: number) {
  const today = days[0].date
  const startKey = `${year}-01-01`
  const endKey = today > `${year}-12-31` ? `${year}-12-31` : addDaysToNaiveDateKey(today, -1)!
  const hasHistory = days.some(day => day.date >= startKey && day.date <= endKey && day.total > 0)
  const history = hasHistory
    ? await invoke<StatisticsAggregates>(COMMANDS.GET_HISTORY_AGGREGATES, { startKey, endKey })
    : null
  return computeYearReview(days, year, today, history?.hourly)
}

export function computeYearReview(
  days: DailyStatsLite[],
  year: number,
  today: string,
  historicalHours: StatisticsAggregates['hourly'] = [],
) {
  const end = today < `${year}-12-31` ? today : `${year}-12-31`
  const byDate = new Map<string, DailyStatsLite>()
  for (const day of days) {
    if (day.date > end || day.total <= 0 || byDate.has(day.date)) continue
    const date = parseNaiveDate(day.date)
    if (date?.year === year && date.day <= daysInMonth(date)) byDate.set(day.date, day)
  }

  const months = Array.from({ length: 12 }, () => ({ total: 0, active: 0 }))
  const hours = Array.from({ length: 24 }, (_, index) => historicalHours[index]?.total ?? 0)
  let total = 0
  let keyboard = 0
  let mouse = 0
  let streak = 0
  let longest = 0
  let previous = ''
  let bestDay: { date: string; total: number } | null = null

  for (const date of [...byDate.keys()].sort()) {
    const day = byDate.get(date)!
    const month = months[Number(date.slice(5, 7)) - 1]
    month.total += day.total
    month.active++
    total += day.total
    keyboard += day.keyboard
    mouse += day.mouse_single
    if (date === today) {
      day.hourly?.slice(0, 24).forEach((hour, index) => {
        hours[index] += hour.total
      })
    }
    streak = addDaysToNaiveDateKey(previous, 1) === date ? streak + 1 : 1
    longest = Math.max(longest, streak)
    previous = date
    if (!bestDay || day.total > bestDay.total) bestDay = { date, total: day.total }
  }

  const peak = Math.max(...hours)
  const peakHour = peak > 0 ? hours.indexOf(peak) : null
  const maxMonth = Math.max(...months.map(month => month.total))
  const bestMonth = months.findIndex(month => month.total === maxMonth)
  return { year, end, total, keyboard, mouse, active: byDate.size, longest, bestDay, peakHour, months, bestMonth }
}

export type YearReview = ReturnType<typeof computeYearReview>
