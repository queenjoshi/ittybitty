export default function Wordmark(){
  const top='M97 42V126 M158 39H237 M197 40V126 M298 39H377 M337 40V126 M438 38L481 87L523 38 M481 86V126';
  const bottom='M36 199V294H87C143 294 139 245 93 245H42H83C135 245 132 199 86 199Z M191 199V294 M251 199H331 M291 200V294 M391 199H471 M431 199V294 M529 199L569 251L610 199 M569 250V294';
  return <svg className="wordmark" viewBox="-8 -3 667 358" aria-hidden="true" fill="none" strokeLinejoin="round" strokeLinecap="round">
    {[top,bottom].map((d,i)=><g key={d}>
      <path d={d} stroke="#301c39" strokeWidth="69" transform="translate(2 14)"/>
      <path d={d} stroke="#301c39" strokeWidth="69"/>
      <path d={d} stroke={i?'#e63763':'#ffc13d'} strokeWidth="56" transform="translate(0 5)"/>
      <path d={d} stroke={i?'#ff6590':'#fff9df'} strokeWidth="55" transform="translate(0 -2)"/>
    </g>)}
    <path d="M62 222h14 M62 271h18" stroke="#301c39" strokeWidth="19"/>
    <path d="M20 190q0-9 12-9h23 M174 208v-9q0-13 10-15 M245 185h25 M385 185h25 M515 194l9 12" stroke="#ffb4c4" strokeWidth="7"/>
  </svg>
}
