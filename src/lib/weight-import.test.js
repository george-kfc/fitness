import { it, expect } from 'vitest'
import { parseWeights } from './weight-import.js'
const now = new Date('2026-01-12T12:00:00')
it('识别带时间、跨年、截图换行和斤，按本地日期倒序保留同日最新值', () => {
  const { rows, issues, duplicates } = parseWeights(
    '12月31日\n75公斤\n今天 08:30 148斤\n2026/1/12 07:12 75.1 kg\n昨天 体重：７５.２千克\n2026-01-10,74.8kg',
    now
  )
  expect(issues).toEqual([])
  expect(rows.map(r => [r.d, r.kg])).toEqual([
    ['2026-01-12', 74],
    ['2026-01-11', 75.2],
    ['2026-01-10', 74.8],
    ['2025-12-31', 75],
  ])
  expect(duplicates.has('2026-01-12')).toBe(true)
  expect(rows[0].t).toBe(+new Date('2026-01-12T08:30:00'))
})
it('不猜目标、无单位、相邻指标、异常值和未来日期', () => {
  const { rows, issues } = parseWeights(
    '目标体重 65kg\n2026-02-01 75kg\n1月1日 74.5\n2025/02/29 71kg\n1月1日 BMI 23\n12月1日 330kg\n今天 14:23 78kg\n今天 75kg 体脂 20%',
    now
  )
  expect(rows).toEqual([])
  expect(issues).toHaveLength(8)
})
it('识别截图中日期、标点和单位被空格隔开的行，以及重量在前的列表', () => {
  const { rows, issues } = parseWeights(
    '体重 记录\n1 月 11 日 08 : 30 75 . 5 k g\n74公斤 2026 - 1 - 10 07:15',
    now
  )
  expect(rows.map(r => [r.d, r.kg])).toEqual([
    ['2026-01-11', 75.5],
    ['2026-01-10', 74],
  ])
  expect(issues).toEqual([])
})
