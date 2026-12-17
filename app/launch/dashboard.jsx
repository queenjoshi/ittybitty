'use client';
import {WalletButton} from "../wallet";
import {useState,useEffect} from 'react';
import Wordmark from '../wordmark';
import Portrait from './portrait';
import {packs,packFor,standings,score} from './ledger.mjs';
import {useDemo} from './store';
import './launch.css';

const pages={mint:'Mint',inventory:'My Itties',expansions:'Packs',wins:'Win tracker',tournament:'Flash tournament',vault:'Hall of Fame'};
const headlines={mint:'Start with a blank.',inventory:'My Itties',expansions:'Expansion packs',wins:'The 52-win climb',tournament:'Flash tournament',vault:'Hall of Fame'};
const name=i=>i===0?'Peach':'Mint';
const lab=id=>'/lab?itty='+id;
const when=time=>new Date(time).toLocaleString();
function Clock({end,onEnd}){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{
    const timer=setInterval(()=>{const t=Date.now();setNow(t);if(t>=end)onEnd(t);},1000);
    return ()=>clearInterval(timer);
  },[end,onEnd]);
  const s=Math.max(0,Math.ceil((end-now)/1000));
  return <strong className="clock">{[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')}</strong>;
}
function Board({rows}){
  if(!rows.length)return <p>No entries yet.</p>;
  return <table><thead><tr><th>Rank</th><th>Itty</th><th>Rarity</th></tr></thead>
    <tbody>{rows.map((row,i)=><tr key={row.id}><td>{i+1}</td><td>#{row.id}</td><td>{row.points} pts</td></tr>)}</tbody></table>;
}
function Progress({token}){
  return <><div className="split"><b>{token.wins.length} / 52 wins</b><small>{score(token)} pts</small></div>
    <progress aria-label="Wins" value={token.wins.length} max={52}/></>;
}

export default function Launch({section}){
  const {data,run,message,setMessage}=useDemo();
  const [selection,setSelection]=useState(0);
  const [minted,setMinted]=useState(null);
  const [now,setNow]=useState(0);
  useEffect(()=>{
    setNow(Date.now());
    setSelection(Number(new URLSearchParams(location.search).get('itty')));
  },[]);
  const user=data?.user, wallet=data?.wallets[user];
  const owned=data?.tokens.filter(t=>t.owner===user&&!t.retired)||[];
  const retired=data?.tokens.filter(t=>t.retired)||[];
  const current=owned.find(t=>t.id===selection)||owned.at(-1);
  const ended=data && now>=data.ends;
  const ranks=data?standings(data):[];
  const selector=current ? <label className="choose">Active Itty <select value={current.id} onChange={e=>{setSelection(+e.target.value);setMessage('');}}>
    {owned.map(t=><option value={t.id} key={t.id}>Itty #{t.id}</option>)}</select></label> :
    <div><p>You need an active Itty to take part.</p><a className="cta" href="/mint">Mint a blank Itty →</a></div>;
  function mint(type){
    const next=run({type});
    if(next){
      const id=next.tokens.at(-1).id;
      setMinted(id);setSelection(id);
      setMessage('Itty #'+id+' is in your demo wallet.');
    }
  }
  function win(){
    const next=run({type:'win',id:current.id});
    if(next)setMessage(next.tokens.find(t=>t.id===current.id).retired?'Itty #'+current.id+' entered the vault. Claim your new mint in the Hall of Fame.':'Recorded a demo win for Itty #'+current.id+'.');
  }
  return <main className={'launch '+section}>
    <header><a className="lbrand" href="/"><img src="/itty/logo.webp" alt=""/>House of Joshi</a>
      <a className="lmark" href="/" aria-label="Itty Bitty home"><Wordmark/></a><div className="itty-actions"><a className="dark" href="/lab">Open Lab ↗</a><WalletButton/></div></header>
    <nav aria-label="Collection">{Object.entries(pages).map(([path,title])=><a key={path} aria-current={section===path?'page':undefined} href={'/'+path}>{title}</a>)}</nav>
    <div className="demo-line">
      <b>Local demo · No real payments</b>
      {wallet && <><span>{(wallet.eth/1000).toFixed(3)} ETH · {wallet.king} $KING · {wallet.queen} $QUEEN</span>
      <button onClick={()=>{setMinted(null);setSelection(0);run({type:'switch'});}}>{name(user)} wallet ⇄ Switch</button></>}
    </div>
    {message && <p className="notice" role="status">{message}</p>}
    {!data ? <p>Loading local collection…</p> : <>
    {section!=='mint' && <h1>{headlines[section]}</h1>}
    {section==='mint' && <>
      <section className="mint-hero">
        <div className="intro-copy">
          <small>GENESIS / BASE</small><h1>{headlines.mint}</h1>
          <p>Every Itty starts as a pencil. Pick a pose, dress it in the Lab and collect 52 wins to enter the Hall of Fame.</p>
          <div className="row"><button className="cta" onClick={()=>mint('mint')} disabled={wallet.eth<25}>Demo mint · 0.025 ETH</button>
          <a href={minted?lab(minted):'/inventory'}>{minted?'Style #'+minted+' →':'My Itties →'}</a></div>
          <p className="fine">Unlimited public supply · 5% royalty setting · First look free</p>
        </div>
        <div className="mint-art"><div className="halo"/><img src="/itty/right.webp" alt="Blank genesis Itty"/><i>✦</i><i>✦</i><b>{minted?'Itty #'+minted:'Genesis'}</b></div>
      </section>
      <div className="twocol"><section className="card minty"><small>HOUSE POOL</small><h2>{data.pool} / 200 remaining</h2>
        <p>Reserved for invites, partnerships and giveaways. Public mints leave this pool untouched.</p>
        <details><summary>Demo treasury controls</summary><div className="row"><button disabled={!data.pool} onClick={()=>mint('house')}>Issue House mint</button>
        <button onClick={()=>run({type:'pass'},'One restyle pass added to your demo wallet.')}>Grant restyle pass</button></div></details></section>
        <section className="card lilac"><small>THE LAB</small><h2>Make it yours.</h2><p>Restyle for 50 $KING + 50 $QUEEN, or use a pass. Unopened packs can change hands. Bound packs stay with the Itty.</p><a href="/expansions">Explore packs →</a></section></div>
    </>}
    {section==='inventory' && <>
      <div className="split"><p>{owned.length} active · {wallet.packs.length} unopened packs · {wallet.passes} restyle passes · {wallet.credits} mint credits</p>
        <a className="cta" href="/mint">Mint another →</a></div>
      <div className="cards">{owned.map(t=><article className="card" key={t.id}>
        <Portrait look={t.look} alt={'Itty #'+t.id}/><h2>Itty #{t.id}</h2><Progress token={t}/>
        <p>{t.look?'Saved look':'Blank genesis'} · {t.bound.length} bound packs</p>
        {t.bound.length>0 && <p>{t.bound.map(id=>packFor(id).name).join(', ')}</p>}
        <div className="row"><a className="cta" href={lab(t.id)}>Style in Lab</a><a href={'/wins?itty='+t.id}>Wins →</a></div>
      </article>)}</div>
      {!owned.length && <section className="card minty"><h2>Your pencil case is empty.</h2><a href="/mint">Start with a blank Itty →</a></section>}
      <h2>Unopened packs</h2><a href="/expansions">Manage packs →</a>
      {wallet.packs.map((id,i)=><div className="pack-row" key={i}><b>{packFor(id).name}</b>
        <button onClick={()=>run({type:'send',pack:id},'Pack sent to the '+name(1-user)+' demo wallet.')}>Send to {name(1-user)}</button>
        {current && <a href={lab(current.id)+'&pack='+id}>Preview on #{current.id} →</a>}</div>)}
    </>}
    {section==='expansions' && <>
      <p>Choose an unopened pack, then preview it in the Lab. Binding is permanent for that demo Itty. Only one body pattern is visible at a time.</p>
      {owned.length>0 && selector}
      <div className="cards">{packs.map(pack=><article key={pack.id} className="card">
        <Portrait pack={pack.id} alt={pack.name}/><small>{pack.series.toUpperCase()} · {pack.points} PTS</small>
        <h2>{pack.name}</h2><p>{pack.price} $KING + {pack.price} $QUEEN</p>
        <p>Unopened × {wallet.packs.filter(id=>id===pack.id).length}</p>
        <button className="cta" onClick={()=>run({type:'buy',pack:pack.id},pack.name+' added to My Itties.')}>Get demo pack</button>
        {current && <p><a href={lab(current.id)+'&pack='+pack.id}>Preview on #{current.id} →</a></p>}
      </article>)}</div><p>Pack artwork and point weights are examples for this local event.</p>
    </>}
    {section==='wins' && <div className="twocol"><section className="card minty">{selector}
      {current && <><Portrait look={current.look} alt={'Itty #'+current.id}/><Progress token={current}/>
        <p>{52-current.wins.length} wins to retirement. The vault locks the final look and awards one new genesis credit.</p>
        <details><summary>Demo operator controls</summary><p>Only an authorised operator can verify wins at launch.</p>
          <button onClick={win}>Simulate one verified win</button></details></>}</section>
      <section className="card"><h2>Win history</h2>{current?.wins.length ? <ol className="history">{current.wins.map((time,i)=><li key={i}>Win {i+1} · {when(time)}</li>)}</ol>:<p>No wins recorded yet.</p>}
      <a href="/vault">Visit the Hall of Fame →</a></section></div>}
    {section==='vault' && <>
      <section className="royal-pair" aria-label="Royal Itties">
        {['King Itty Joshi','Queen Itty Joshi'].map(title=>
          <figure key={title}>
            <div className="royal-portrait" aria-hidden="true"/>
            <figcaption><small>✦ ROYAL 1/1 ✦</small><h2>{title}</h2></figcaption>
          </figure>
        )}
      </section>
      <section className="card lilac"><small>KEYLESS VAULT · 52 WINS</small><h2>{wallet.credits} available mint credits</h2>
        <p>Retired Itties stay on display. Each retirement gives the previous holder a fresh blank Itty.</p>
        <div className="row"><button className="cta" disabled={!wallet.credits} onClick={()=>mint('claim')}>Claim genesis credit</button>
        <a href={minted?lab(minted):'/wins'}>{minted?'Style #'+minted+' →':'Check my wins →'}</a></div></section>
      {!retired.length && <p>No Itty has reached 52 wins in this local collection yet.</p>}
      <div className="cards">{retired.map(t=><article key={t.id} className="card">
        <Portrait look={t.look} alt={'Retired Itty #'+t.id}/><h2>Itty #{t.id}</h2><Progress token={t}/>
        <p>{name(t.owner)} wallet · Retired {when(t.retiredAt)}</p><details><summary>Win history</summary><ol>{t.wins.map((time,i)=><li key={i}>{when(time)}</li>)}</ol></details></article>)}</div>
    </>}
    {section==='tournament' && <div className="twocol"><section className="card lilac">
      <small>ROUND {data.round} · 24 HOURS</small><h2>{ended?'Final snapshot':'Time remaining'}</h2>
      {!ended && <Clock end={data.ends} onEnd={setNow}/>}
      <p>Ends {when(data.ends)}. Total points from bound packs determine rank. Lower token ID breaks a tie in this demo.</p>
      {ended ? <button className="cta" onClick={()=>run({type:'next'},'A new 24-hour round is open.')}>Start next demo round</button> :
        <>{selector}{current && <button className="cta" disabled={data.entries.includes(current.id)} onClick={()=>run({type:'register',id:current.id},'Registered for the flash tournament.')}>{data.entries.includes(current.id)?'Registered':'Register #'+current.id}</button>}</>}
      <p><a href="/expansions">View rarity points →</a></p>
      </section><section className="card"><h2>Leaderboard</h2>
        {ended && ranks.length>0 && <p>Winner · Itty #{ranks[0].id}</p>}<Board rows={ranks}/>
        {data.last && <><h2>Round {data.last.round} results</h2><Board rows={data.last.rankings}/></>}</section></div>}
    </>}
    <p>Saved in this browser on this local address. Demo wallets and balances are simulated.</p>
  </main>;
}
