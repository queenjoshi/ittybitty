import Wordmark from './wordmark';
const groups={
  Create:{lab:'Itty Lab',mint:'Mint',inventory:'My Itties',expansions:'Expansion packs'},
  Collection:{vault:'Hall of Fame'},
  Discover:{about:'About Itty Bitty',faq:'FAQ',privacy:'Privacy',terms:'Terms'}
};
export default function Footer(){
  return <footer className="itty-footer">
    <div><a href="/" className="itty-name"><Wordmark footer/></a>
    <p>© {new Date().getUTCFullYear()} <a href="https://thehouseofjoshi.com/">The House of Joshi ↗</a></p></div>
    {Object.entries(groups).map(([title,links])=><nav key={title} aria-label={title}>
      <strong>{title}</strong>
      {Object.entries(links).map(([path,label])=><a key={path} href={'/'+path}>{label}</a>)}
    </nav>)}
  </footer>
}
