import { expect, it, vi } from 'vitest'
import { cardRecord, readCard } from './weight-card.js'
import { parseWeights } from './weight-import.js'

it('只组合独立日期、主读数和选中的单位，保留两位小数', () => {
  const text = cardRecord('2025 年 3 月 9 日', ' 63 . 85\n', 'kg')
  expect(parseWeights(text, new Date(2025, 3, 1)).rows).toMatchObject([
    { d: '2025-03-09', kg: 63.85, dateOnly: true },
  ])
  expect(parseWeights(cardRecord('2025年3月9日', '127.70', '斤'), new Date(2025, 3, 1)).rows[0].kg).toBe(
    63.85
  )
})
it('日期、单位或小数点不明时不推测，忽略变化量和其他指标', () => {
  const day = '2025年3月9日'
  for (const s of ['6790', '上升0.50kg', '23.4 BMI', '19.5%', '68.25 09:35'])
    expect(cardRecord(day, s, 'kg')).toBe('')
  expect(cardRecord(day, '68.25', undefined)).toBe('')
  expect(cardRecord('09:35', '68.25', 'kg')).toBe('')
})

it('根据主读数和单位选择器定位阿福卡片，仅识别两行', async () => {
  const data = new Uint8ClampedArray(600 * 1000 * 4).fill(255)
  function rect(x, y, w, h, rgb) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) data.set(rgb, (j * 600 + i) * 4)
  }
  const ink = [16, 20, 50],
    blue = [170, 210, 255],
    white = [255, 255, 255]
  rect(210, 285, 180, 22, ink)
  rect(210, 370, 180, 55, ink)
  rect(210, 445, 180, 16, ink)
  rect(210, 520, 180, 24, ink)
  const ctx = { drawImage: vi.fn(), getImageData: () => ({ data }) }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('createImageBitmap', async () => ({ height: 2400, width: 1200, close: vi.fn() }))
  const worker = {
    setParameters: vi.fn(),
    recognize: vi.fn(async canvas => ({ data: { text: canvas.width === 900 ? '2025年2月1日' : '123.50' } })),
  }
  const scan = () => readCard({}, worker, { SINGLE_LINE: 7, RAW_LINE: 13 })
  try {
    expect(await scan()).toBe('')
    expect(worker.recognize).not.toHaveBeenCalled()
    rect(510, 185, 50, 40, blue)
    expect(await scan()).toBe('2025年2月1日 123.50 kg')
    rect(510, 185, 50, 40, white)
    rect(450, 185, 50, 40, blue)
    expect(await scan()).toBe('2025年2月1日 123.50 斤')
    expect(worker.recognize).toHaveBeenCalledTimes(4)
  } finally {
    vi.unstubAllGlobals()
  }
})
