import { useState, type ReactNode } from 'react';
import { ArrowRight, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMoney } from '../format';

export function ReferenceHeading({icon,title,action,to}: {icon:ReactNode;title:string;action?:string;to?:string}) {
  return <header className="reference-panel-heading"><h2>{icon}{title}</h2>{to&&action&&<Link to={to} className="text-link">{action}<ArrowRight size={15}/></Link>}</header>;
}

const avatarColors=['#e1edff','#ffebe0','#e7e4ff','#dbf5ec'];
export function DemoPortrait({name,variant=0,className=''}:{name:string;variant?:number;className?:string}) {
  const v=variant%4, background=avatarColors[v]!;
  const hair=['#26243b','#754232','#2b2437','#55413a'][v];
  const skin=['#ffc7a0','#efd0b7','#f2bb91','#bf8167'][v];
  return <svg viewBox="0 0 60 60" aria-label={name} role="img" className={`demo-portrait ${className}`}>
    <circle cx="30" cy="30" r="30" fill={background}/>
    <path fill={hair} d={v%2?'M11 41c-1-5 2-13 2-18C13 12 19 6 30 6c13 0 18 8 18 18l2 19-20 7Z':'M15 27c-2-4-3-11 0-14 1-6 13-9 21-7 5-1 10 3 10 9l1 13-15 8-16-3Z'}/>
    <path fill={['#2476db','#e99f89','#635fd5','#379785'][v]} d="M5 48c6-7 16-10 25-10s21 3 25 10a30 30 0 0 1-50 0Z"/>
    <path fill={skin} d="M24 36h12v9q-6 7-12 0Z"/>
    <path fill={skin} d="M17 24q1-8 6-11c6 7 12 6 17 7l3 8c0 12-6 17-13 17-8 0-14-7-13-21Z"/>
    <circle cx="24.5" cy="28" r="1.2" fill="#252035"/><circle cx="35" cy="28" r="1.2" fill="#252035"/>
    <path d="M27 36q3 3 6 0" stroke="#ad6559" strokeWidth="1.15" strokeLinecap="round" fill="none"/>
  </svg>;
}

export function ReferenceIncome({series,currency,link=false,full=false}:{series:{month:string;amountMinor:number}[];currency:string;link?:boolean;full?:boolean}) {
  const [active,setActive]=useState<number | null>(null);
  const peak=Math.max(1,...series.map(item=>item.amountMinor));
  const selected=active!==null&&series[active]?active:Math.max(0,series.length-1);
  const amount=series[selected];
  return <section className={`panel reference-income ${full?'income-full':''}`}>
    <ReferenceHeading icon={<BarChart3 size={21}/>} title={full?'Доход по месяцам':'Доход'} action={link?'Все операции':undefined} to={link?'/finance':undefined}/>
    {series.length?<div className="reference-income-body">
      <div className="income-number" aria-live="polite"><strong>{formatMoney(amount?.amountMinor??0,currency)}</strong><small>{amount?.month}</small></div>
      <div className="reference-bars" aria-label="Поступления по месяцам">{series.map((item,i)=><button type="button" key={`${item.month}-${i}`} aria-pressed={selected===i} aria-label={`${item.month}: ${formatMoney(item.amountMinor,currency)}`} onClick={()=>setActive(i)} onMouseEnter={()=>setActive(i)}>
        <span className="reference-bar-track"><span style={{height:`${Math.max(3,item.amountMinor/peak*100)}%`}}/></span><span>{item.month}</span>
      </button>)}</div>
    </div>:<p>Поступлений пока нет.</p>}
  </section>;
}
