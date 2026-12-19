'use client';
import {useId,useRef} from 'react';
import {usePathname} from 'next/navigation';

const links=[
  ['/','Home'],['/lab','Itty Lab'],['/mint','Mint'],['/inventory','My Itties'],
  ['/expansions','Expansion packs'],['/tournament','Flash tournament'],
  ['/wins','Win tracker'],['/vault','Hall of Fame'],['/about','About'],['/faq','FAQ'],
];

export default function SiteMenu({chapters,jump,labHref='/lab'}){
  const id=useId();
  const panel=useRef(null);
  const pathname=usePathname();
  return <>
    <button type="button" className="site-trigger" popoverTarget={id} aria-controls={id} aria-label="Menu">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      <span>Menu</span>
    </button>
    <div ref={panel} popover="auto" id={id} className="site-panel" role="navigation" aria-label="Site menu">
      <div className="site-panel-title">Menu<button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Close menu">×</button></div>
      {chapters && <div className="site-story">{chapters.map((title,i)=>
        <button type="button" key={title} onClick={()=>{panel.current.hidePopover();jump(i)}}>{title}</button>)}</div>}
      {links.map(([href,title])=><a key={href} href={href==='/lab'?labHref:href}
        aria-current={pathname===href?'page':undefined} onClick={event=>{
          if(pathname===href) event.preventDefault();
          panel.current.hidePopover();
        }}>{title}<span aria-hidden="true">{pathname===href?'●':'↗'}</span></a>)}
    </div>
  </>;
}
