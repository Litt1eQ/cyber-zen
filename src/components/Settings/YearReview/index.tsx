import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { invoke } from '@tauri-apps/api/core'
import { ArrowRight, Clock3, Keyboard, Mouse, RefreshCw, X } from 'lucide-react'
import landscape from '@/assets/year-review.webp'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { loadYearReview, REVIEW_DAY_LIMIT, reviewYears, type YearReview } from '@/lib/yearReview'
import { COMMANDS } from '@/types/events'
import type { DailyStatsLite } from '@/types/merit'
import { reviewLabels, type ReviewLabels } from './labels'
import { SharePoster } from './SharePoster'

const noticeKey = 'cyberzen.yearReview.seen'

function markSeen(year: string) {
  try {
    localStorage.setItem(noticeKey, year)
  } catch {
    // Opening the review should still work without persistent storage.
  }
}

export function YearReviewNotice({ today, onOpen }: { today?: string; onOpen: () => void }) {
  const { t } = useTranslation()
  const year = today?.slice(0, 4)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(noticeKey)
    } catch {
      return null
    }
  })
  if (!year || year === dismissed) return null

  function dismiss() {
    if (!year) return
    setDismissed(year)
    markSeen(year)
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#e7dcc8] bg-[#fbefda] text-[#174d49] shadow-sm" data-no-drag>
      <img src={landscape} alt="" className="absolute right-0 top-0 h-full w-2/3 object-cover object-[center_11%]" />
      <button
        type="button"
        className="group relative flex w-full flex-col gap-2 bg-linear-to-r from-[#fbefda] from-35% to-transparent to-65% px-5 py-4 text-left"
        onClick={() => { dismiss(); onOpen() }}
      >
        <span className="font-serif text-lg font-bold">{t('yearReview.notice', { year })}</span>
        <span className="flex items-center gap-1.5 text-xs font-medium">
          {t('yearReview.open')} <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
        </span>
      </button>
      <button type="button" aria-label={t('common.close')} className="absolute top-2 right-2 rounded-full bg-white/70 p-1 hover:bg-white" onClick={dismiss}>
        <X size={14} />
      </button>
    </div>
  )
}

function MonthChart({ months, bestMonth }: { months: ReviewLabels['months']; bestMonth: number }) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState(bestMonth)
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white px-5 pt-3 pb-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-sm font-semibold">{t('yearReview.monthChart')}</h2>
        <p className="text-xs text-[#a3482c] tabular-nums" aria-live="polite">{months[selected].detail}</p>
      </div>
      <div className="mt-3 flex">
        {months.map(({ month, detail, ratio, future }, i) => (
          <button
            type="button" key={month} disabled={future} aria-label={future ? month : detail} aria-pressed={selected === i}
            onClick={() => setSelected(i)}
            className="group flex min-w-0 flex-1 disabled:opacity-50 flex-col items-center gap-2 rounded-md text-xs text-slate-500 aria-pressed:font-semibold aria-pressed:text-[#a3482c]"
          >
            <span className="flex h-16 [@media(max-height:640px)]:h-12 w-1/2 max-w-8 items-end rounded-t-md bg-[#f3f6f5]">
              <span
                className="w-full rounded-t-md bg-[#78a8a1] transition-colors group-hover:bg-[#36746d] group-aria-pressed:bg-[#df7046]"
                style={{ height: ratio ? `max(3px, ${ratio * 100}%)` : '0' }}
              />
            </span>
            {month}
          </button>
        ))}
      </div>
    </section>
  )
}

function Review({ review, years, onYearChange, onRefresh }: {
  review: YearReview
  years: number[]
  onYearChange: (year: number) => void
  onRefresh: () => void
}) {
  const { t, i18n } = useTranslation()
  const { year } = review
  const labels = useMemo(() => reviewLabels(review, i18n.language, t), [review, i18n.language, t])
  return (
    <div className="space-y-4 [@media(max-height:640px)]:space-y-3 text-[#183e3d]" data-no-drag>
      <div className="flex items-center gap-3">
        <h1 className="mr-auto text-xl font-bold text-slate-900">{labels.title}</h1>
        <Select value={String(year)} onValueChange={value => onYearChange(Number(value))}>
          <SelectTrigger aria-label={t('yearReview.year')} className="h-9 w-24"><SelectValue /></SelectTrigger>
          <SelectContent>
            {years.map(value => <SelectItem key={value} value={String(value)}>{value}</SelectItem>)}
          </SelectContent>
        </Select>
        {review.total > 0 ? (
          <SharePoster labels={labels} year={year} bestMonth={review.bestMonth} />
        ) : (
          <Button variant="outline" size="sm" onClick={onRefresh}>{t('common.refresh')}</Button>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#e6decd] bg-[#fffaf1] shadow-sm">
        <div className="relative flex min-h-48 flex-col justify-center gap-2 px-6 py-4 [@media(max-height:640px)]:min-h-40 [@media(min-height:641px)_and_(min-width:900px)]:min-h-64 min-[900px]:px-9">
          <img src={landscape} className="absolute inset-0 size-full object-cover object-[center_13%]" alt="" />
          <div className="absolute inset-0 bg-linear-to-r from-[#fff2db]/80 via-[#fff2db]/40 to-transparent" />
          <div className="relative text-[11px] font-semibold tracking-widest text-[#805938]">{labels.range}</div>
          <h2 className="relative font-serif text-2xl font-bold tracking-wide min-[900px]:text-3xl">
            {review.total ? labels.theme : t('yearReview.empty')}
          </h2>
          {review.total ? (
            <div className="relative mt-3">
              <div className="text-xs font-medium">{t('yearReview.total')}</div>
              <div className="mt-1 font-serif text-4xl font-bold tabular-nums min-[900px]:text-5xl">{labels.total}</div>
            </div>
          ) : <p className="relative text-sm">{t('yearReview.emptyHint')}</p>}
        </div>
        {review.total > 0 && (
          <dl className="grid grid-cols-3 divide-x divide-[#e6decd] py-4 [@media(max-height:640px)]:py-2 text-center">
            {labels.metrics.map(({ value, label, date }) => (
              <div key={label}>
                <dt className="text-xs text-[#726654]">{label} {date && <span>· {date}</span>}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      {review.total > 0 && (
        <>
          <MonthChart key={year} months={labels.months} bestMonth={review.bestMonth} />
          <dl className="grid grid-cols-3 gap-3">
            {labels.details.map(({ label, value }, index) => {
              const Icon = [Keyboard, Mouse, Clock3][index]
              return (
                <div key={label} className="rounded-xl border border-slate-200/80 bg-white p-3.5 [@media(max-height:640px)]:p-2.5">
                  <dt className="flex items-center gap-2 text-xs text-slate-500"><Icon size={16} />{label}</dt>
                  <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
                </div>
              )
            })}
          </dl>
        </>
      )}
    </div>
  )
}

export function YearReviewTab({ today }: { today?: string }) {
  const { t } = useTranslation()
  const [days, setDays] = useState<DailyStatsLite[]>([])
  const [selected, setSelected] = useState<number>()
  const [review, setReview] = useState<YearReview>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Keep a snapshot while reading and exporting, even if clicks generate new merit.
  useEffect(() => {
    let cancelled = false
    setDays([])
    setFailed(false)
    setReview(undefined)
    invoke<DailyStatsLite[]>(COMMANDS.GET_RECENT_DAYS_LITE, { days: REVIEW_DAY_LIMIT })
      .then(result => {
        if (cancelled) return
        if (result.length) {
          markSeen(result[0].date.slice(0, 4))
          setDays(result)
        } else {
          setFailed(true)
        }
      })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [today, attempt])

  const years = useMemo(() => days.length ? reviewYears(days, days[0].date) : [], [days])
  const year = selected && years.includes(selected) ? selected : years[0]
  useEffect(() => {
    if (!year) return
    let cancelled = false
    loadYearReview(days, year)
      .then(result => { if (!cancelled) setReview(result) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [days, year])

  const refresh = () => setAttempt(value => value + 1)
  if (failed) return (
    <div role="alert" className="flex items-center gap-3 text-sm">
      {t('yearReview.loadError')}
      <Button variant="outline" size="sm" onClick={refresh}>
        <RefreshCw size={14} className="mr-2" />{t('common.refresh')}
      </Button>
    </div>
  )
  if (!review || review.year !== year) return <p className="text-sm text-slate-500">{t('common.loading')}</p>
  return <Review review={review} years={years} onYearChange={setSelected} onRefresh={refresh} />
}
