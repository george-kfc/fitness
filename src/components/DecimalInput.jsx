import { useState } from 'react'

// 编辑时保留末尾的小数点和 0，存储层仍只接收数字或空值。
export default function DecimalInput({ value, onNumber, ...props }) {
  const [draft, setDraft] = useState(null)
  return (
    <input
      inputMode="decimal"
      {...props}
      value={draft ?? value ?? ''}
      onChange={event => {
        const text = event.target.value.normalize('NFKC').replace(/[,。]/g, '.')
        if (!/^\d*\.?\d*$/.test(text)) return
        const n = text === '' || text === '.' ? null : Number(text)
        if (n !== null && !Number.isFinite(n)) return
        setDraft(text)
        onNumber(n)
      }}
      onBlur={() => setDraft(null)}
    />
  )
}
