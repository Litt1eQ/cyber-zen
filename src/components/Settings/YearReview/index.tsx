import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { invoke } from '@tauri-apps/api/core'
import { ArrowRight, BookOpen, LayoutGrid, RefreshCw, X } from 'lucide-react'
import landscape from '@/assets/year-review.webp'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { loadYearReview, REVIEW_DAY_LIMIT, reviewYears, type YearReview } from '@/lib/yearReview'
import { COMMANDS } from '@/types/events'
import type { DailyStatsLite } from '@/types/merit'
import { reviewLabels } from './labels'
import { OverviewMode } from './OverviewMode'
import { SharePoster } from './SharePoster'
import { StoryMode } from './StoryMode'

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

function Review({ review, years, onYearChange, onRefresh }: {
  review: YearReview
  years: number[]
  onYearChange: (year: number) => void
  onRefresh: () => void
}) {
  const { t, i18n } = useTranslation()
  const { year } = review
  const [mode, setMode] = useState<'story' | 'overview'>('story')
  const [shareOpen, setShareOpen] = useState(false)
  const labels = useMemo(() => reviewLabels(review, i18n.language, t), [review, i18n.language, t])

  return (
    <div className="space-y-4 [@media(max-height:640px)]:space-y-3 text-[#183e3d]" data-no-drag>
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="mr-auto text-xl font-bold text-slate-900">{labels.title}</h1>

        {review.total > 0 && (
          <div
            role="group"
            aria-label={labels.title}
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
          >
            <button
              type="button"
              aria-pressed={mode === 'story'}
              onClick={() => setMode('story')}
              className={[
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                mode === 'story' ? 'bg-[#205c56] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900',
              ].join(' ')}
            >
              <BookOpen size={13} />
              <span>{t('yearReview.modes.story')}</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === 'overview'}
              onClick={() => setMode('overview')}
              className={[
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                mode === 'overview' ? 'bg-[#205c56] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900',
              ].join(' ')}
            >
              <LayoutGrid size={13} />
              <span>{t('yearReview.modes.overview')}</span>
            </button>
          </div>
        )}

        <Select value={String(year)} onValueChange={value => onYearChange(Number(value))}>
          <SelectTrigger aria-label={t('yearReview.year')} className="h-9 w-24"><SelectValue /></SelectTrigger>
          <SelectContent>
            {years.map(value => <SelectItem key={value} value={String(value)}>{value}</SelectItem>)}
          </SelectContent>
        </Select>

        {review.total > 0 ? (
          <SharePoster
            labels={labels}
            year={year}
            bestMonth={review.bestMonth}
            open={shareOpen}
            onOpenChange={setShareOpen}
          />
        ) : (
          <Button variant="outline" size="sm" onClick={onRefresh}>{t('common.refresh')}</Button>
        )}
      </div>

      {review.total === 0 ? (
        <section className="overflow-hidden rounded-2xl border border-[#e6decd] bg-[#fffaf1] shadow-sm">
          <div className="relative flex min-h-56 flex-col justify-center gap-2 px-6 py-6 min-[900px]:px-9">
            <img src={landscape} className="absolute inset-0 size-full object-cover object-[center_13%]" alt="" />
            <div className="absolute inset-0 bg-linear-to-r from-[#fff2db]/85 via-[#fff2db]/45 to-transparent" />
            <div className="relative text-[11px] font-semibold tracking-widest text-[#805938]">{labels.range}</div>
            <h2 className="relative font-serif text-2xl font-bold tracking-wide min-[900px]:text-3xl">
              {t('yearReview.empty')}
            </h2>
            <p className="relative text-sm">{t('yearReview.emptyHint')}</p>
          </div>
        </section>
      ) : mode === 'story' ? (
        <StoryMode
          review={review}
          labels={labels}
          onOpenShare={() => setShareOpen(true)}
          onSwitchOverview={() => setMode('overview')}
        />
      ) : (
        <OverviewMode review={review} labels={labels} />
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
