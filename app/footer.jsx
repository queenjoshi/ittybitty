const groups={
  Create:{lab:'Itty Lab',mint:'Demo mint',inventory:'My Itties',expansions:'Expansion packs'},
  Play:{tournament:'Flash tournament',wins:'Win tracker',vault:'Hall of Fame'},
  Discover:{about:'About Itty Bitty',faq:'FAQ',privacy:'Privacy',terms:'Terms'}
};
export default function Footer(){
  return <footer className="itty-footer">
    <div><a href="/" className="itty-name"><img src="/itty/itty-bitty-logo.png" alt="Itty Bitty home" width="128" height="128" loading="lazy"/></a>
    <p>© {new Date().getFullYear()} <a href="https://thehouseofjoshi.com/">The House of Joshi ↗</a></p></div>
    {Object.entries(groups).map(([title,links])=><nav key={title} aria-label={title}>
      <strong>{title}</strong>
      {Object.entries(links).map(([path,label])=><a key={path} href={'/'+path}>{label}</a>)}
    </nav>)}
  </footer>
}
