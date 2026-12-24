import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import landscape from '@/assets/year-review.webp'
import { getLogoImage, roundRectPath } from '@/components/Statistics/share/canvasPrimitives'
import { COMMANDS } from '@/types/events'
import type { ReviewLabels } from './labels'

export async function renderPoster(labels: ReviewLabels, bestMonth: number) {
  const background = new Image()
  background.src = landscape
  const [, logo] = await Promise.all([background.decode(), getLogoImage(), document.fonts.ready])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.scale(2, 2)
  const ink = '#153f3d'
  const muted = '#606e65'
  const clay = '#b14d2f'
  const serif = 'Georgia, "Songti SC", "Songti TC", "SimSun", serif'
  const sans = 'system-ui, sans-serif'
  const text = (value: string, x: number, y: number, font: string, color = ink, maxWidth = 470) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(value, x, y, maxWidth)
  }

  ctx.fillStyle = '#fdf7eb'
  ctx.fillRect(0, 0, 540, 720)
  ctx.drawImage(background, 0, 0, 540, 304)
  const mist = ctx.createLinearGradient(0, 0, 355, 0)
  mist.addColorStop(0, 'rgba(253,242,221,0.65)')
  mist.addColorStop(0.7, 'rgba(253,242,221,0.48)')
  mist.addColorStop(1, 'rgba(253,242,221,0)')
  ctx.fillStyle = mist
  ctx.fillRect(0, 0, 355, 304)
  const fade = ctx.createLinearGradient(0, 232, 0, 305)
  fade.addColorStop(0, 'rgba(253,247,235,0)')
  fade.addColorStop(1, '#fdf7eb')
  ctx.fillStyle = fade
  ctx.fillRect(0, 232, 540, 74)

  text(`${labels.range.slice(0, 4)}   /   ${labels.title}`, 35, 48, `600 16px ${sans}`, clay)
  text(labels.theme, 33, 100, `bold 30px ${serif}`, ink, 290)
  text(labels.totalLabel, 35, 161, `500 15px ${sans}`)
  text(labels.total, 32, 210, `bold 48px ${serif}`, ink, 292)

  ctx.textAlign = 'center'
  labels.metrics.forEach(({ label, value, date }, i) => {
    const x = 110 + 160 * i
    text(date ? `${label} · ${date}` : label, x, 314, `500 14px ${sans}`, muted, 146)
    text(value, x, 355, `bold 31px ${serif}`, ink, 145)
    if (i > 0) {
      ctx.fillStyle = '#ded6c6'
      ctx.fillRect(x - 80, 306, 1, 48)
    }
  })

  ctx.fillStyle = '#efeadd'
  roundRectPath(ctx, 28, 386, 484, 175, 14)
  ctx.fill()
  ctx.textAlign = 'left'
  text(labels.monthChart, 48, 418, `bold 17px ${serif}`)
  ctx.textAlign = 'right'
  text(labels.months[bestMonth].detail, 492, 418, `500 13px ${sans}`, clay, 300)
  ctx.textAlign = 'center'
  labels.months.forEach(({ month, ratio, future }, i) => {
    const x = 66.5 + 37 * i
    const height = Math.max(2, 78 * ratio)
    ctx.fillStyle = i === bestMonth ? '#df7046' : ratio > 0 ? '#528882' : '#d2cdbf'
    roundRectPath(ctx, x - 10, 516 - height, 20, height, 3)
    ctx.fill()
    text(month, x, 540, `500 12px ${sans}`, future ? '#a69f90' : muted, 34)
  })

  labels.details.forEach(({ label, value }, i) => {
    const x = 110 + 160 * i
    text(label, x, 599, `500 14px ${sans}`, muted, 145)
    text(value, x, 628, `600 19px ${sans}`, ink, 145)
  })

  ctx.fillStyle = '#ded6c6'
  ctx.fillRect(34, 657, 472, 1)
  ctx.save()
  roundRectPath(ctx, 34, 676, 24, 24, 6)
  ctx.clip()
  ctx.drawImage(logo, 33, 675, 26, 26)
  ctx.restore()
  ctx.textAlign = 'left'
  text('CyberZen', 66, 694, `bold 17px ${serif}`)
  ctx.textAlign = 'right'
  text(labels.range, 506, 693, `500 13px ${sans}`, muted)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png')
  })
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  return { blob, dataUrl }
}

export async function savePoster(year: number, dataUrl: string) {
  const fileName = `CyberZen-${year}.png`
  const exportPath = await save({ defaultPath: fileName, filters: [{ name: 'PNG', extensions: ['png'] }] })
  if (!exportPath) return null
  return invoke<string>(COMMANDS.EXPORT_PNG_TO_APP_DATA, { fileName, exportPath, pngBase64: dataUrl })
}
