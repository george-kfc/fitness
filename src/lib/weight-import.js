import { localDate } from './dates.js'

// 要求日期和明确单位。拒绝把体脂率、BMI 或目标体重等相邻数字当成称重。
const datePattern =
  /^(今天|昨天|前天|(?:(\d{4})[年./-])?(\d{1,2})[月./-](\d{1,2})日?)(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?)?$/
const valuePattern = /^(?:体重\s*:?\s*)?(\d{1,3}(?:\.\d{1,2})?)\s*(kg|公斤|千克|斤)$/i

function parseDate(match, now) {
  const [, day, year, month, date, hour, minute] = match
  const time = new Date(now)
  if (month) {
    const y = year ? +year : now.getFullYear() - Number(+month > now.getMonth() + 1)
    time.setFullYear(y, +month - 1, +date)
    if (time.getMonth() + 1 !== +month || time.getDate() !== +date || time.getFullYear() !== y) return
  } else time.setDate(now.getDate() - ['今天', '昨天', '前天'].indexOf(day))
  if (+hour > 23 || +minute > 59) return
  time.setHours(Number(hour || 0), Number(minute || 0), 0, 0)
  if (time > now) return
  return { d: localDate(time), t: +time, dateOnly: !hour }
}

export function parseWeights(text, now = new Date()) {
  const lines = text
    .normalize('NFKC')
    .split(/\r?\n/)
    .map(s =>
      s
        .replace(/[|,\t]/g, ' ')
        .replace(/(\d)\s*([年月])\s*(?=\d)/g, '$1$2')
        .replace(/(\d)\s+日/g, '$1日')
        .replace(/(\d)\s*([:./-])\s*(?=\d)/g, '$1$2')
        .replace(/(今|昨|前)\s+天/g, '$1天')
        .replace(/公\s+斤/g, '公斤')
        .replace(/千\s+克/g, '千克')
        .replace(/k\s+g/gi, 'kg')
        .replace(/体\s+重/g, '体重')
        .trim()
    )
    .filter(s => s && !/^(体重|称重)\s*(记录|历史|详情)$/.test(s))
  const rows = new Map(),
    issues = [],
    duplicates = new Set()
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].replace(/\s+/g, ' ')
    const reversed = raw.match(/^(\d+(?:\.\d+)?\s*(?:kg|公斤|千克|斤))\s+(.+)$/i)
    const parts = reversed
      ? [raw, reversed[2], reversed[1]]
      : raw.match(/^(.+?)\s+((?:体重\s*:?\s*)?\d+(?:\.\d+)?\s*(?:kg|公斤|千克|斤))$/i)
    const date = (parts ? parts[1] : raw).match(datePattern)
    const value = (parts ? parts[2] : lines[i + 1] || '').match(valuePattern)
    if (!date || !value) {
      issues.push(raw)
      continue
    }
    if (!parts) i++
    const stamp = parseDate(date, now)
    const kg = Number((Number(value[1]) / (value[2] === '斤' ? 2 : 1)).toFixed(3))
    if (!stamp || kg <= 20 || kg >= 300) {
      issues.push(parts ? raw : raw + ' ' + value[0])
      continue
    }
    const old = rows.get(stamp.d)
    if (old) duplicates.add(stamp.d)
    if (!old || stamp.t > old.t) rows.set(stamp.d, { ...stamp, kg })
  }
  return { rows: [...rows.values()].sort((a, b) => b.t - a.t), issues, duplicates }
}
