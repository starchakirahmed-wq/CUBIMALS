import type { Ref } from 'react'

export function Spark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 28" fill="currentColor" aria-hidden="true">
      <path d="M12 0C13.9 9.3 15.8 11.5 24 14 15.8 16.1 14 18.7 12 28 9.9 18.7 8.3 16.1 0 14 8.3 11.5 10.1 9.3 12 0Z" />
    </svg>
  )
}

export function Compass({ dial }: { dial: Ref<HTMLSpanElement> }) {
  return (
    <span className="compass-dial" ref={dial}>
      <svg viewBox="0 0 106 112" aria-hidden="true">
        <defs>
          <linearGradient id="metal" x1="0.15" y1="0" x2="0.75" y2="1">
            <stop stopColor="#fff2b0" />
            <stop offset=".33" stopColor="#d9a249" />
            <stop offset=".67" stopColor="#ffdf83" />
            <stop offset="1" stopColor="#ad702e" />
          </linearGradient>
          <radialGradient id="face">
            <stop stopColor="#293e67" />
            <stop offset="1" stopColor="#0e193b" />
          </radialGradient>
        </defs>
        <g transform="translate(53 60)">
          <circle r="43" fill="url(#face)" stroke="#161538" strokeWidth="5" opacity=".84" />
          <circle r="43" stroke="url(#metal)" strokeWidth="2.25" fill="none" />
          <circle r="39.3" stroke="#c9a557" strokeWidth=".85" fill="none" />
          <circle r="32" stroke="#dbbd80" strokeWidth=".5" fill="none" />
          {Array.from({ length: 48 }, (_, i) => (
            <path key={i} d={`M0 39v-${i % 3 ? 2.6 : 5.9}`} stroke="#fcdc95" opacity=".88"
              strokeWidth={i % 3 ? 0.78 : 1.39} transform={`rotate(${i * 7.5})`} />
          ))}
          {[45, 135, 225, 315].map(a => (
            <path key={a} transform={`rotate(${a})`} d="M0-33 6-5 0 0-6-5Z" fill="#d49741" />
          ))}
          {[0, 90, 180, 270].map(a => (
            <g key={a} transform={`rotate(${a})`}>
              <path d="M0-48 9 0H-9Z" stroke="#543729" strokeWidth="1.25" fill="#a86828" />
              <path d="M0-48V0H-9Z" fill="#ffe598" />
            </g>
          ))}
          <g transform="rotate(21)">
            <path d="M0-34 6 0 0 34-6 0Z" fill="#fff8db" stroke="#362441" strokeWidth="2" />
            <path d="M0-34 6 0H-6Z" fill="#ff543f" />
            <path d="M0-34 6 0H0Z" fill="#b32227" />
            <path d="M0 34 6 0H0Z" fill="#c5bfd0" />
          </g>
          <circle r="6" fill="url(#metal)" stroke="#653c30" strokeWidth="1.75" />
          <circle r="2.6" fill="#fff9cb" />
        </g>
        <text textAnchor="middle" x="53" y="12" fill="#ffe49d" fontSize="14" fontWeight="1000">N</text>
      </svg>
    </span>
  )
}