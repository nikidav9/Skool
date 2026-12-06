import atlas from '../assets/reference/dashboard-glyphs.png?inline';

const glyph = { home:0, users:1, date:2, review:3, coins:4, today:5, tasks:6, progress:7, income:8, bell:9 } as const;
type ReferenceGlyphName = keyof typeof glyph;
export function ReferenceGlyph({name,className=''}:{name:ReferenceGlyphName;className?:string}) {
  return <i className={`ref-glyph ref-glyph-${name} ${className}`} aria-hidden="true" style={{maskImage:`url(${atlas})`,maskPosition:`${glyph[name]*100/9}% center`}}/>;
}
