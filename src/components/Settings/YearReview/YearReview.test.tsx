import { fireEvent, render, screen } from '@testing-library/react'
import { invoke } from '@tauri-apps/api/core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { YearReviewNotice, YearReviewTab } from './index'
import { savePoster } from './poster'
import { save } from '@tauri-apps/plugin-dialog'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))
vi.mock('@tauri-apps/plugin-dialog', () => ({ save: vi.fn() }))

describe('year review', () => {
  beforeEach(async () => {
    vi.resetAllMocks()
    localStorage.clear()
    await i18n.changeLanguage('zh-CN')
  })

  it('opens directly and shows the notice again for a new year', () => {
    const open = vi.fn()
    const { rerender } = render(<YearReviewNotice today="2026-12-25" onOpen={open} />)
    fireEvent.click(screen.getByText('打开年终总结'))
    expect(open).toHaveBeenCalledOnce()
    expect(screen.queryByText('打开年终总结')).toBeNull()

    rerender(<YearReviewNotice today="2027-01-01" onOpen={open} />)
    fireEvent.click(screen.getByRole('button', { name: '关闭' }))
    expect(open).toHaveBeenCalledOnce()
    expect(screen.queryByText('打开年终总结')).toBeNull()
  })

  it('retries a failed load and offers no poster when the current year is empty', async () => {
    vi.mocked(invoke).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([
      { date: '2026-01-01', total: 0, keyboard: 0, mouse_single: 0 },
      { date: '2025-12-31', total: 12, keyboard: 12, mouse_single: 0 },
    ])
    render(<YearReviewTab today="2026-01-01" />)
    fireEvent.click(await screen.findByText('刷新'))
    expect(await screen.findByText('这一年还没有功德记录')).toBeVisible()
    expect(screen.queryByText('生成分享图')).toBeNull()
    expect(screen.getByRole('combobox')).toHaveTextContent('2026')
  })

  it('saves only after a destination has been selected', async () => {
    vi.mocked(save).mockResolvedValueOnce(null).mockResolvedValueOnce('/tmp/merit.png')
    expect(await savePoster(2025, 'data:image/png;base64,example')).toBeNull()
    expect(invoke).not.toHaveBeenCalled()
    await savePoster(2025, 'data:image/png;base64,example')
    expect(invoke).toHaveBeenCalledWith('export_png_to_app_data', {
      fileName: 'CyberZen-2025.png', exportPath: '/tmp/merit.png', pngBase64: 'data:image/png;base64,example',
    })
  })
})
