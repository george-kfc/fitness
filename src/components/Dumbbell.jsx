function Plate({ x, scale = 1 }) {
  return (
    <g transform={'translate(' + x + ' 0) scale(' + scale + ')'}>
      <path d="M0 -60 H19 A33 60 0 0 1 19 60 H0Z" fill="url(#rim)" stroke="#090b0a" />
      <ellipse cx="0" rx="33" ry="60" fill="url(#face)" stroke="#090b0a" strokeWidth="1.6" />
      <ellipse cx="-1" rx="29.5" ry="55" stroke="#90938d" strokeWidth=".8" fill="#191c1d" />
      <ellipse rx="26" ry="49" fill="url(#face)" stroke="#070909" strokeWidth="2" />
      <ellipse rx="19" ry="37" fill="#111414" stroke="#545955" />
      <path
        d="M-19 -27A24 45 0 0 1 19 -27 M-19 27A24 45 0 0 0 19 27"
        stroke="#d1ff52"
        strokeWidth="2"
        fill="none"
      />
      <ellipse rx="12" ry="22" fill="url(#face)" stroke="#000" />
      <ellipse rx="7" ry="14" fill="#080a09" stroke="#777" />
    </g>
  )
}

export default function Dumbbell() {
  return (
    <svg className="iron" viewBox="0 0 270 230" aria-hidden="true">
      <defs>
        <linearGradient id="rim" x2="0" y2="1">
          {['#0d1010', '#646969', '#2e3233', '#151817', '#080909', '#070909', '#252928', '#020303'].map(
            (color, i) => (
              <stop key={i} offset={i / 7} stopColor={color} />
            )
          )}
        </linearGradient>
        <linearGradient id="face" x2=".69" y2="1">
          <stop stopColor="#707573" />
          <stop offset=".38" stopColor="#343839" />
          <stop offset="1" stopColor="#101111" />
        </linearGradient>
        <linearGradient id="grip" x2="0" y2="1">
          {['#1c2121', '#f7feed', '#838d87', '#48504b', '#171c18', '#83908a'].map((color, i) => (
            <stop key={i} offset={i / 5} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <g transform="translate(134 114) rotate(-32)">
        <Plate x={83} scale={0.83} />
        <Plate x={60} scale={0.93} />
        <Plate x={37} scale={0.88} />
        <path d="M-65 -11H37A6 11 0 0 1 37 11H-65Z" fill="url(#grip)" stroke="#232722" />
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            d="M-5 -10L5 10M5 -10L-5 10"
            transform={'translate(' + (i * 3 - 41) + ' 0)'}
            stroke="#181b17"
            strokeWidth=".7"
            opacity=".64"
          />
        ))}
        <Plate x={-57} />
        <Plate x={-83} scale={1.07} />
        <Plate x={-108} scale={0.89} />
      </g>
    </svg>
  )
}
