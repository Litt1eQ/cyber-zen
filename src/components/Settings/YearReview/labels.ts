import type { TFunction } from 'i18next'
import { formatMonthLabelForLocale } from '@/lib/date'
import type { YearReview } from '@/lib/yearReview'

function theme(hour: number | null) {
  if (hour === null) return 'timeless'
  if (hour < 5 || hour >= 22) return 'night'
  if (hour < 10) return 'dawn'
  if (hour < 17) return 'day'
  return 'evening'
}

export function reviewLabels(review: YearReview, locale: string, t: TFunction) {
  const { year, peakHour, bestDay } = review
  const hour = (value: number) => String(value % 24).padStart(2, '0') + ':00'
  return {
    title: t('yearReview.title'),
    totalLabel: t('yearReview.total'),
    monthChart: t('yearReview.monthChart'),
    theme: t(`yearReview.${theme(peakHour)}`),
    range: `${year}.01.01 — ${review.end.replace(/-/g, '.')}`,
    total: review.total.toLocaleString(locale),
    metrics: [
      { label: t('yearReview.active'), value: String(review.active) },
      { label: t('yearReview.longest'), value: String(review.longest) },
      { label: t('yearReview.bestDay'), value: bestDay?.total.toLocaleString(locale) ?? '—', date: bestDay?.date.slice(5).replace('-', '.') },
    ],
    details: [
      { label: t('yearReview.keyboard'), value: review.keyboard.toLocaleString(locale) },
      { label: t('yearReview.mouse'), value: review.mouse.toLocaleString(locale) },
      { label: t('yearReview.peakHour'), value: peakHour == null ? '—' : `${hour(peakHour)}–${hour(peakHour + 1)}` },
    ],
    months: review.months.map(({ active, total }, index) => {
      const month = formatMonthLabelForLocale({ year, month: index + 1 }, locale)
      return {
        month,
        future: index >= Number(review.end.slice(5, 7)),
        ratio: total / (review.months[review.bestMonth].total || 1),
        detail: t('yearReview.monthDetail', { month, active, total: total.toLocaleString(locale) }),
      }
    }),
  }
}

export type ReviewLabels = ReturnType<typeof reviewLabels>
