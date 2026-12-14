import { readFileSync } from 'node:fs'

// 识别程序、模型与许可都随站点同源发布。只有用户主动选图才下载模型。
const assets = {
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  'worker.min.js.LICENSE.txt': 'tesseract.js/dist/worker.min.js.LICENSE.txt',
  'core.wasm.js': 'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'chi_sim.traineddata.gz': '@tesseract.js-data/chi_sim/4.0.0_best_int/chi_sim.traineddata.gz',
  'LICENSE-js.txt': 'tesseract.js/LICENSE.md',
  'LICENSE-core.txt': 'tesseract.js-core/LICENSE',
}
export default function ocrAssets() {
  const files = new Map(
    Object.entries(assets).map(([key, name]) => [
      'ocr-v7/' + key,
      new URL('../node_modules/' + name, import.meta.url),
    ])
  )
  return {
    name: 'gymgym-ocr',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = files.get(req.url.slice(1))
        if (!path) return next()
        res.setHeader(
          'Content-Type',
          req.url.endsWith('.js') ? 'application/javascript' : 'application/octet-stream'
        )
        res.end(readFileSync(path))
      })
    },
    generateBundle() {
      for (const [fileName, path] of files)
        this.emitFile({ type: 'asset', fileName, source: readFileSync(path) })
    },
  }
}
