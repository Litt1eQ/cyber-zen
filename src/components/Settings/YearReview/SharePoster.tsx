import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, Download, Share2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { copyPngToClipboard } from '@/lib/copyPngToClipboard'
import { renderPoster, savePoster } from './poster'
import type { ReviewLabels } from './labels'

type PosterProps = { labels: ReviewLabels; year: number; bestMonth: number }

function Preview({ labels, year, bestMonth }: PosterProps) {
  const { t } = useTranslation()
  const [png, setPng] = useState<Awaited<ReturnType<typeof renderPoster>> | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setPng(null)
    setStatus('')
    setError('')
    renderPoster(labels, bestMonth)
      .then(image => { if (!cancelled) setPng(image) })
      .catch(() => { if (!cancelled) setError(t('yearReview.failed')) })
    return () => { cancelled = true }
  }, [labels, bestMonth, t])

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

  return (
    <>
      <div className="flex min-h-64 items-center justify-center rounded-lg bg-[#efede6] p-3">
        {png ? (
          <img src={png.dataUrl} alt={t('yearReview.preview', { year })} className="max-h-[calc(100vh-9rem)] rounded-md shadow-md" />
        ) : !error && t('statistics.keyboardHeatmapShare.generatingPreview')}
      </div>
      <div className="flex flex-col justify-center gap-4">
        <DialogTitle>{t('yearReview.preview', { year })}</DialogTitle>
        <DialogDescription>{t('yearReview.privacy')}</DialogDescription>
        <Button disabled={!png || busy} className="gap-2 bg-[#205c56] hover:bg-[#14443f]" onClick={() => void exportPng('save')}>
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

export function SharePoster(props: PosterProps) {
  const { t } = useTranslation()
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2 bg-[#205c56] hover:bg-[#14443f]">
          <Share2 size={15} />{t('yearReview.share')}
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[94vw] max-w-3xl grid-cols-[minmax(0,1fr)_12rem] gap-6 p-5">
        <Preview {...props} />
      </DialogContent>
    </Dialog>
  )
}
