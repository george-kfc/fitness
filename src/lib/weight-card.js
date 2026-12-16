// 阿福身材管理卡片。按宽度归一化后寻找大号主读数及它上方的日期，
// 不把变化量、BMI、折线图刻度送入数字识别。
function findRows(pixels, width, height) {
  const rows = []
  for (let y = 0; y < height; y++) {
    let count = 0
    for (let x = 150; x < 450; x++) {
      const i = (y * width + x) * 4
      if (pixels[i] < 105 && pixels[i + 1] < 105 && pixels[i + 2] < 145) count++
    }
    if (count < 4) continue
    const prev = rows[rows.length - 1]
    if (prev && y <= prev.end + 2) prev.end = y
    else rows.push({ start: y, end: y })
  }
  return rows.filter(r => r.end - r.start >= 9)
}

// 右上角蓝底切换器的白色选中区域。两边对比不明显时不猜单位。
function activeUnit(pixels, width, y) {
  let left = 0,
    right = 0
  for (let row = y - 123; row < y - 57; row++) {
    for (let x = 450; x < 503; x++) {
      const i = (row * width + x) * 4
      const j = i + 60 * 4
      const white = k => pixels[k] > 239 && pixels[k + 1] > 239 && pixels[k + 2] > 239
      const blue = k => pixels[k + 2] > 220 && pixels[k + 2] - pixels[k] > 45
      if (white(i) && blue(j)) left++
      if (white(j) && blue(i)) right++
    }
  }
  if (left > 650 && right < 120) return 'kg'
  if (right > 650 && left < 120) return '斤'
}

export function cardRecord(date, value, unit) {
  const clean = s => s.normalize('NFKC').replace(/\s/g, '')
  const day = clean(date).match(/^(20\d{2})年(\d{1,2})月(\d{1,2})日$/)
  const weight = clean(value)
  if (!day || !/^\d{2,3}\.\d{1,2}$/.test(weight) || !['kg', '斤'].includes(unit)) return ''
  return day[0] + ' ' + weight + ' ' + unit
}

export async function readCard(file, worker, PSM) {
  if (typeof createImageBitmap !== 'function') return ''
  const img = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  try {
    canvas.width = 600
    const h = Math.round((img.height * 600) / img.width)
    canvas.height = Math.min(h, 1000)
    ctx.drawImage(img, 0, 0, 600, h)
  } finally {
    img.close()
  }
  const pixels = ctx.getImageData(0, 0, 600, canvas.height).data
  const rows = findRows(pixels, 600, canvas.height)
  for (let i = 1; i < rows.length; i++) {
    const date = rows[i - 1],
      value = rows[i]
    const size = value.end - value.start
    const gap = value.start - date.end
    if (size < 40 || size > 88 || gap < 25 || gap > 100 || date.end - date.start > 36) continue
    const unit = activeUnit(pixels, 600, Math.round((date.start + date.end) / 2))
    if (!unit) continue
    const read = async (row, chars) => {
      const crop = document.createElement('canvas')
      const scale = row === date ? 3 : 1
      const height = row.end - row.start + 17
      crop.width = 300 * scale
      crop.height = height * scale
      crop.getContext('2d').drawImage(canvas, 150, row.start - 8, 300, height, 0, 0, crop.width, crop.height)
      await worker.setParameters({
        tessedit_pageseg_mode: row === date ? PSM.SINGLE_LINE : PSM.RAW_LINE,
        tessedit_char_whitelist: chars,
      })
      return (await worker.recognize(crop)).data.text
    }
    const day = await read(date, '0123456789年月日')
    const weight = await read(value, '0123456789.')
    return cardRecord(day, weight, unit)
  }
  return ''
}
