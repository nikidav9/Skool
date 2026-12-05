export function Mascot({ className = '' }: {className?: string}) {
  return <svg className={`tutor-mascot ${className}`} viewBox="0 0 320 196" aria-hidden="true" focusable="false">
    <path d="M3 176c0-23 21-34 41-29-4-36 17-62 50-62 25 0 43 10 48 27 11-17 32-23 49-12 10-29 40-48 67-36 38 14 35 50 32 65 21 1 31 14 28 34-2 15-15 23-34 23H32c-18 0-29-2-29-10Z" fill="#a9f0df"/>
    <path d="M105 174c2-45 17-87 47-108 26-18 61-12 82 9 22 21 36 60 43 107-38 13-136 12-172-8Z" fill="#1465ff"/>
    <path d="M133 87c18-31 55-41 84-25 16 9 28 24 34 41-23-27-92-29-118-16Z" fill="#3e92ff"/>
    <g transform="rotate(-12 189 61)">
      <path fill="#162640" d="M155 37v34c18 15 44 17 61 2V37Z"/>
      <path fill="#273957" d="m132 33 47-19 57 18c4 1 4 6 0 8l-47 23-56-23c-4-2-4-5-1-7Z"/>
      <path d="M222 39q13 10 11 35" fill="none" stroke="#ecaa23" strokeWidth="4"/><path d="M233 71l-5 9 10 1-1-9Z" fill="#ffca46"/>
    </g>
    <ellipse cx="165" cy="113" rx="15" ry="21" fill="white" transform="rotate(-14 165 113)"/>
    <ellipse cx="202" cy="110" rx="15" ry="21" fill="white" transform="rotate(-14 202 110)"/>
    <ellipse cx="161" cy="116" rx="8" ry="12" fill="#162640"/><ellipse cx="198" cy="113" rx="8" ry="12" fill="#162640"/>
    <path d="M175 138q8 9 15 0" fill="none" stroke="#163958" strokeWidth="3" strokeLinecap="round"/>
    <path fill="#dce8ff" d="M52 144q-2-5 3-5h81q6 0 7 5l14 41h67q4 0 4 4H65Z"/>
    <path fill="#b7cdfc" d="M64 186h164v6H66Z"/><circle cx="109" cy="165" r="5" fill="white"/>
    <path d="m90 72-7-12m18 4-1-15m-17 33-15-4" stroke="#ffcb4e" strokeWidth="4" strokeLinecap="round"/>
    <path d="M286 47v15m-7-7h14M54 108v10m-5-5h10" stroke="#579bff" strokeWidth="2.5" strokeLinecap="round"/>
  </svg>;
}
