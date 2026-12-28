import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock3, Compass, Keyboard, Mouse } from 'lucide-react'
import type { YearReview } from '@/lib/yearReview'
import type { ReviewLabels } from './labels'
import { ZenSeal } from './StoryMode'
import { SCENE_THEMES } from './themes'

function MonthChart({
  months,
  bestMonth,
  barColor,
  peakColor,
}: {
  months: ReviewLabels['months']
  bestMonth: number
  barColor: string
  peakColor: string
}) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState(bestMonth)
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white px-5 pt-3 pb-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-sm font-semibold">{t('yearReview.monthChart')}</h2>
        <p className="text-xs tabular-nums" style={{ color: peakColor }} aria-live="polite">
          {months[selected].detail}
        </p>
      </div>
      <div className="mt-3 flex">
        {months.map(({ month, detail, ratio, future }, i) => {
          const active = selected === i
          return (
            <button
              type="button"
              key={month}
              disabled={future}
              aria-label={future ? month : detail}
              aria-pressed={active}
              onClick={() => setSelected(i)}
              className="group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-md text-xs text-slate-500 disabled:opacity-50 aria-pressed:font-semibold"
              style={active ? { color: peakColor } : undefined}
            >
              <span className="flex h-16 [@media(max-height:640px)]:h-12 w-1/2 max-w-8 items-end rounded-t-md bg-[#f3f6f5]">
                <span
                  className="w-full rounded-t-md transition-colors"
                  style={{
                    height: ratio ? `max(3px, ${ratio * 100}%)` : '0',
                    backgroundColor: active ? peakColor : barColor,
                  }}
                />
              </span>
              {month}
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function OverviewMode({ review, labels }: { review: YearReview; labels: ReviewLabels }) {
  const { t } = useTranslation()
  const theme = SCENE_THEMES[labels.defaultScene]

  return (
    <div className="space-y-4 [@media(max-height:640px)]:space-y-3" style={{ color: theme.ink }}>
      <section
        className="overflow-hidden rounded-2xl border shadow-sm"
        style={{ backgroundColor: theme.paper, borderColor: theme.border }}
      >
        <div className="relative flex min-h-48 flex-col justify-center gap-2 px-6 py-4 [@media(max-height:640px)]:min-h-40 [@media(min-height:641px)_and_(min-width:900px)]:min-h-60 min-[900px]:px-9">
          <img src={theme.image} className="absolute inset-0 size-full object-cover object-[center_18%]" alt="" />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(95deg, ${theme.mistLeft} 0%, ${theme.mistMid} 48%, transparent 92%)`,
            }}
          />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold tracking-widest" style={{ color: theme.accent }}>
                {labels.range}
              </div>
              <h2 className="mt-1 font-serif text-2xl font-bold tracking-wide min-[900px]:text-3xl">
                {labels.theme}
              </h2>
              <p className="mt-1 max-w-md text-xs" style={{ color: theme.muted }}>
                {labels.epigram}
              </p>
              <div className="mt-3">
                <div className="text-xs font-medium">{t('yearReview.total')}</div>
                <div className="mt-0.5 font-serif text-4xl font-bold tabular-nums min-[900px]:text-5xl">
                  {labels.total}
                </div>
              </div>
            </div>
            <ZenSeal text={labels.meritLevelName} theme={theme} size="sm" />
          </div>
        </div>

        <dl
          className="grid grid-cols-3 divide-x py-3.5 [@media(max-height:640px)]:py-2 text-center"
          style={{ borderColor: theme.border }}
        >
          {labels.metrics.map(({ value, label, date }) => (
            <div key={label} style={{ borderColor: theme.border }}>
              <dt className="text-xs" style={{ color: theme.muted }}>
                {label} {date && <span>· {date}</span>}
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <MonthChart
        key={review.year}
        months={labels.months}
        bestMonth={review.bestMonth}
        barColor={theme.bar}
        peakColor={theme.barPeak}
      />

      <dl className={labels.mouseDistanceDisplay ? 'grid grid-cols-2 gap-3 sm:grid-cols-4' : 'grid grid-cols-3 gap-3'}>
        {labels.details.map(({ label, value }, index) => {
          const Icon = [Keyboard, Mouse, Clock3][index]
          return (
            <div key={label} className="rounded-xl border border-slate-200/80 bg-white p-3.5 [@media(max-height:640px)]:p-2.5">
              <dt className="flex items-center gap-2 text-xs text-slate-500">
                <Icon size={15} />
                {label}
              </dt>
              <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
            </div>
          )
        })}
        {labels.mouseDistanceDisplay && (
          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 [@media(max-height:640px)]:p-2.5">
            <dt className="flex items-center gap-2 text-xs text-slate-500">
              <Compass size={15} />
              {t('yearReview.story.mouseDistanceLabel')}
            </dt>
            <dd className="mt-1 font-semibold tabular-nums">{labels.mouseDistanceDisplay}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}
