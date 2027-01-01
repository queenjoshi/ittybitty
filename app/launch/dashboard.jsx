'use client';
import {formatEther} from 'viem';
import SiteMenu from '../site-menu';
import {WalletButton} from '../wallet';
import {useState} from 'react';
import Wordmark from '../wordmark';
import Portrait from './portrait';
import {packs} from './ledger.mjs';
import {enabled,contract} from './chain.mjs';
import {useCollection} from './collection';
import './launch.css';

const pages={mint:'Mint',inventory:'My Itties',expansions:'Expansion Packs',vault:'Hall of Fame'};
export default function Launch({section}){
  const {settings,notice,pagination,run,busy,tokens,address}=useCollection();
  const mintBlock=tokens && (settings.mintPaused?'Minting is paused.':
    settings.maxSupply && settings.totalSupply>=settings.maxSupply?'Sold out.':
    !settings.mintOpen?'Public minting is closed.':'');
  const [minted,setMinted]=useState(null);
  const [category,setCategory]=useState('');
  const groups=[...new Set(packs.map(p=>p.series))];
  async function mint(){
    setMinted(null);
    const id=await run((client,onHash)=>client.mint(onHash,settings.price));
    if(id)setMinted({id,address});
  }
  return <main className={'launch '+section}>
    <header><a className="lbrand" href="/"><img src="/itty/logo.webp" alt=""/>House of Joshi</a>
      <a className="lmark" href="/" aria-label="Itty Bitty home"><Wordmark/></a><div className="itty-actions"><a className="dark" href="/lab">Open Lab ↗</a><WalletButton/><SiteMenu/></div></header>
    <nav aria-label="Collection">{Object.entries(pages).map(([path,title])=><a key={path} aria-current={section===path?'page':undefined} href={'/'+path}>{title}</a>)}</nav>

    {section==='mint' && <section className="mint-hero">
      <div className="intro-copy">
        <small>GENESIS · BASE MAINNET</small><h1>Mint a blank Itty.</h1>
        <p>Start with a blank pencil. Try the Regular Packs for free and choose a look in the Lab.</p>
        <dl className="mint-details">
          <div><dt>{tokens?'Mint price':'Planned mint price'}</dt><dd>{tokens?formatEther(settings.price):'0.025'} ETH + network fees</dd></div>
          <div><dt>Total supply</dt><dd>{tokens?String(settings.totalSupply)+' / '+String(settings.maxSupply||'Unlimited'):enabled?'Connect to view':'To be announced'}</dd></div>
          <div><dt>Per wallet</dt><dd>No limit · One per transaction</dd></div>
          <div><dt>Launch date</dt><dd>{enabled?'See current mint status':'To be announced'}</dd></div>
          <div><dt>Contract</dt><dd>{contract && /^0x[0-9a-f]{40}$/i.test(contract)?<a href={'https://basescan.org/address/'+contract}>{contract}</a>:'Address not yet published'}</dd></div>
        </dl>
        {!enabled && <strong>Pre-launch · Minting closed</strong>}
        {mintBlock&&<p>{mintBlock}</p>}
        {notice}
        <div className="row">
          {enabled && tokens && !mintBlock && <button className="cta" disabled={busy} onClick={mint}>Mint · {formatEther(settings.price)} ETH</button>}
          {minted && minted.address===address ? <a className="cta" href={'/lab?itty='+minted.id}>Style #{minted.id} →</a> : <a className="cta" href="/lab">Try the Lab →</a>}
        </div>
      </div>
      <div className="mint-art"><div className="halo"/><img src="/itty/right.webp" alt="Blank Itty"/><i>✦</i><i>✦</i><b>Genesis</b></div>
    </section>}
    {section!=='mint' && <h1>{pages[section]||'Tournament'}</h1>}
    {section==='inventory' && <>
      {notice}
      {tokens?.length===0 && <p>No Itties in this wallet. <a href="/mint">Mint an Itty →</a></p>}
      <div className="cards">{tokens?.map(t=><article className="card" key={t.id}>
        {t.look ? <Portrait look={t.look} alt={'Itty #'+t.id}/> : <img src="/itty/straight.webp" width="150" alt="Blank Itty"/>}
        <h2>Itty #{t.id}</h2><a className="cta" href={'/lab?itty='+t.id}>Style in Lab →</a>
      </article>)}</div>{pagination}
    </>}
    {section==='expansions' && <>
      <p>Try any pack for free. Each new or reapplied expansion is charged when saved. Keeping an expansion costs nothing.</p>
      {(!enabled || settings?.stylingPaused) && <p>Purchases are closed. Previews are open.</p>}
      <label>Category <select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All packs</option>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
      {packs.filter(p=>!category||p.series===category).map(p=><div className="pack-row" key={p.id}>
        <strong>{p.name}</strong><span>{p.series}{tokens?' · '+formatEther(settings.expansion)+' ETH':''}</span><a href={'/lab?pack='+encodeURIComponent(p.id)}>Preview in Lab →</a>
      </div>)}
    </>}
    {section==='vault' &&
      <section className="royal-pair" aria-label="Royal Itties">
        {['King Itty Joshi','Queen Itty Joshi'].map(title=>
          <figure key={title}>
            <div className="royal-portrait" aria-hidden="true"/>
            <figcaption><small>✦ ROYAL 1/1 ✦</small><h2>{title}</h2></figcaption>
          </figure>
        )}
      </section>
    }
    {['wins','tournament'].includes(section) && <p>Competitions are closed. <a href="/vault">Visit the Hall of Fame →</a></p>}
  </main>;
}
