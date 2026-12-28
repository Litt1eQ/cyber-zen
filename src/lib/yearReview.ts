import {
  addDaysToNaiveDateKey,
  daysInMonth,
  parseNaiveDate,
  weekdayIndexMon0FromNaiveDateKey,
} from '@/lib/date'
import { resolveMeritLevelProgress } from '@/lib/meritLevel'
import { pixelsToCentimeters } from '@/lib/mouseDistance'
import { invoke } from '@tauri-apps/api/core'
import { COMMANDS } from '@/types/events'
import type { StatisticsAggregates } from '@/lib/statisticsAggregates'
import type { DailyStatsLite } from '@/types/merit'

// get_recent_days_lite returns today's live snapshot first, then history newest first.
export const REVIEW_DAY_LIMIT = 4000

export type YearReviewArchetype = 'dawn' | 'day' | 'evening' | 'night' | 'timeless'
export type YearReviewSeasonKey = 'spring' | 'summer' | 'autumn' | 'winter'
export type YearReviewInputStyle = 'keyboard' | 'mouse' | 'balanced'

export function resolveYearReviewArchetype(hour: number | null): YearReviewArchetype {
  if (hour === null) return 'timeless'
  if (hour < 5 || hour >= 22) return 'night'
  if (hour < 10) return 'dawn'
  if (hour < 17) return 'day'
  return 'evening'
}

function lateNightScore(hour: number, minute: number): number | null {
  if (hour >= 0 && hour < 5) return 60 + hour * 60 + minute
  if (hour === 23) return minute
  return null
}

function elapsedCalendarDays(year: number, end: string): number {
  const parts = parseNaiveDate(end)
  if (!parts) return 365
  const startUtc = Date.UTC(year, 0, 1)
  const endUtc = Date.UTC(parts.year, parts.month - 1, parts.day)
  return Math.max(1, Math.round((endUtc - startUtc) / 86_400_000) + 1)
}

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
  const weekdays = Array.from({ length: 7 }, (_, index) => ({ index, total: 0, active: 0 }))
  const hours = Array.from({ length: 24 }, (_, index) => historicalHours[index]?.total ?? 0)
  let total = 0
  let keyboard = 0
  let mouse = 0
  let mouseDistancePx = 0
  let streak = 0
  let streakStart = ''
  let longest = 0
  let longestRange: { start: string; end: string } | null = null
  let previous = ''
  let firstDay: string | null = null
  let bestDay: { date: string; total: number; keyboard: number; mouse: number } | null = null
  let latestNight: { date: string; hour: number; minute: number } | null = null
  let latestNightRank = -1

  for (const date of [...byDate.keys()].sort()) {
    const day = byDate.get(date)!
    if (!firstDay) firstDay = date
    const monthIndex = Number(date.slice(5, 7)) - 1
    const month = months[monthIndex]
    month.total += day.total
    month.active++

    const weekday = weekdayIndexMon0FromNaiveDateKey(date)
    if (weekday !== null) {
      weekdays[weekday].total += day.total
      weekdays[weekday].active++
    }

    total += day.total
    keyboard += day.keyboard
    mouse += day.mouse_single
    if (typeof day.mouse_move_distance_px === 'number' && Number.isFinite(day.mouse_move_distance_px) && day.mouse_move_distance_px > 0) {
      mouseDistancePx += day.mouse_move_distance_px
    }

    if (typeof day.last_event_at_ms === 'number' && Number.isFinite(day.last_event_at_ms) && day.last_event_at_ms > 0) {
      const dt = new Date(day.last_event_at_ms)
      const h = dt.getHours()
      const m = dt.getMinutes()
      const score = lateNightScore(h, m)
      if (score !== null && score > latestNightRank) {
        latestNightRank = score
        latestNight = { date, hour: h, minute: m }
      }
    }

    if (date === today) {
      day.hourly?.slice(0, 24).forEach((hour, index) => {
        hours[index] += hour.total
      })
    }

    if (addDaysToNaiveDateKey(previous, 1) === date) {
      streak += 1
    } else {
      streak = 1
      streakStart = date
    }
    if (streak > longest) {
      longest = streak
      longestRange = { start: streakStart, end: date }
    }
    previous = date

    if (!bestDay || day.total > bestDay.total) {
      bestDay = { date, total: day.total, keyboard: day.keyboard, mouse: day.mouse_single }
    }
  }

  const peak = Math.max(...hours)
  const peakHour = peak > 0 ? hours.indexOf(peak) : null
  const maxMonth = Math.max(...months.map(month => month.total))
  const bestMonth = months.findIndex(month => month.total === maxMonth)

  const seasons: Array<{ key: YearReviewSeasonKey; total: number; active: number }> = [
    { key: 'spring', total: months[2].total + months[3].total + months[4].total, active: months[2].active + months[3].active + months[4].active },
    { key: 'summer', total: months[5].total + months[6].total + months[7].total, active: months[5].active + months[6].active + months[7].active },
    { key: 'autumn', total: months[8].total + months[9].total + months[10].total, active: months[8].active + months[9].active + months[10].active },
    { key: 'winter', total: months[11].total + months[0].total + months[1].total, active: months[11].active + months[0].active + months[1].active },
  ]
  const maxSeason = Math.max(...seasons.map(season => season.total))
  const bestSeason: YearReviewSeasonKey | null = maxSeason > 0
    ? seasons.find(season => season.total === maxSeason)?.key ?? null
    : null

  const maxWeekday = Math.max(...weekdays.map(w => w.total))
  const bestWeekday = maxWeekday > 0 ? weekdays.findIndex(w => w.total === maxWeekday) : null

  const active = byDate.size
  const elapsedDays = elapsedCalendarDays(year, end)
  const activeRate = Math.min(1, active / elapsedDays)
  const avgPerActiveDay = active > 0 ? Math.round(total / active) : 0
  const mouseDistanceMeters = mouseDistancePx > 0 ? pixelsToCentimeters(mouseDistancePx, 96) / 100 : 0

  const levelProgress = resolveMeritLevelProgress(total)
  const meritLevel = {
    levelNumber: levelProgress.levelNumber,
    id: levelProgress.currentLevel.id,
    nameKey: levelProgress.currentLevel.nameKey,
    fallbackName: levelProgress.currentLevel.fallbackName,
  }

  const archetype = resolveYearReviewArchetype(peakHour)
  const inputStyle: YearReviewInputStyle =
    total <= 0
      ? 'balanced'
      : keyboard / total >= 0.65
        ? 'keyboard'
        : mouse / total >= 0.55
          ? 'mouse'
          : 'balanced'

  return {
    year,
    end,
    total,
    keyboard,
    mouse,
    active,
    longest,
    longestRange,
    bestDay,
    peakHour,
    hours,
    months,
    bestMonth,
    seasons,
    bestSeason,
    weekdays,
    bestWeekday,
    firstDay,
    elapsedDays,
    activeRate,
    avgPerActiveDay,
    mouseDistanceMeters,
    latestNight,
    meritLevel,
    archetype,
    inputStyle,
  }
}

export type YearReview = ReturnType<typeof computeYearReview>
