import { localDate } from './dates.js'

// 从手表数据、按组复制的表格和训练后感受中分离实际训练行。
const heading = /^(背部?|二头肌?|三头肌?|肩部?|胸部?|腿部?|臀部?|手臂|核心|有氧)(?:力量)?训练$/
const group = s => (/二头|三头/.test(s) ? '手臂' : s.replace('部', ''))
const setCell =
  /^(?:第[一二三四五六七八九十\d]+组[: ]*)?(?:自重|热身|\d+(?:\.\d+)?\s*(?:kg|公斤|千克|磅|lbs?|组|次|秒|分|[×*x/]))/i
const blank = /^[-—–/]+$/

export function readSummary(text, now = new Date()) {
  const meta = {
    day: localDate(now),
    title: '',
    notes: [],
    feedback: [],
    advice: [],
    sections: new Map(),
    categories: new Map(),
  }
  const lines = []
  let section = '',
    category = '',
    mode = 'log',
    previous = '',
    total = false
  for (const raw of text.split(/\n/)) {
    let s = raw
      .normalize('NFKC')
      .replace(/\*\*|__|`/g, '')
      .trim()
      .replace(/^[#>\s]+/, '')
      .replace(/^(?:[一二三四五六七八九十]+、|\d+[、.)]\s*(?=[^\d\s]))/, '')
    if (!s || blank.test(s)) continue
    if (mode === 'advice') {
      if (!/^(?:训练顺序|动作|推荐重量|组数×次数)$/.test(s)) meta.advice.push(s)
      continue
    }
    if (
      /^(?:下次|下回|明天|明日|下一次|未来|参考计划|后续计划|建议计划|训练建议|推荐重量|训练顺序|训练计划)/.test(
        s
      )
    ) {
      mode = 'advice'
      meta.advice.push(s)
      continue
    }
    if (/^(?:次日|第二天|训练后|练后|翌日).*(?:反馈|感受|酸痛)/.test(s)) {
      mode = 'feedback'
      continue
    }
    if (mode === 'feedback') {
      meta.feedback.push(s)
      continue
    }
    const dated = s.match(/^(?:(\d{4})[年./-])?(\d{1,2})[月./-](\d{1,2})(?:日|号|(?=[ |]|$))\s*[|: -]*(.*)$/)
    if (dated && (dated[1] || s.includes('月'))) {
      const [, y, m, d, title] = dated
      let year = Number(y || now.getFullYear())
      if (!y && +m > now.getMonth() + 1) year--
      meta.day = year + '-' + m.padStart(2, '0') + '-' + d.padStart(2, '0')
      meta.title = title.trim()
      continue
    }
    if (/^(?:合计|总计|总组数|共计)/.test(s)) {
      total = true
      s = s.replace(/^(合计|总计|总组数|共计)[: ]*/, '')
      if (!s) continue
    }
    if (total && /^\d+\s*组/.test(s)) {
      meta.total = parseInt(s)
      total = false
      continue
    }
    if (/^(?:Apple Watch|运动消耗|热量消耗|消耗热量|能量消耗|消耗|\d+\s*(?:千卡|大卡|kcal))/i.test(s)) {
      const kcal = s.match(/(\d+)\s*(?:千卡|大卡|kcal)/i)
      if (kcal) meta.kcal = Number(kcal[1])
      continue
    }
    const duration = s.match(/^(?:训练|总)?(?:时长|用时)[: ]*(\d+)\s*分/)
    if (duration) {
      meta.minutes = Number(duration[1])
      continue
    }
    const muscle = s.match(heading)
    if (muscle) {
      section = group(muscle[1])
      category = muscle[1]
      previous = ''
      continue
    }
    if (/^(?:背部?|二头肌?|三头肌?|肩部?|胸部?|腿部?|臀部?|手臂|核心|有氧)(?:训练)?[: ]*\d+\s*组$/.test(s)) {
      previous = ''
      continue
    }
    if (/^\d+\s*组$/.test(s) && previous) {
      lines.push(previous + ' ' + s)
      continue
    }
    if (/^(?:训练)?动作(?:名称)?$|^第[一二三四五六七八九十\d]+组$|^(?:训练)?动作.*第一组|^\d+\s*组$/.test(s))
      continue
    if (/^(?:备注|说明|注意)[: ]|暂记|挂片重量|不含.*自重|辅助重量|左右各/.test(s) && !setCell.test(s)) {
      meta.notes.push(s)
      previous = ''
      continue
    }
    const cells = s
      .split(/[|\t]/)
      .map(x => x.trim())
      .filter(Boolean)
    if (cells.length > 1 && cells.slice(1).every(x => blank.test(x) || setCell.test(x))) {
      const sets = cells.slice(1).filter(x => !blank.test(x))
      if (!sets.length) continue
      s = cells[0] + ' ' + sets.join(',')
    }
    if (setCell.test(s) && previous) {
      s = s.replace(/^第[一二三四五六七八九十\d]+组[: ]*/, '')
      lines.push(previous + ' ' + s)
    } else {
      previous = !/\d/.test(s) && !setCell.test(s) ? s.replace(/:$/, '').trim() : ''
      lines.push(s)
      if (section) {
        meta.sections.set(s, section)
        meta.categories.set(s, category)
      }
    }
  }
  meta.advice = meta.advice
    .join('\n')
    .replace(/^(\d{1,2})\n([^\n]+)\n([^\n]+)\n(\d+组?×[^\n]+)/gm, '$1. $2  $3  $4')
  return { lines, meta }
}
