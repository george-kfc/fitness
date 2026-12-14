// @ts-check
export const MAX_SETS = 50

/** @param {any} value @param {number} [fallback] @returns {number} */
export function boundedSetCount(value, fallback = 3) {
  const n = Number.isFinite(value) && value > 0 ? value : fallback
  return Math.min(MAX_SETS, Math.max(1, Math.floor(Number.isFinite(n) ? n : 3)))
}

/** @param {import('./types.js').SetEntry} set @param {string} [type] @returns {boolean} */
export function validSet(set, type = 'reps') {
  // 已完成但缺少数值的文字记录可留档，训练界面仍须填完才能打勾。
  if (set.done && set.partial === true) {
    if (type === 'time' && set.sec == null && set.kg == null) return true
    if (type === 'cardio' && set.min == null) return true
    if (type === 'reps')
      return (
        (set.kg == null || (Number.isFinite(set.kg) && set.kg >= 0)) &&
        (set.reps == null || (Number.isInteger(set.reps) && set.reps > 0))
      )
  }
  if (type === 'time') {
    const sec = set.sec ?? set.kg
    return Number.isFinite(sec) && /** @type {number} */ (sec) > 0
  }
  if (type === 'cardio')
    return (
      Number.isFinite(set.min) &&
      /** @type {number} */ (set.min) > 0 &&
      [set.speed, set.incl].every(value => value == null || (Number.isFinite(value) && value >= 0))
    )
  return (
    Number.isFinite(set.kg) &&
    /** @type {number} */ (set.kg) >= 0 &&
    Number.isInteger(set.reps) &&
    /** @type {number} */ (set.reps) > 0
  )
}
