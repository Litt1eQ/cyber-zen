import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  Flame,
  Keyboard,
  LayoutGrid,
  Moon,
  Mouse,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { YearReview } from '@/lib/yearReview'
import type { ReviewLabels } from './labels'
import { SCENE_THEMES, type SceneTheme, type SceneThemeId } from './themes'

const AUTO_ADVANCE_MS = 7200
const CHAPTER_KEYS = ['opening', 'merit', 'seasons', 'rhythm', 'craft', 'finale'] as const

type StoryModeProps = {
  review: YearReview
  labels: ReviewLabels
  onOpenShare: () => void
  onSwitchOverview: () => void
}

function AnimatedNumber({
  value,
  locale,
  duration = 900,
}: {
  value: number
  locale: string
  duration?: number
}) {
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(reduced ? value : 0)

  useEffect(() => {
    if (reduced || value <= 0) {
      setDisplay(value)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
      setDisplay(Math.round(value * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration, reduced])

  return <>{display.toLocaleString(locale)}</>
}

export function ZenSeal({
  text,
  theme,
  size = 'md',
}: {
  text: string
  theme: SceneTheme
  size?: 'sm' | 'md'
}) {
  const reduced = useReducedMotion()
  const compact = size === 'sm'
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, scale: 1.35, rotate: -10 }}
      animate={{ opacity: 1, scale: 1, rotate: -3 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.25 }}
      aria-label={text}
      className={[
        'inline-flex shrink-0 items-center justify-center rounded-[5px] border-2 font-serif font-bold select-none shadow-xs',
        compact ? 'px-1.5 py-1 text-xs leading-tight tracking-widest' : 'px-2.5 py-2 text-sm leading-tight tracking-[0.22em]',
      ].join(' ')}
      style={{
        borderColor: theme.sealBorder,
        color: theme.sealBorder,
        backgroundColor: theme.sealBg,
        boxShadow: `inset 0 0 0 1px ${theme.sealBorder}33`,
        writingMode: 'vertical-rl',
      }}
    >
      {text}
    </motion.div>
  )
}

const MOTES = [
  { left: '12%', size: 5, delay: 0, duration: 9 },
  { left: '28%', size: 4, delay: 1.8, duration: 11 },
  { left: '46%', size: 6, delay: 0.7, duration: 10 },
  { left: '68%', size: 4, delay: 2.5, duration: 12 },
  { left: '84%', size: 5, delay: 1.1, duration: 9.5 },
]

function AmbientMotes({ color }: { color: string }) {
  const reduced = useReducedMotion()
  if (reduced) return null
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {MOTES.map((mote, idx) => (
        <motion.span
          key={idx}
          className="absolute bottom-0 rounded-full blur-[0.5px]"
          style={{
            left: mote.left,
            width: mote.size,
            height: mote.size,
            backgroundColor: color,
          }}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: -460, opacity: [0, 0.75, 0.45, 0], x: [0, idx % 2 === 0 ? 14 : -14, 0] }}
          transition={{
            duration: mote.duration,
            delay: mote.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}

function chapterScene(chapter: number, defaultScene: SceneThemeId): SceneThemeId {
  switch (chapter) {
    case 0:
      return 'dawn'
    case 1:
      return 'day'
    case 2:
      return 'day'
    case 3:
      return defaultScene === 'night' ? 'night' : 'evening'
    case 4:
      return 'evening'
    default:
      return defaultScene
  }
}

export function StoryMode({ review, labels, onOpenShare, onSwitchOverview }: StoryModeProps) {
  const { t, i18n } = useTranslation()
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [autoPlay, setAutoPlay] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(review.bestMonth)
  const [selectedHour, setSelectedHour] = useState<number>(review.peakHour ?? 12)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setStep(0)
    setDirection(1)
    setAutoPlay(false)
    setSelectedMonth(review.bestMonth)
    setSelectedHour(review.peakHour ?? 12)
  }, [review.year, review.bestMonth, review.peakHour])

  const totalSteps = CHAPTER_KEYS.length
  const sceneId = chapterScene(step, labels.defaultScene)
  const theme = SCENE_THEMES[sceneId]

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(totalSteps - 1, next))
      if (clamped === step) return
      setDirection(clamped > step ? 1 : -1)
      setStep(clamped)
    },
    [step, totalSteps],
  )

  const goNext = useCallback(() => {
    if (step < totalSteps - 1) goTo(step + 1)
  }, [step, totalSteps, goTo])

  const goPrev = useCallback(() => {
    if (step > 0) goTo(step - 1)
  }, [step, goTo])

  useEffect(() => {
    if (!autoPlay || hovered || step >= totalSteps - 1) return
    const timer = window.setTimeout(() => {
      setDirection(1)
      setStep(prev => Math.min(totalSteps - 1, prev + 1))
    }, AUTO_ADVANCE_MS)
    return () => window.clearTimeout(timer)
  }, [autoPlay, hovered, step, totalSteps])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.closest('[role="dialog"]'))) {
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        setAutoPlay(false)
        goNext()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setAutoPlay(false)
        goPrev()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goNext, goPrev])

  const slideVariants = useMemo(
    () => ({
      enter: (dir: number) => (reduced ? { opacity: 0 } : { opacity: 0, x: dir > 0 ? 32 : -32 }),
      center: { opacity: 1, x: 0 },
      exit: (dir: number) => (reduced ? { opacity: 0 } : { opacity: 0, x: dir > 0 ? -32 : 32 }),
    }),
    [reduced],
  )

  const currentHourItem = labels.hours[selectedHour] ?? labels.hours[0]

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex min-h-[430px] h-[min(545px,calc(100vh-124px))] flex-col overflow-hidden rounded-2xl border shadow-sm transition-colors duration-500"
      style={{
        backgroundColor: theme.paper,
        borderColor: theme.border,
        color: theme.ink,
      }}
      data-no-drag
    >
      {/* Cross-fading ink-wash background artwork */}
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={sceneId}
          initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 1.05 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1.01 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0"
        >
          <img
            src={theme.image}
            alt=""
            className="size-full object-cover object-[center_20%]"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(100deg, ${theme.mistLeft} 0%, ${theme.mistMid} 52%, transparent 96%)`,
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-24"
            style={{
              background: `linear-gradient(to top, ${theme.paper}e6 0%, transparent 100%)`,
            }}
          />
        </motion.div>
      </AnimatePresence>

      <AmbientMotes color={theme.moteColor} />

      {/* Top Story Progress Bar */}
      <div className="relative z-10 px-5 pt-4 sm:px-7">
        <div className="flex items-center gap-1.5" role="tablist" aria-label={labels.title}>
          {CHAPTER_KEYS.map((key, index) => {
            const isPast = index < step
            const isActive = index === step
            const chapterLabel = t(`yearReview.chapters.${key}`)
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${index + 1}. ${chapterLabel}`}
                onClick={() => {
                  setAutoPlay(false)
                  goTo(index)
                }}
                className="group relative h-1.5 flex-1 overflow-hidden rounded-full transition-opacity"
                style={{ backgroundColor: `${theme.ink}22` }}
              >
                {isPast && (
                  <span
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: theme.ink }}
                  />
                )}
                {isActive && (
                  <motion.span
                    key={`${step}-${autoPlay && !hovered}`}
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ backgroundColor: theme.accent }}
                    initial={{ width: autoPlay && !hovered && step < totalSteps - 1 ? '0%' : '100%' }}
                    animate={{ width: '100%' }}
                    transition={
                      autoPlay && !hovered && step < totalSteps - 1
                        ? { duration: AUTO_ADVANCE_MS / 1000, ease: 'linear' }
                        : { duration: 0.25 }
                    }
                  />
                )}
              </button>
            )
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-medium" style={{ color: theme.muted }}>
            <span className="font-mono text-[11px] font-semibold" style={{ color: theme.accent }}>
              {String(step + 1).padStart(2, '0')} / {String(totalSteps).padStart(2, '0')}
            </span>
            <span>·</span>
            <span>{t(`yearReview.chapters.${CHAPTER_KEYS[step]}`)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] tracking-wider sm:inline" style={{ color: theme.muted }}>
              {labels.range}
            </span>
            {step < totalSteps - 1 && (
              <button
                type="button"
                aria-label={autoPlay ? t('yearReview.story.pause') : t('yearReview.story.play')}
                title={autoPlay ? t('yearReview.story.pause') : t('yearReview.story.play')}
                onClick={() => setAutoPlay(prev => !prev)}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-xs transition-colors hover:bg-white/70"
                style={{
                  borderColor: `${theme.ink}24`,
                  backgroundColor: `${theme.paper}a8`,
                  color: theme.ink,
                }}
              >
                {autoPlay ? <Pause size={11} /> : <Play size={11} />}
                <span>{autoPlay ? t('yearReview.story.pause') : t('yearReview.story.play')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Dynamic Chapter Stage */}
      <div className="relative z-10 flex flex-1 items-center overflow-hidden px-6 py-3 sm:px-9">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={`${review.year}-${step}`}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="w-full"
          >
            {step === 0 && (
              <div className="max-w-lg space-y-4">
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-widest"
                  style={{
                    borderColor: `${theme.accent}44`,
                    backgroundColor: `${theme.paper}cc`,
                    color: theme.accent,
                  }}
                >
                  <Sparkles size={12} />
                  <span>{labels.range}</span>
                </div>

                <div>
                  <h2 className="font-serif text-3xl font-bold tracking-wide sm:text-4xl">
                    {t('yearReview.story.openingTitle', { year: review.year })}
                  </h2>
                  {labels.firstDayDisplay && (
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.muted }}>
                      {t('yearReview.story.openingFirstDay', { date: labels.firstDayDisplay })}
                    </p>
                  )}
                </div>

                <div
                  className="rounded-2xl border p-4 backdrop-blur-xs"
                  style={{
                    backgroundColor: `${theme.paper}cc`,
                    borderColor: theme.border,
                  }}
                >
                  <p className="text-xs font-medium" style={{ color: theme.muted }}>
                    {t('yearReview.story.openingSubtitle')}
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="font-serif text-4xl font-bold tabular-nums sm:text-5xl">
                      <AnimatedNumber value={review.active} locale={i18n.language} />
                    </span>
                    <span className="text-sm font-medium" style={{ color: theme.muted }}>
                      {t('yearReview.story.daysUnit')}
                    </span>
                    <span className="ml-auto text-xs font-semibold tabular-nums" style={{ color: theme.accent }}>
                      {t('yearReview.story.activeRate', { percent: labels.activePercent })}
                    </span>
                  </div>
                  <div
                    className="mt-3 h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: theme.barEmpty }}
                  >
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: `linear-gradient(90deg, ${theme.bar}, ${theme.barPeak})` }}
                      initial={reduced ? false : { width: 0 }}
                      animate={{ width: `${Math.max(4, labels.activePercent)}%` }}
                      transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <Button
                    size="sm"
                    onClick={() => {
                      setAutoPlay(true)
                      goNext()
                    }}
                    className="gap-2 rounded-full px-5 text-white shadow-sm"
                    style={{ backgroundColor: theme.buttonBg }}
                  >
                    {t('yearReview.story.startJourney')}
                    <ArrowRight size={15} />
                  </Button>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="max-w-xl space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold tracking-widest" style={{ color: theme.accent }}>
                      {t('yearReview.story.meritHeadline')}
                    </div>
                    <div className="mt-2 font-serif text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
                      <AnimatedNumber value={review.total} locale={i18n.language} duration={1100} />
                    </div>
                    <p className="mt-2.5 text-sm" style={{ color: theme.muted }}>
                      {t('yearReview.story.avgPerDay', { avg: labels.avgPerActiveDay })}
                    </p>
                  </div>
                  <ZenSeal text={labels.meritLevelName} theme={theme} />
                </div>

                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.45 }}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <div
                    className="rounded-xl border px-4 py-3 backdrop-blur-xs"
                    style={{ backgroundColor: `${theme.paper}cf`, borderColor: theme.border }}
                  >
                    <div className="text-[11px] font-medium" style={{ color: theme.muted }}>
                      {t('yearReview.story.realmLabel')}
                    </div>
                    <div className="mt-1 font-serif text-lg font-bold" style={{ color: theme.accent }}>
                      {labels.meritLevelBadge}
                    </div>
                  </div>
                  <div
                    className="rounded-xl border px-4 py-3 backdrop-blur-xs"
                    style={{ backgroundColor: `${theme.paper}cf`, borderColor: theme.border }}
                  >
                    <div className="text-[11px] font-medium" style={{ color: theme.muted }}>
                      {t('yearReview.bestDay')} · {labels.metrics[2]?.date ?? '—'}
                    </div>
                    <div className="mt-1 font-serif text-lg font-bold tabular-nums">
                      {labels.metrics[2]?.value}
                    </div>
                  </div>
                </motion.div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                      {t('yearReview.story.seasonsHeadline', { month: labels.bestMonthLabel })}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      {labels.bestSeasonLabel && (
                        <span
                          className="rounded-full px-2.5 py-0.5 font-medium"
                          style={{ backgroundColor: `${theme.accent}18`, color: theme.accent }}
                        >
                          {t('yearReview.story.bestSeasonTag', { season: labels.bestSeasonLabel })}
                        </span>
                      )}
                      {labels.bestWeekdayLabel && (
                        <span
                          className="rounded-full px-2.5 py-0.5 font-medium"
                          style={{ backgroundColor: `${theme.ink}12`, color: theme.ink }}
                        >
                          {t('yearReview.story.bestWeekdayTag', { weekday: labels.bestWeekdayLabel })}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs font-medium tabular-nums" style={{ color: theme.accent }} aria-live="polite">
                    {labels.months[selectedMonth]?.detail}
                  </p>
                </div>

                <div
                  className="rounded-2xl border px-4 py-3.5 backdrop-blur-xs"
                  style={{ backgroundColor: `${theme.paper}d9`, borderColor: theme.border }}
                >
                  <div className="flex items-end gap-1">
                    {labels.months.map(({ month, detail, ratio, future }, index) => {
                      const isSelected = selectedMonth === index
                      return (
                        <button
                          key={month}
                          type="button"
                          disabled={future}
                          aria-label={future ? month : detail}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedMonth(index)}
                          onMouseEnter={() => { if (!future) setSelectedMonth(index) }}
                          className="group flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-md text-[11px] disabled:opacity-40"
                          style={{ color: isSelected ? theme.accent : theme.muted }}
                        >
                          <span
                            className="flex h-24 w-3/4 max-w-8 items-end overflow-hidden rounded-t-md"
                            style={{ backgroundColor: `${theme.ink}0f` }}
                          >
                            <motion.span
                              className="w-full rounded-t-md"
                              style={{
                                backgroundColor: isSelected
                                  ? theme.barPeak
                                  : ratio > 0
                                    ? theme.bar
                                    : 'transparent',
                              }}
                              initial={reduced ? false : { height: 0 }}
                              animate={{ height: ratio > 0 ? `max(4px, ${ratio * 100}%)` : '0%' }}
                              transition={{
                                duration: 0.55,
                                delay: reduced ? 0 : index * 0.035,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                            />
                          </span>
                          <span className={isSelected ? 'font-semibold' : ''}>{month}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {labels.seasons.map(season => (
                    <div
                      key={season.key}
                      className="rounded-xl border px-3 py-2 backdrop-blur-xs"
                      style={{
                        backgroundColor: season.isBest ? `${theme.paper}ec` : `${theme.paper}bd`,
                        borderColor: season.isBest ? theme.accent : theme.border,
                      }}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-serif font-bold">{season.label}</span>
                        <span className="text-[11px] tabular-nums" style={{ color: theme.muted }}>
                          {season.active}d
                        </span>
                      </div>
                      <div
                        className="mt-0.5 text-sm font-semibold tabular-nums"
                        style={{ color: season.isBest ? theme.accent : theme.ink }}
                      >
                        {season.totalFormatted}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                      {review.peakHour != null
                        ? t('yearReview.story.rhythmHeadline', { window: labels.peakHourWindow })
                        : labels.theme}
                    </h2>
                    <p className="mt-1 text-xs" style={{ color: theme.muted }}>
                      {t('yearReview.story.rhythmSubtitle')}
                    </p>
                  </div>
                  <p className="text-xs font-medium tabular-nums" style={{ color: theme.accent }} aria-live="polite">
                    {currentHourItem.detail}
                  </p>
                </div>

                {/* 24-hour animated rhythm wave */}
                <div
                  className="rounded-2xl border px-4 py-3.5 backdrop-blur-xs"
                  style={{ backgroundColor: `${theme.paper}db`, borderColor: theme.border }}
                >
                  <div className="flex h-24 items-end gap-[3px]">
                    {labels.hours.map((item, index) => {
                      const activeBar = selectedHour === index
                      return (
                        <button
                          key={item.hour}
                          type="button"
                          aria-label={item.detail}
                          onClick={() => setSelectedHour(index)}
                          onMouseEnter={() => setSelectedHour(index)}
                          className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                        >
                          <motion.span
                            className="w-full rounded-t-sm transition-colors"
                            style={{
                              backgroundColor:
                                item.isPeak || activeBar
                                  ? theme.barPeak
                                  : item.count > 0
                                    ? theme.bar
                                    : theme.barEmpty,
                            }}
                            initial={reduced ? false : { height: 2 }}
                            animate={{ height: item.count > 0 ? `max(4px, ${item.ratio * 84}%)` : '3px' }}
                            transition={{
                              duration: 0.5,
                              delay: reduced ? 0 : index * 0.02,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                          />
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-1.5 flex justify-between text-[10px] font-mono" style={{ color: theme.muted }}>
                    <span>00:00</span>
                    <span>06:00</span>
                    <span>12:00</span>
                    <span>18:00</span>
                    <span>23:00</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div
                    className="rounded-xl border px-3.5 py-2.5 backdrop-blur-xs"
                    style={{ backgroundColor: `${theme.paper}d8`, borderColor: theme.border }}
                  >
                    <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme.muted }}>
                      <Trophy size={13} style={{ color: theme.accent }} />
                      <span>{t('yearReview.bestDay')}</span>
                    </div>
                    <div className="mt-1 font-serif text-lg font-bold tabular-nums">
                      {labels.metrics[2]?.value}
                    </div>
                    {labels.metrics[2]?.date && (
                      <div className="text-[11px] tabular-nums" style={{ color: theme.muted }}>
                        {labels.metrics[2].date}
                      </div>
                    )}
                  </div>

                  <div
                    className="rounded-xl border px-3.5 py-2.5 backdrop-blur-xs"
                    style={{ backgroundColor: `${theme.paper}d8`, borderColor: theme.border }}
                  >
                    <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme.muted }}>
                      <Flame size={13} style={{ color: theme.accent }} />
                      <span>{t('yearReview.longest')}</span>
                    </div>
                    <div className="mt-1 font-serif text-lg font-bold tabular-nums">
                      {review.longest} <span className="text-xs font-normal">{t('yearReview.story.daysUnit')}</span>
                    </div>
                    {labels.longestRangeDisplay && (
                      <div className="text-[11px] tabular-nums" style={{ color: theme.muted }}>
                        {labels.longestRangeDisplay}
                      </div>
                    )}
                  </div>

                  <div
                    className="rounded-xl border px-3.5 py-2.5 backdrop-blur-xs"
                    style={{ backgroundColor: `${theme.paper}d8`, borderColor: theme.border }}
                  >
                    <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme.muted }}>
                      {labels.latestNight ? (
                        <Moon size={13} style={{ color: theme.accent }} />
                      ) : (
                        <Clock3 size={13} style={{ color: theme.accent }} />
                      )}
                      <span>
                        {labels.latestNight
                          ? t('yearReview.story.latestNightLabel')
                          : t('yearReview.story.dailyAvgLabel')}
                      </span>
                    </div>
                    <div className="mt-1 font-serif text-lg font-bold tabular-nums">
                      {labels.latestNight ? labels.latestNight.time : labels.avgPerActiveDay}
                    </div>
                    <div className="text-[11px] tabular-nums" style={{ color: theme.muted }}>
                      {labels.latestNight ? labels.latestNight.date : labels.peakHourWindow}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="max-w-xl space-y-4">
                <div>
                  <span
                    className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                    style={{ backgroundColor: `${theme.accent}1c`, color: theme.accent }}
                  >
                    {labels.inputStyleTitle}
                  </span>
                  <h2 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
                    {t('yearReview.story.craftHeadline')}
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: theme.muted }}>
                    {labels.inputStyleDesc}
                  </p>
                </div>

                {/* Animated Keyboard vs Mouse Split Bar */}
                <div
                  className="rounded-2xl border p-4 backdrop-blur-xs"
                  style={{ backgroundColor: `${theme.paper}dc`, borderColor: theme.border }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs" style={{ color: theme.muted }}>
                        <Keyboard size={14} style={{ color: theme.bar }} />
                        <span>{t('yearReview.keyboard')}</span>
                      </div>
                      <div className="mt-1 font-serif text-2xl font-bold tabular-nums">
                        <AnimatedNumber value={review.keyboard} locale={i18n.language} />
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1.5 text-xs" style={{ color: theme.muted }}>
                        <span>{t('yearReview.mouse')}</span>
                        <Mouse size={14} style={{ color: theme.barPeak }} />
                      </div>
                      <div className="mt-1 font-serif text-2xl font-bold tabular-nums">
                        <AnimatedNumber value={review.mouse} locale={i18n.language} />
                      </div>
                    </div>
                  </div>

                  <div
                    className="mt-3 flex h-3 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: theme.barEmpty }}
                  >
                    <motion.div
                      className="h-full"
                      style={{ backgroundColor: theme.bar }}
                      initial={reduced ? false : { width: '50%' }}
                      animate={{ width: `${labels.keyboardPercent}%` }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.div
                      className="h-full"
                      style={{ backgroundColor: theme.barPeak }}
                      initial={reduced ? false : { width: '50%' }}
                      animate={{ width: `${labels.mousePercent}%` }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-xs font-semibold tabular-nums">
                    <span style={{ color: theme.bar }}>{labels.keyboardPercent}%</span>
                    <span style={{ color: theme.barPeak }}>{labels.mousePercent}%</span>
                  </div>
                </div>

                {labels.mouseDistanceDisplay && (
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.4 }}
                    className="flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 backdrop-blur-xs"
                    style={{ backgroundColor: `${theme.paper}d8`, borderColor: theme.border }}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs" style={{ color: theme.muted }}>
                        <Compass size={14} style={{ color: theme.accent }} />
                        <span>{t('yearReview.story.mouseDistanceLabel')}</span>
                      </div>
                      <div className="mt-0.5 text-xs" style={{ color: theme.muted }}>
                        {labels.mouseDistanceMetaphor}
                      </div>
                    </div>
                    <div className="font-serif text-2xl font-bold tabular-nums" style={{ color: theme.accent }}>
                      {labels.mouseDistanceDisplay}
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {step === 5 && (
              <div className="max-w-xl space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold tracking-widest" style={{ color: theme.accent }}>
                      {t('yearReview.story.finaleTag', { year: review.year })}
                    </div>
                    <h2 className="mt-1.5 font-serif text-3xl font-bold tracking-wide sm:text-4xl">
                      {labels.theme}
                    </h2>
                    <p className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: theme.muted }}>
                      {labels.epigram}
                    </p>
                  </div>
                  <ZenSeal text={labels.meritLevelName} theme={theme} />
                </div>

                <div
                  className="grid grid-cols-2 gap-2.5 rounded-2xl border p-3.5 backdrop-blur-xs sm:grid-cols-4"
                  style={{ backgroundColor: `${theme.paper}d9`, borderColor: theme.border }}
                >
                  <div>
                    <div className="text-[11px]" style={{ color: theme.muted }}>{t('yearReview.total')}</div>
                    <div className="mt-0.5 font-serif text-lg font-bold tabular-nums">{labels.total}</div>
                  </div>
                  <div>
                    <div className="text-[11px]" style={{ color: theme.muted }}>{t('yearReview.active')}</div>
                    <div className="mt-0.5 font-serif text-lg font-bold tabular-nums">{review.active}</div>
                  </div>
                  <div>
                    <div className="text-[11px]" style={{ color: theme.muted }}>{t('yearReview.longest')}</div>
                    <div className="mt-0.5 font-serif text-lg font-bold tabular-nums">{review.longest}</div>
                  </div>
                  <div>
                    <div className="text-[11px]" style={{ color: theme.muted }}>{t('yearReview.peakHour')}</div>
                    <div className="mt-0.5 font-serif text-lg font-bold tabular-nums">{labels.peakHourWindow}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button
                    size="sm"
                    onClick={onOpenShare}
                    className="gap-2 rounded-full px-5 text-white shadow-sm"
                    style={{ backgroundColor: theme.buttonBg }}
                  >
                    <Share2 size={15} />
                    {t('yearReview.share')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setAutoPlay(false)
                      goTo(0)
                    }}
                    className="gap-1.5 rounded-full bg-white/75 backdrop-blur-xs"
                  >
                    <RotateCcw size={14} />
                    {t('yearReview.story.replay')}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onSwitchOverview}
                    className="gap-1.5 rounded-full bg-white/75 backdrop-blur-xs"
                  >
                    <LayoutGrid size={14} />
                    {t('yearReview.story.viewOverview')}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Chapter Navigation Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pb-4 pt-1 sm:px-7">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => {
            setAutoPlay(false)
            goPrev()
          }}
          className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-xs transition-all hover:bg-white/80 disabled:pointer-events-none disabled:opacity-35"
          style={{
            borderColor: `${theme.ink}22`,
            backgroundColor: `${theme.paper}b8`,
            color: theme.ink,
          }}
        >
          <ChevronLeft size={15} />
          <span>{t('yearReview.story.prev')}</span>
        </button>

        <div className="flex items-center gap-1.5">
          {CHAPTER_KEYS.map((key, index) => (
            <button
              key={key}
              type="button"
              aria-label={t(`yearReview.chapters.${key}`)}
              onClick={() => {
                setAutoPlay(false)
                goTo(index)
              }}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: index === step ? 20 : 6,
                backgroundColor: index === step ? theme.accent : `${theme.ink}2e`,
              }}
            />
          ))}
        </div>

        {step < totalSteps - 1 ? (
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false)
              goNext()
            }}
            className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90"
            style={{ backgroundColor: theme.buttonBg }}
          >
            <span>{t('yearReview.story.next')}</span>
            <ChevronRight size={15} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90"
            style={{ backgroundColor: theme.accent }}
          >
            <Share2 size={13} />
            <span>{t('yearReview.share')}</span>
          </button>
        )}
      </div>
    </div>
  )
}
