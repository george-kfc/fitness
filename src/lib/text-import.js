import { readSummary } from './training-summary.js'
import { MAX_SETS } from './sets.js'
import { localDate } from './dates.js'

export const promptText = `请根据今天的对话，只整理我确认实际完成的训练，排除未做和被替换的动作。如有下次建议，单独放在全文最后，以“下次建议”开头，不要猜测缺失数字。只输出纯文本，每个动作一行，写清动作名，用 kg、次、组、秒、分钟作单位。重量变化时用中文逗号分隔各组，热身组单独写并标注热身。仅知道组数就只写组数。不要写序号、心得、合计或表格。格式示例（不要照抄示例内容）：
杠铃卧推 60kg × 8次 × 3组
坐姿划船 40kg × 12次，45kg × 10次，45kg × 8次
俯卧撑 3组
平板支撑 45秒 × 3组
跑步机 10分钟`

const aliases = new Map(
  Object.entries({
    卧推: 'bench',
    平板杠铃卧推: 'bench',
    杠铃平板卧推: 'bench',
    哑铃卧推: 'db-bench',
    哑铃平板卧推: 'db-bench',
    杠铃深蹲: 'squat',
    杠铃硬拉: 'deadlift',
    杠铃罗马尼亚硬拉: 'rdl',
    哑铃推肩: 'db-shoulder-press',
    锤式弯举: 'hammer-curl',
    上斜哑铃推胸: 'incline-db',
    坐姿绳索划船: 'seated-row',
    坐姿器械划船: 'seated-row',
    宽距高位下拉: 'lat-pulldown',
    坐姿腿屈伸: 'leg-ext',
    器械腿举: 'leg-press',
    平板撑: 'plank',
    benchpress: 'bench',
    barbellbenchpress: 'bench',
    pushups: 'pushup',
    pullups: 'pullup',
    latpulldown: 'lat-pulldown',
    seatedrow: 'seated-row',
    legpress: 'leg-press',
    plank: 'plank',
  })
)
const key = name =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_-]/g, '')
const numbers = '零一二三四五六七八九十'
const tidy = s =>
  s
    .normalize('NFKC')
    .replace(/\*\*|__|`/g, '')
    .trim()
    .replace(/^(?:[-•●▪·#>]+\s*|\(?\d{1,2}[.)、]\s*(?!\d)|[一二三四五六七八九十]+、)+/, '')
    .replace(/两(?=组|次)/g, '2')
    .replace(/[一二三四五六七八九十](?=组|次)/g, n => numbers.indexOf(n))
    .replace(/公斤|千克|kgs?/gi, 'kg')
    .replace(/秒钟/g, '秒')
    .replace(/lbs?/gi, '磅')
    .replace(/。$/, '')
    .replace(/分钟|min(?:utes?)?/gi, '分')
    .replace(/(\d|kg|磅|lbs?|次|组|秒|分)\s*[xX*✕×]\s*(?=\d)/gi, '$1×')
    .replace(/[|｜]/g, ' ')
    .trim()

// 只接受完整匹配。歧义数据留给用户改，不从计划区间猜实际完成量。
function parseBlock(raw, type) {
  let s = raw
    .replace(/(\d)\s+(?=\d)/g, '$1×')
    .replace(/\s|每组|[():]/g, '')
    .replace(/正式组/g, '')
  const warm = s.includes('热身')
  s = s.replace(/热身组?/g, '').replace(/自重/g, '0kg')
  let count, kg, lb
  s = s.replace(/(\d+(?:\.\d+)?)(?:磅|lbs?)/i, (_, n) => {
    lb = Number(n)
    return (lb * 0.45359237).toFixed(2) + 'kg'
  })
  const weights = [...s.matchAll(/(\d+(?:\.\d+)?)kg/g)]
  const counts = [...s.matchAll(/(\d+)组/g)]
  if (weights.length > 1 || counts.length > 1) return
  if (weights.length) {
    kg = Number(weights[0][1])
    if (kg > 2000) return
    s = s.replace(weights[0][0], '')
  }
  if (counts.length) {
    count = Number(counts[0][1])
    s = s.replace(counts[0][0], '')
  }
  s = s.replace(/^[×,]|[×,]$/g, '').replace(/××/g, '×')
  const pair = s.match(/^(\d+)(次|秒|分)?×(\d+)(次|秒|分)?$/)
  if (pair && count === undefined) {
    // 3×10 表示组×次，60kg×10×3 表示重量×次×组。
    const firstIsReps =
      pair[2] || (kg !== undefined && !pair[4] && raw.search(/kg|磅|lbs?/i) < raw.indexOf('×'))
    if (pair[2] && pair[4]) return
    count = Number(firstIsReps ? pair[3] : pair[1])
    s = firstIsReps ? pair[1] + (pair[2] || '') : pair[3] + (pair[4] || '')
  }
  if (count !== undefined && (!count || count > MAX_SETS)) return
  const base = { done: true, ...(lb !== undefined ? { lb } : {}), ...(warm ? { w: true } : {}) }
  const repeat = set => Array.from({ length: count ?? 1 }, () => ({ ...base, ...set }))
  if (/^(?:未确认|待确认|未知|不详|\?)次?$/.test(s) && kg !== undefined && type === 'reps')
    return repeat({ partial: true, kg })
  if (!s && count !== undefined && (kg === undefined || type === 'reps'))
    return repeat({ partial: true, ...(kg === undefined ? {} : { kg }) })
  const timed = s.match(/^(\d+(?:\.\d+)?)(秒|分)$/)
  if (timed && kg === undefined && type !== 'reps') {
    const seconds = Number(timed[1]) * (timed[2] === '秒' ? 1 : 60)
    if (seconds > 0 && seconds <= 86400)
      return repeat(type === 'cardio' ? { min: seconds / 60 } : { sec: seconds })
    return
  }
  if (type !== 'reps' || !/^\d+(?:次?[/、]\d+)*次?$/.test(s)) return
  const reps = s.replaceAll('次', '').split(/[/、]/).map(Number)
  if (reps.length > MAX_SETS || reps.some(n => !n || n > 10000)) return
  const set = n => ({ reps: n, ...(kg === undefined ? { partial: true } : { kg }) })
  if (reps.length === 1) return repeat(set(reps[0]))
  if (count !== undefined && count !== reps.length) return
  return reps.map(n => ({ ...base, ...set(n) }))
}

function guessMuscle(name, type) {
  if (type === 'cardio') return '有氧'
  const groups = [
    ['胸', /胸|卧推/],
    ['背', /背|划船|下拉|引体|直臂下压/],
    ['肩', /肩|侧平举/],
    ['手臂', /弯举|臂|二头|三头|下压/],
    ['臀', /臀/],
    ['腿', /腿|蹲|提踵/],
    ['核心', /腹|核心|支撑/],
  ]
  return groups.find(([, re]) => re.test(name))?.[0] || '未分类'
}

export function parseTraining(text, library, now) {
  const lookup = new Map()
  for (const e of library) {
    lookup.set(key(e.id), e)
    lookup.set(key(e.n), e)
  }
  const rows = new Map(),
    issues = []
  let previous = ''
  const { lines: rawLines, meta } = readSummary(text, now)
  // 横排表格和“动作 重量×次数”同一行时，保留该行所在的部位。
  const sources = rawLines
    .flatMap(raw => raw.split(/[;；]/).map(text => ({ raw, line: tidy(text) })))
    .filter(x => x.line)
  const lines = sources.map(x => x.line)
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]
    if (/^(?:[-: ]+|(?:今日|今天|本次)?训练(?:总结|记录|回顾|清单)?[: ]?|动作(?:名称)?\s+组数.*)$/.test(line))
      continue
    if (
      line.length > 300 ||
      /未完成|没做|未做|取消|计划|建议|跳过|放弃|合计|总计|休息|目标|预计|下次|改为|替换|\d\s*[-~至–—]\s*\d/.test(
        line
      )
    ) {
      issues.push(line)
      previous = ''
      continue
    }
    line = line.replace(/^第\d+组\s*:?\s*/, '').replace(/^(已完成|完成)[: ]*/, '')
    const split = line.search(/自重|\d+(?:\.\d+)?\s*(?:kg|磅|lbs?|组|次|分|秒|×|\/)/)
    if (split < 0) {
      const next = lines[i + 1] || ''
      if (next.startsWith(line + ' ') || /^(?:第\d+组|\d+\s*(?:kg|组|次|秒|分|×)|自重)/.test(next)) {
        previous = line.replace(/:$/, '').trim()
      } else {
        issues.push(line)
        previous = ''
      }
      continue
    }
    const prefix = line.slice(0, split)
    const name =
      prefix
        .replace(/热身组?|正式组|已完成|完成|做了|共计|共/g, '')
        .replace(/[\s:,、(]+$/, '')
        .trim() || previous
    let data = line
      .slice(split)
      .replace(/,\s*(?=每组)/g, '')
      .replace(/(\d+组)\s*,\s*(?=\d+(?:\.\d+)?kg)/g, '$1 ')
    if (prefix.includes('热身')) data = '热身' + data
    if (
      !name ||
      name.length > 40 ||
      !/[\p{L}]/u.test(name) ||
      /[!?。！？，=×]|[+\-\d.]$/u.test(name) ||
      /^(?:第\d+|时长|体重|总|训练时长|用时|组数|耗时|共|重量|训练时间|RPE|RIR)/i.test(name)
    ) {
      issues.push(lines[i])
      previous = ''
      continue
    }
    const id = key(name)
    const known = lookup.get(id) || lookup.get(key(aliases.get(id) || ''))
    const rowKey = known?.id || 'new:' + id
    const old = rows.get(rowKey)
    const type =
      known?.type ||
      old?.type ||
      (/\d\s*(秒|分)/.test(data) ? (/跑|单车|走|椭圆|有氧/.test(name) ? 'cardio' : 'time') : 'reps')
    data = data.replace(/(\d+组)\s*,\s*(?=\d+次)/g, '$1 ').replace(/(\d+次)\s*,\s*(?=\d+组)/g, '$1 ')
    if (/^\d+组.*次,\s*\d+(?:\.\d+)?kg$/.test(data)) data = data.replace(/次,\s*/, '次 ')
    const parts = data.split(/[,，+]/).map(x => parseBlock(x, type))
    const sets = parts.flat()
    if (
      parts.some(x => !x) ||
      (old?.sets.length || 0) + sets.length > MAX_SETS ||
      (!old && rows.size >= 50)
    ) {
      issues.push(lines[i])
      previous = ''
      continue
    }
    previous = name
    if (old) old.sets.push(...sets)
    else
      rows.set(rowKey, {
        key: rowKey,
        source: name,
        category: meta.categories.get(sources[i].raw) || meta.categories.get(name),
        exId: known?.id,
        name: known?.n || name,
        type,
        m:
          known?.m || meta.sections.get(sources[i].raw) || meta.sections.get(name) || guessMuscle(name, type),
        eq: known?.eq || ['杠铃', '哑铃', '绳索', '器械', '自重'].find(x => name.includes(x)) || '未分类',
        sets,
      })
  }
  const result = [...rows.values()]
  const notes = meta.notes.join('\n')
  for (const row of result) {
    if (/辅助/.test(row.name))
      row.sets.forEach(s => {
        s.assisted = true
      })
    if (/哑铃/.test(row.name) && /哑铃为单只/.test(notes)) row.label = '单只'
    if (/单边|单侧/.test(row.name)) row.label = '单侧'
    for (const note of notes.split(/[;。]/)) {
      const stem = row.source.replace(/^(跪姿|单边|单侧)/, '').split('(')[0]
      if (!note.includes(stem) && !(stem.length >= 3 && note.includes(stem.slice(0, 3)))) continue
      if (note.includes('单侧挂片')) row.label = '单侧挂片'
      const tentative = note.match(/第([一二三四五六七八九十]|\d+)组.*暂记/)
      if (tentative) {
        const index = (Number(tentative[1]) || numbers.indexOf(tentative[1])) - 1
        if (row.sets[index]) row.sets[index].tentative = true
      }
      const half = note.match(/最后一组(\d+)次完整[、, ]*(\d+)次半程/)
      const last = row.sets.at(-1)
      if (half && Number(half[1]) + Number(half[2]) === last.reps) last.half = Number(half[2])
    }
  }
  // 仅在明确说明组数和变式时拆分，保留原备注供核对。
  const curl = result.find(r => r.source === '哑铃弯举' || r.exId === 'db-curl')
  const variation = notes.match(/第一组普通弯举[,、 ]*后([一二两三四五六七八九十]|\d+)组锤式弯举/)
  const hammer = lookup.get('hammercurl')
  if (
    curl &&
    variation &&
    hammer &&
    curl.sets.length === 1 + (Number(variation[1]) || numbers.indexOf(variation[1].replace('两', '二')))
  ) {
    const other = result.find(r => r.exId === hammer.id)
    const sets = curl.sets.splice(1)
    if (other) other.sets.push(...sets)
    else
      result.push({
        ...curl,
        key: hammer.id,
        exId: hammer.id,
        name: hammer.n,
        m: hammer.m,
        eq: hammer.eq,
        sets,
      })
  }
  return { rows: result, issues, meta }
}

export function makeImport(rows, day, minutes, library, uid, now = Date.now()) {
  const date = new Date(day + 'T12:00:00')
  if (!rows.length || !Number.isFinite(+date) || localDate(date) !== day || day > localDate(now))
    throw Error('请选择有效的训练日期')
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440)
    throw Error('时长请填写 1 至 1440 的整数，或留空')
  const created = [],
    entries = []
  for (const row of rows) {
    let ex = row.exId ? library.find(e => e.id === row.exId) : library.find(e => key(e.n) === key(row.name))
    if (!ex) {
      if (row.exId) throw Error('动作库已变化，请重新识别')
      ex = { id: 'c' + uid(), n: row.name, type: row.type, m: row.m, eq: row.eq, custom: true }
      created.push(ex)
    }
    entries.push({
      exId: ex.id,
      name: ex.n,
      m: ex.m,
      eq: ex.eq,
      type: ex.type,
      label: row.label,
      category: row.category,
      sets: row.sets,
    })
  }
  const start = day === localDate(now) ? Math.max(+new Date(day + 'T00:00:00'), now - minutes * 60000) : +date
  return {
    created,
    doc: {
      id: uid(),
      name: '训练记录 · ' + rows.length + ' 个动作',
      d: day,
      start,
      end: start + minutes * 60000,
      entries,
      imported: true,
    },
  }
}

export function signature(entries) {
  return JSON.stringify(
    entries
      .map(e => [e.exId, e.sets.map(s => [s.kg, s.reps, s.sec, s.min, !!s.w])])
      .sort(([a], [b]) => a.localeCompare(b))
  )
}
