import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, Download, Share2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { copyPngToClipboard } from '@/lib/copyPngToClipboard'
import { renderPoster, savePoster } from './poster'
import type { ReviewLabels } from './labels'
import { SCENE_THEMES, SCENE_THEME_ORDER, type SceneThemeId } from './themes'

type PosterProps = {
  labels: ReviewLabels
  year: number
  bestMonth: number
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function Preview({ labels, year, bestMonth }: Pick<PosterProps, 'labels' | 'year' | 'bestMonth'>) {
  const { t } = useTranslation()
  const [scene, setScene] = useState<SceneThemeId>(labels.defaultScene)
  const [png, setPng] = useState<Awaited<ReturnType<typeof renderPoster>> | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setScene(labels.defaultScene)
  }, [labels.defaultScene, year])

  useEffect(() => {
    let cancelled = false
    setPng(null)
    setStatus('')
    setError('')
    renderPoster(labels, bestMonth, scene)
      .then(image => { if (!cancelled) setPng(image) })
      .catch(() => { if (!cancelled) setError(t('yearReview.failed')) })
    return () => { cancelled = true }
  }, [labels, bestMonth, scene, t])

  async function exportPng(action: 'save' | 'copy') {
    if (!png) return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      if (action === 'save') {
        const path = await savePoster(year, png.dataUrl)
        if (path) setStatus(t('yearReview.saved', { path }))
      } else {
        await copyPngToClipboard(png.blob, t('statistics.keyboardHeatmapShare.clipboardUnsupported'))
        setStatus(t('statistics.keyboardHeatmapShare.copy.copied'))
      }
    } catch (e) {
      setError(String(e))
    } finally {
      setBusy(false)
    }
  }

  const activeTheme = SCENE_THEMES[scene]

  return (
    <>
      <div className="flex min-h-64 items-center justify-center rounded-lg bg-[#efede6] p-3">
        {png ? (
          <img
            src={png.dataUrl}
            alt={t('yearReview.preview', { year })}
            className="max-h-[calc(100vh-9rem)] rounded-md shadow-md"
          />
        ) : (
          !error && <span className="text-sm text-slate-500">{t('statistics.keyboardHeatmapShare.generatingPreview')}</span>
        )}
      </div>
      <div className="flex flex-col justify-center gap-4">
        <div>
          <DialogTitle>{t('yearReview.preview', { year })}</DialogTitle>
          <DialogDescription className="mt-1.5">{t('yearReview.privacy')}</DialogDescription>
        </div>

        {/* 4-Scene Ink Artwork Picker */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-600">{t('yearReview.scenes.label')}</div>
          <div className="grid grid-cols-2 gap-2">
            {SCENE_THEME_ORDER.map(id => {
              const item = SCENE_THEMES[id]
              const selected = scene === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setScene(id)}
                  className={[
                    'group relative overflow-hidden rounded-lg border p-1.5 text-left transition-all',
                    selected ? 'ring-2 ring-offset-1' : 'border-slate-200 hover:border-slate-300',
                  ].join(' ')}
                  style={
                    selected
                      ? { borderColor: item.accent, boxShadow: `0 0 0 1px ${item.accent}` }
                      : undefined
                  }
                >
                  <div className="h-9 w-full overflow-hidden rounded-sm">
                    <img
                      src={item.image}
                      alt=""
                      className="size-full object-cover object-right transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-1 text-center text-[11px] font-medium text-slate-700">
                    {t(`yearReview.scenes.${id}`)}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <Button
          disabled={!png || busy}
          className="gap-2 text-white"
          style={{ backgroundColor: activeTheme.buttonBg }}
          onClick={() => void exportPng('save')}
        >
          <Download size={16} />{t('yearReview.save')}
        </Button>
        <Button variant="outline" className="gap-2" disabled={!png || busy} onClick={() => void exportPng('copy')}>
          <Copy size={16} />{t('yearReview.copy')}
        </Button>
        {status && <p role="status" className="break-all text-xs text-teal-700">{status}</p>}
        {error && <p role="alert" className="break-all text-xs text-rose-700">{error}</p>}
      </div>
      <DialogClose aria-label={t('common.close')} className="absolute top-3 right-3 rounded-full p-1 hover:bg-slate-100">
        <X size={18} />
      </DialogClose>
    </>
  )
}

export function SharePoster({ labels, year, bestMonth, open, onOpenChange }: PosterProps) {
  const { t } = useTranslation()
  const theme = SCENE_THEMES[labels.defaultScene]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2 text-white" style={{ backgroundColor: theme.buttonBg }}>
          <Share2 size={15} />{t('yearReview.share')}
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[94vw] max-w-3xl grid-cols-[minmax(0,1fr)_13rem] gap-6 p-5">
        <Preview labels={labels} year={year} bestMonth={bestMonth} />
      </DialogContent>
    </Dialog>
  )
}
