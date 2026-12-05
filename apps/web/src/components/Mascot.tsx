import { useId } from 'react';

export function Mascot({className='',variant='laptop'}:{className?:string;variant?:'laptop'|'homework'|'compact'|'lock'|'notes'}) {
  const uid=useId();
  const url=(part:string)=>`url(#${uid}-${part})`;
  const homework=variant==='homework',compact=variant==='compact',lock=variant==='lock',notes=variant==='notes';
  return <svg className={`tutor-mascot ${className}`} viewBox={homework?"0 62 320 156":"0 0 320 218"} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-blob`} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#369cfa"/><stop offset=".53" stopColor="#2675f1"/><stop offset="1" stopColor="#265be5"/></linearGradient>
      <linearGradient id={`${uid}-cloud`}><stop stopColor="#9cf2de"/><stop offset="1" stopColor="#b3eee1"/></linearGradient>
      <linearGradient id={`${uid}-cap`} x2=".6" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#383e52"/><stop offset="1" stopColor="#1e2436"/></linearGradient>
      <linearGradient id={`${uid}-device`} x2=".3" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#eef1ff"/><stop offset="1" stopColor="#c9d5f6"/></linearGradient>
    </defs>
    <g transform={homework?"translate(320 0) scale(-1 1)":undefined}>
      <path d="M1 198c1-20 15-30 34-37 16-6 32-8 47-7-1-24 9-42 25-55-23-18-38-51-29-74 8-22 28-30 53-24 26 5 37 20 44 44 4 15 9 35 21 44 18-5 33 2 43 16 17-2 32 7 38 23 14 0 24 9 27 23 13 4 18 14 16 25-2 20-18 30-42 35H31c-22 0-32-5-30-13Z" fill={url('cloud')}/>
      <path d="M86 210c-5-7-4-19 1-38 14-44 36-82 67-101 21-13 47-15 65-1 26 20 48 75 57 122 2 13 1 19-9 20l-170 1q-8 0-11-3Z" fill={url('blob')}/>
      {!homework&&!compact&&<g>
        <path d="m196 55 5 28q13 11 29 12l18-4q12-8 16-29l-38-14Z" fill="#1b2335"/>
        <path d="M201 62l18 12 37 10-7 7q-16 9-47-7Z" fill="#293149"/>
        <path d="M196 37l47-10q5-1 8 2l41 33q4 3-1 7l-53 6-49-29q-6-5 7-9Z" fill="#111827"/>
        <path d="M194 35l50-10q5-1 8 3l40 30q4 4-2 7l-49 8-52-30q-5-4 5-8Z" fill={url('cap')}/>
        <path d="M286 65q1 12 0 22" fill="none" stroke="#f5bd41" strokeWidth="2.1"/><path d="M283 85q3-4 6 0l3 17q-8 3-14 0Z" fill="#f9c142"/>
      </g>}
      {compact&&<g transform="rotate(-27 209 71)"><path d="M179 62q0-27 29-31 30-2 38 28l-34 13Z" fill="#b8d7ff"/><path d="M198 61q-1-21 14-29 23 0 33 28l-14 8Z" fill="#79acf5"/><ellipse cx="211" cy="66" rx="43" ry="9" fill="#182b59"/></g>}
      <ellipse cx="168" cy="123" rx="15.5" ry="23" fill="#fff" transform="rotate(17 168 123)"/>
      <ellipse cx="203" cy="123" rx="15.5" ry="23.5" fill="#fff" transform="rotate(17 203 123)"/>
      <ellipse cx="168" cy="124" rx="10.5" ry="15.5" fill="#151e35" transform="rotate(14 168 124)"/>
      <ellipse cx="203" cy="124" rx="10.5" ry="15.5" fill="#151e35" transform="rotate(14 203 124)"/>
      <path d="M215 178c-26-8-38 27-12 33" fill="none" stroke="#162745" strokeWidth="3.4" strokeLinecap="round"/>
      {!lock&&!notes&&!compact&&<>
        <path d="M61 138h70q9 0 12 9l16 43h38v8l-105 2q-6-1-7-8l-27-51Z" fill="#fff"/>
        <path d="M60 143h73q4 0 6 5l17 45 35 1v5H86Z" fill={url('device')}/>
        <path d="M85 198h105q4 6 9 11l-98 2q-10 0-16-13Z" fill="#142f6b"/>
        <ellipse cx="109" cy="166" rx="4.5" ry="5.5" fill="#f0f4fd"/>
      </>}
      {notes&&<g transform="rotate(-10 106 171)"><rect x="72" y="115" width="66" height="99" rx="8" fill="#d5e4fb"/><rect x="76" y="115" width="61" height="93" rx="8" fill="#fafbff"/><path d="M87 121q-4-21 4-19m7 19q-4-21 4-19m7 19q-4-21 4-19m7 19q-4-21 4-19" fill="none" stroke="#283f70" strokeWidth="3"/><path d="M84 138h43m-43 15h43m-43 15h43m-43 15h43" stroke="#c0d5fa" strokeWidth="2"/></g>}
      {lock&&<g><path d="M111 174v-13a23 23 0 0 1 46 0v13" fill="none" stroke="#f4fbff" strokeWidth="10"/><rect x="97" y="168" width="74" height="51" rx="13" fill="#eef6ff"/><path d="M132 181a7 7 0 0 0-3 13l-2 12h11l-2-12a7 7 0 0 0-4-13" fill="#0870ed"/></g>}
      {!homework&&<path d="m45 127 13 5m1-22 11 13m9-17 4 13" fill="none" stroke="#f9bf2b" strokeWidth="5" strokeLinecap="round"/>}
    </g>{homework&&<path d="m49 101 13 5m1-23 11 13m9-17 4 13" fill="none" stroke="#f9bf2b" strokeWidth="5" strokeLinecap="round"/>}
  </svg>;
}
