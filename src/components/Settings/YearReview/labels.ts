import type { TFunction } from 'i18next'
import { formatMonthLabelForLocale, formatWeekdayLabelForLocale } from '@/lib/date'
import type { YearReview } from '@/lib/yearReview'
import { sceneForArchetype } from './themes'

function formatHour(value: number) {
  return String(value % 24).padStart(2, '0') + ':00'
}

function formatShortDate(date: string) {
  return date.slice(5).replace('-', '.')
}

function formatWeekdayMon0(weekdayIndexMon0: number, locale: string) {
  // 2024-01-01 is a Monday
  const date = new Date(2024, 0, 1 + weekdayIndexMon0, 12)
  return formatWeekdayLabelForLocale(date, locale)
}

export function reviewLabels(review: YearReview, locale: string, t: TFunction) {
  const { year, peakHour, bestDay, archetype } = review
  const defaultScene = sceneForArchetype(archetype)
  const meritLevelName = t(review.meritLevel.nameKey, { defaultValue: review.meritLevel.fallbackName })
  const meritLevelBadge = t('yearReview.story.realmBadge', {
    level: review.meritLevel.levelNumber,
    name: meritLevelName,
  })

  const peakHourWindow = peakHour == null ? '—' : `${formatHour(peakHour)}–${formatHour(peakHour + 1)}`
  const maxHour = Math.max(...review.hours, 1)
  const hours = review.hours.map((count, index) => {
    const window = `${formatHour(index)}–${formatHour(index + 1)}`
    return {
      hour: index,
      label: String(index).padStart(2, '0'),
      window,
      count,
      ratio: count / maxHour,
      isPeak: peakHour === index,
      detail: t('yearReview.story.hourDetail', { window, total: count.toLocaleString(locale) }),
    }
  })

  const maxSeason = Math.max(...review.seasons.map(s => s.total), 1)
  const seasons = review.seasons.map(season => ({
    key: season.key,
    label: t(`yearReview.seasons.${season.key}`),
    total: season.total,
    totalFormatted: season.total.toLocaleString(locale),
    active: season.active,
    ratio: season.total / maxSeason,
    isBest: review.bestSeason === season.key,
  }))

  const keyboardPercent = review.total > 0 ? Math.round((review.keyboard / review.total) * 100) : 50
  const mousePercent = review.total > 0 ? Math.max(0, 100 - keyboardPercent) : 50

  let mouseDistanceDisplay: string | null = null
  let mouseDistanceMetaphor: string | null = null
  if (review.mouseDistanceMeters >= 1) {
    if (review.mouseDistanceMeters >= 1000) {
      const km = (review.mouseDistanceMeters / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })
      mouseDistanceDisplay = t('yearReview.story.mouseDistanceKm', { value: km })
    } else {
      const meters = Math.round(review.mouseDistanceMeters).toLocaleString(locale)
      mouseDistanceDisplay = t('yearReview.story.mouseDistanceMeters', { value: meters })
    }

    if (review.mouseDistanceMeters >= 400) {
      const laps = (review.mouseDistanceMeters / 400).toLocaleString(locale, { maximumFractionDigits: 1 })
      mouseDistanceMetaphor = t('yearReview.story.mouseDistanceLaps', { laps })
    } else if (review.mouseDistanceMeters >= 28) {
      const courts = (review.mouseDistanceMeters / 28).toLocaleString(locale, { maximumFractionDigits: 1 })
      mouseDistanceMetaphor = t('yearReview.story.mouseDistanceCourts', { courts })
    } else {
      mouseDistanceMetaphor = t('yearReview.story.mouseDistanceShort')
    }
  }

  const latestNight = review.latestNight
    ? {
        date: formatShortDate(review.latestNight.date),
        time: `${String(review.latestNight.hour).padStart(2, '0')}:${String(review.latestNight.minute).padStart(2, '0')}`,
      }
    : null

  const months = review.months.map(({ active, total }, index) => {
    const month = formatMonthLabelForLocale({ year, month: index + 1 }, locale)
    return {
      month,
      active,
      total,
      future: index >= Number(review.end.slice(5, 7)),
      ratio: total / (review.months[review.bestMonth].total || 1),
      detail: t('yearReview.monthDetail', { month, active, total: total.toLocaleString(locale) }),
    }
  })

  return {
    title: t('yearReview.title'),
    totalLabel: t('yearReview.total'),
    monthChart: t('yearReview.monthChart'),
    archetype,
    defaultScene,
    theme: t(`yearReview.${archetype}`),
    epigram: t(`yearReview.epigrams.${archetype}`),
    meritLevelName,
    meritLevelNumber: review.meritLevel.levelNumber,
    meritLevelBadge,
    range: `${year}.01.01 — ${review.end.replace(/-/g, '.')}`,
    firstDayDisplay: review.firstDay ? review.firstDay.replace(/-/g, '.') : null,
    activePercent: Math.round(review.activeRate * 100),
    avgPerActiveDay: review.avgPerActiveDay.toLocaleString(locale),
    longestRangeDisplay: review.longestRange
      ? t('yearReview.story.streakRange', {
          start: formatShortDate(review.longestRange.start),
          end: formatShortDate(review.longestRange.end),
        })
      : null,
    total: review.total.toLocaleString(locale),
    peakHourWindow,
    bestMonthLabel: months[review.bestMonth]?.month ?? '',
    bestSeasonLabel: review.bestSeason ? t(`yearReview.seasons.${review.bestSeason}`) : null,
    bestWeekdayLabel: review.bestWeekday != null ? formatWeekdayMon0(review.bestWeekday, locale) : null,
    keyboardPercent,
    mousePercent,
    inputStyleTitle: t(`yearReview.inputStyles.${review.inputStyle}`),
    inputStyleDesc: t(`yearReview.inputStyles.${review.inputStyle}Desc`),
    mouseDistanceDisplay,
    mouseDistanceMetaphor,
    latestNight,
    hours,
    seasons,
    metrics: [
      { label: t('yearReview.active'), value: String(review.active) },
      { label: t('yearReview.longest'), value: String(review.longest) },
      {
        label: t('yearReview.bestDay'),
        value: bestDay?.total.toLocaleString(locale) ?? '—',
        date: bestDay ? formatShortDate(bestDay.date) : undefined,
      },
    ],
    details: [
      { label: t('yearReview.keyboard'), value: review.keyboard.toLocaleString(locale) },
      { label: t('yearReview.mouse'), value: review.mouse.toLocaleString(locale) },
      { label: t('yearReview.peakHour'), value: peakHourWindow },
    ],
    months,
  }
}

export type ReviewLabels = ReturnType<typeof reviewLabels>
