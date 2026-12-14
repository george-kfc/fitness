import { EXERCISES } from '../data/exercises.js'
import regions from '../data/exercise-regions.js'
import { localDate } from './dates.js'
import { workSets } from './review.js'

function partName(entry, exercise) {
  const part = [entry.category, entry.m, exercise?.m].find(s => typeof s === 'string' && s.trim())?.trim()
  if (!part) return '未分类'
  if (/^[背胸肩腿臀]$/.test(part)) return part + '部'
  if (/^[二三]头$/.test(part)) return part + '肌'
  if (part !== '手臂') return part
  const primary = regions[entry.exId]?.p || []
  const name = entry.name || exercise?.n || ''
  if (primary.includes('biceps') || /二头|弯举/.test(name)) return '二头肌'
  if (primary.includes('triceps') || /三头|臂屈伸|下压/.test(name)) return '三头肌'
  return part
}

// 每个部位独立按训练时间倒序。每次只取该部位的正式组，不修改历史或正在进行的训练。
export function referenceByPart(workouts, customEx = []) {
  const library = new Map([...EXERCISES, ...customEx].map(e => [e.id, e]))
  const parts = new Map()
  for (const workout of [...workouts].sort((a, b) => b.start - a.start)) {
    const groups = new Map()
    for (const entry of workout.entries) {
      const sets = workSets(entry)
      if (!sets.length) continue
      const ex = library.get(entry.exId)
      const part = partName(entry, ex)
      const record = { ...entry, name: entry.name || ex?.n || entry.exId, sets }
      for (const group of new Set(['全部', part])) {
        if (!groups.has(group)) groups.set(group, [])
        groups.get(group).push(record)
      }
    }
    for (const [part, entries] of groups) {
      if (!parts.has(part)) parts.set(part, [])
      parts.get(part).push({ date: localDate(workout.start), entries, notes: workout.notes })
    }
  }
  return parts
}

export function latestExercises(sessions) {
  const latest = new Map()
  for (const { date, entries } of sessions) {
    for (const entry of entries) {
      if (!latest.has(entry.exId)) latest.set(entry.exId, { date, entry })
    }
  }
  return [...latest.values()]
}
