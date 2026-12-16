import { readCard } from './weight-card.js'
// 由同源 Web Worker 在用户设备中读取截图，不调用任何图片上传接口。
export async function readWeightImage(file) {
  const { createWorker, PSM } = await import('tesseract.js')
  const base = new URL('./ocr-v7/', document.baseURI).href
  let timer
  let stopped = false
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('截图识别超时')), 60000)
  })
  const task = createWorker('chi_sim', 1, {
    workerPath: base + 'worker.min.js',
    workerBlobURL: false,
    corePath: base + 'core.wasm.js',
    langPath: base,
    errorHandler: () => {},
  }).then(async worker => {
    try {
      if (stopped) return ''
      const card = await readCard(file, worker, PSM).catch(() => '')
      if (card) return card
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, tessedit_char_whitelist: '' })
      const { data } = await worker.recognize(file)
      return data.text.trim()
    } finally {
      await worker.terminate()
    }
  })
  try {
    return await Promise.race([task, timeout])
  } finally {
    stopped = true
    clearTimeout(timer)
  }
}
