import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { getLogoImage, roundRectPath } from '@/components/Statistics/share/canvasPrimitives'
import { COMMANDS } from '@/types/events'
import type { ReviewLabels } from './labels'
import { SCENE_THEMES, type SceneTheme, type SceneThemeId } from './themes'

function drawZenSeal(ctx: CanvasRenderingContext2D, label: string, theme: SceneTheme) {
  const chars = [...label.trim()]
  const isCompactCjk = chars.length > 0 && chars.length <= 4 && /[\u4e00-\u9fff]/.test(label)
  const serif = 'Georgia, "Songti SC", "Songti TC", "SimSun", serif'

  ctx.save()
  ctx.translate(486, 62)
  ctx.rotate(-0.045)

  if (isCompactCjk) {
    const w = 34
    const h = Math.max(54, chars.length * 20 + 18)
    const x = -w / 2
    const y = -h / 2
    ctx.fillStyle = theme.sealBg
    roundRectPath(ctx, x, y, w, h, 4)
    ctx.fill()
    ctx.strokeStyle = theme.sealBorder
    ctx.lineWidth = 1.8
    roundRectPath(ctx, x, y, w, h, 4)
    ctx.stroke()
    ctx.lineWidth = 0.7
    roundRectPath(ctx, x + 3, y + 3, w - 6, h - 6, 2)
    ctx.stroke()

    ctx.fillStyle = theme.sealBorder
    ctx.font = `bold 15px ${serif}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const startY = -(chars.length - 1) * 9.5
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 0, startY + idx * 19)
    })
  } else {
    const w = 78
    const h = 28
    const x = -w + 18
    const y = -h / 2
    ctx.fillStyle = theme.sealBg
    roundRectPath(ctx, x, y, w, h, 5)
    ctx.fill()
    ctx.strokeStyle = theme.sealBorder
    ctx.lineWidth = 1.5
    roundRectPath(ctx, x, y, w, h, 5)
    ctx.stroke()
    ctx.fillStyle = theme.sealBorder
    ctx.font = `bold 11px ${serif}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, x + w / 2, 0, w - 10)
  }

  ctx.restore()
}

export async function renderPoster(
  labels: ReviewLabels,
  bestMonth: number,
  sceneId: SceneThemeId = labels.defaultScene,
) {
  const theme = SCENE_THEMES[sceneId] ?? SCENE_THEMES.evening
  const background = new Image()
  background.src = theme.image
  const [, logo] = await Promise.all([background.decode(), getLogoImage(), document.fonts.ready])

  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.scale(2, 2)

  const serif = 'Georgia, "Songti SC", "Songti TC", "SimSun", serif'
  const sans = 'system-ui, -apple-system, sans-serif'
  const text = (value: string, x: number, y: number, font: string, color = theme.ink, maxWidth = 470) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(value, x, y, maxWidth)
  }

  // Base Xuan paper
  ctx.fillStyle = theme.paper
  ctx.fillRect(0, 0, 540, 720)

  // Hero Song-dynasty landscape artwork
  ctx.drawImage(background, 0, 0, 540, 312)
  const mist = ctx.createLinearGradient(0, 0, 375, 0)
  mist.addColorStop(0, theme.mistLeft)
  mist.addColorStop(0.65, theme.mistMid)
  mist.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = mist
  ctx.fillRect(0, 0, 375, 312)

  const fade = ctx.createLinearGradient(0, 232, 0, 313)
  fade.addColorStop(0, 'rgba(255,255,255,0)')
  fade.addColorStop(1, theme.paper)
  ctx.fillStyle = fade
  ctx.fillRect(0, 232, 540, 82)

  // Subtle museum print hairline frame
  ctx.strokeStyle = theme.border
  ctx.lineWidth = 1
  roundRectPath(ctx, 12, 12, 516, 696, 12)
  ctx.stroke()

  // Header typography + Cinnabar Zen Seal
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  text(`${labels.range.slice(0, 4)}   /   ${labels.title}`, 34, 46, `600 14px ${sans}`, theme.accent)
  text(labels.theme, 32, 92, `bold 29px ${serif}`, theme.ink, 310)
  text(labels.epigram, 34, 118, `500 12px ${sans}`, theme.muted, 310)

  text(labels.totalLabel, 34, 166, `500 13px ${sans}`, theme.muted)
  text(labels.total, 31, 214, `bold 46px ${serif}`, theme.ink, 310)

  // Realm pill under total
  ctx.save()
  ctx.font = `600 11.5px ${sans}`
  const pillText = labels.meritLevelBadge
  const pillW = Math.min(220, ctx.measureText(pillText).width + 20)
  ctx.fillStyle = theme.sealBg
  roundRectPath(ctx, 34, 232, pillW, 24, 12)
  ctx.fill()
  ctx.strokeStyle = `${theme.sealBorder}55`
  ctx.lineWidth = 0.9
  roundRectPath(ctx, 34, 232, pillW, 24, 12)
  ctx.stroke()
  text(pillText, 44, 248, `600 11.5px ${sans}`, theme.accent, pillW - 18)
  ctx.restore()

  drawZenSeal(ctx, labels.meritLevelName, theme)

  // 3-column key metrics strip
  ctx.textAlign = 'center'
  labels.metrics.forEach(({ label, value, date }, i) => {
    const x = 110 + 160 * i
    text(date ? `${label} · ${date}` : label, x, 318, `500 13px ${sans}`, theme.muted, 146)
    text(value, x, 358, `bold 30px ${serif}`, theme.ink, 145)
    if (i > 0) {
      ctx.fillStyle = theme.border
      ctx.fillRect(x - 80, 310, 1, 48)
    }
  })

  // Monthly Rhythm Card
  ctx.fillStyle = theme.cardBg
  roundRectPath(ctx, 28, 390, 484, 170, 14)
  ctx.fill()
  ctx.textAlign = 'left'
  text(labels.monthChart, 48, 420, `bold 16px ${serif}`, theme.ink)
  ctx.textAlign = 'right'
  text(labels.months[bestMonth].detail, 492, 420, `500 12.5px ${sans}`, theme.accent, 310)
  ctx.textAlign = 'center'
  labels.months.forEach(({ month, ratio, future }, i) => {
    const x = 66.5 + 37 * i
    const height = Math.max(2, 76 * ratio)
    ctx.fillStyle = i === bestMonth ? theme.barPeak : ratio > 0 ? theme.bar : theme.barEmpty
    roundRectPath(ctx, x - 10, 518 - height, 20, height, 3)
    ctx.fill()
    text(month, x, 542, `500 11.5px ${sans}`, future ? `${theme.muted}88` : theme.muted, 34)
  })

  // Bottom details (3 or 4 columns if mouse distance exists)
  const bottomItems = labels.mouseDistanceDisplay
    ? [
        ...labels.details,
        { label: labels.inputStyleTitle, value: labels.mouseDistanceDisplay },
      ]
    : labels.details
  const colSpan = 480 / bottomItems.length
  bottomItems.forEach(({ label, value }, i) => {
    const x = 30 + colSpan * (i + 0.5)
    text(label, x, 598, `500 12.5px ${sans}`, theme.muted, colSpan - 12)
    text(value, x, 626, `600 17px ${sans}`, theme.ink, colSpan - 12)
  })

  // Footer
  ctx.fillStyle = theme.border
  ctx.fillRect(34, 656, 472, 1)
  ctx.save()
  roundRectPath(ctx, 34, 673, 24, 24, 6)
  ctx.clip()
  ctx.drawImage(logo, 33, 672, 26, 26)
  ctx.restore()
  ctx.textAlign = 'left'
  text('CyberZen', 66, 691, `bold 16px ${serif}`, theme.ink)
  ctx.textAlign = 'right'
  text(labels.range, 506, 690, `500 12.5px ${sans}`, theme.muted)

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
