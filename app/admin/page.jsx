'use client';
import {useEffect,useRef,useState} from 'react';
import {formatEther,zeroAddress} from 'viem';
import {useWallet,WalletButton} from '../wallet';
import Wordmark from '../wordmark';
import SiteMenu from '../site-menu';
import {collection,configured,canSign,actionsFor,houseClient} from './house.mjs';
import {controls,prepare,defaults} from './actions.mjs';
import '../launch/launch.css';
import './admin.css';

const detail=e=>e.shortMessage||e.message||'Unable to complete the request.';
function Panel({provider,account}){
  const [state,setState]=useState(null);
  const [action,setAction]=useState('');
  const [values,setValues]=useState([]);
  const [review,setReview]=useState(null);
  const [phrase,setPhrase]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [hash,setHash]=useState('');
  const [refresh,reload]=useState(0);
  const lock=useRef(false);
  function reset(next=''){
    setAction(next);setValues(defaults(next,state));setReview(null);setPhrase('');setError('');
  }
  useEffect(()=>{
    let stale=false;
    const update=()=>{setState(null);reset();reload(x=>x+1)};
    provider.on?.('chainChanged',update);
    houseClient(provider,account).snapshot().then(result=>{
      if(!stale){setState(result);reset();}
    }).catch(e=>{if(!stale){setState(null);setError(detail(e))}});
    return ()=>{stale=true;provider.removeListener?.('chainChanged',update)};
  },[provider,account,refresh]);
  const allowed=actionsFor(state,account);
  const [title,description,fields=[]]=controls[action]||[];
  const dangerous=['setMintOpen','setMaxSupply','setMetadataRoot','renounceOwnership','transferOwnership','configure','acceptOwnership'].includes(action);
  function preview(event){
    event.preventDefault();
    if(review||!allowed.includes(action))return;
    setError('');setMessage('');setHash('');
    try{setReview(prepare(action,values))}catch(e){setError(detail(e))}
  }
  async function sign(){
    if(lock.current||!review||!canSign||(dangerous&&phrase!==title))return;
    lock.current=true;setBusy(true);setError('');setMessage('Checking the current contract and wallet…');
    try{
      await houseClient(provider,account).execute(action,review,state,tx=>{
        setHash(tx);setMessage('Waiting for confirmation on Base…');
      });
      setMessage(title+' confirmed on Base.');reset();setState(null);reload(x=>x+1);
    }catch(e){setError(detail(e));setMessage('');setReview(null);setPhrase('')}
    finally{lock.current=false;setBusy(false)}
  }
  return <>
    <div className="chain-line"><span>{canSign?'Wallet confirmation required':'Read only · Signing disabled'}</span>
      <button disabled={busy} onClick={()=>{reset();setState(null);reload(x=>x+1)}}>Refresh</button></div>
    {message&&<p role="status">{message}</p>}
    {hash&&<a href={'https://basescan.org/tx/'+hash} target="_blank" rel="noreferrer">View transaction on BaseScan ↗</a>}
    {!state&&!error&&<p>Reading the collection on Base…</p>}
    {state&&<>
      <div className="metrics">
        {Object.entries({'Total minted':state.totalSupply,'House mints left':state.HOUSE_LIMIT-state.houseMinted,
          'House mint cap':state.HOUSE_LIMIT,'Royalty':defaults('setRoyalty',state)[0]+'%',
          'Supply cap':state.maxSupply||'Unlimited','Public switch':state.mintOpen?'Open':'Closed',
          'Minting':state.mintPaused?'Paused':state.maxSupply&&state.totalSupply>=state.maxSupply?'Sold out':!state.mintOpen?'Public closed':state.king===zeroAddress?'Unconfigured':'Open','Styling':state.stylingPaused?'Paused':state.king===zeroAddress?'Unconfigured':'Open',
          'Expansion':formatEther(state.expansionPrice)+' ETH','Restyle':formatEther(state.restylePrice)+' of each',
          'Mint price':formatEther(state.MINT_PRICE)+' ETH','Available to withdraw':formatEther(state.balance)+' ETH'}).map(([label,value])=>
          <div key={label} className="card"><small>{label}</small><strong>{String(value)}</strong></div>)}
      </div>
      <div className="twocol">
        <section className="card lilac"><h2>Collection</h2>
          <dl>{Object.entries({'Owner':state.owner,'Pending owner':state.pendingOwner,'Treasury':state.treasury,KING:state.king,QUEEN:state.queen,'Metadata URL':state.metadataRoot}).map(([name,value])=>
            <div key={name}><dt>{name}</dt><dd>{value===zeroAddress?'None':value}</dd></div>)}</dl>
        </section>
        <section className="card">
          {!allowed.length?<p>Connect the current House owner wallet to manage this collection. Only the nominated wallet can accept ownership.</p>:
          <form className="admin-form" onSubmit={preview}>
            <h2>House controls</h2>
            <label>Action<select value={action} disabled={busy||!!review} onChange={e=>reset(e.target.value)}>
              <option value="">Choose an action</option>
              {allowed.map(name=><option key={name} value={name}>{controls[name][0]}</option>)}
            </select></label>
            {action&&<>
              <p>{description}</p>
              {fields.map((field,i)=><label key={field}>{field}{['setPaused','setMintOpen'].includes(action)?<select value={values[i]} disabled={busy||!!review} onChange={e=>{
                const next=[...values];next[i]=e.target.value;setValues(next);
              }}><option>Open</option><option>{action==='setMintOpen'?'Closed':'Paused'}</option></select>:<input required autoComplete="off" disabled={busy||!!review} value={values[i]||''} onChange={e=>{
                const next=[...values];next[i]=e.target.value;setValues(next);
              }}/> }</label>)}
              {!review?<button className="cta">Review action</button>:
              <div className="review">
                <strong>{title}</strong>
                <p>Base · {collection}</p><p>Signing wallet · {account}</p>
                {action==='withdraw'&&<p>{formatEther(state.balance)} ETH to {state.treasury}</p>}
                {review.map((arg,i)=><p key={i}>{fields[i]} · {defaults(action,state)[i]!==undefined?defaults(action,state)[i]+' → '+values[i]:String(arg)}</p>)}
                {dangerous&&<label>Type “{title}” to confirm<input autoComplete="off" value={phrase} onChange={e=>setPhrase(e.target.value)}/></label>}
                <p>Network fees apply.</p>
                <div className="row"><button type="button" disabled={busy} onClick={()=>{setReview(null);setPhrase('')}}>Cancel</button>
                <button type="button" className="cta" onClick={sign} disabled={!canSign||busy||(dangerous&&phrase!==title)}>Review in wallet</button></div>
              </div>}
            </>}
          </form>}
        </section>
      </div>
    </>}
    {error&&<p role="alert" className="admin-error">{error}</p>}
  </>;
}
export default function Admin(){
  const {provider,address}=useWallet();
  return <main className="launch house">
    <header><a className="lbrand" href="/"><img src="/itty/logo.webp" alt=""/>House of Joshi</a>
      <a className="lmark" href="/" aria-label="Itty Bitty home"><Wordmark/></a>
      <div className="itty-actions"><WalletButton/><SiteMenu/></div>
    </header>
    <div className="admin-title"><small>ITTY BITTY · BASE</small><h1>House Admin</h1>
      {configured&&<a href={'https://basescan.org/address/'+collection} target="_blank" rel="noreferrer">{collection} ↗</a>}
    </div>
    {!configured?<><section className="card lilac"><h2>Awaiting deployment</h2><p>No collection address is configured. Signing is disabled.</p>
      <p>Once connected, the House wallet can manage the collection, issue Itties and grant restyle passes here.</p></section>
      <div className="twocol">
        <section className="card"><small>LAUNCH DEFAULTS</small><h2>Pricing</h2>
          <dl><dt>Mint</dt><dd>0.025 ETH</dd><dt>Expansion</dt><dd>0.025 ETH</dd>
          <dt>Regular restyle</dt><dd>50 KING + 50 QUEEN</dd><dt>Royalty</dt><dd>5%</dd></dl>
        </section>
        <section className="card minty"><small>HOUSE WALLET</small><h2>Launch controls</h2>
          <p>The initial House mint cap is 200. Public minting starts closed. The owner can change the total supply cap and metadata URL.</p>
          <p>Pause minting and styling independently. The treasury address is permanent.</p>
          <a href="/vault">Hall of Fame →</a>
        </section>
      </div></>:
      !address?<section className="card"><h2>Connect the House wallet</h2><p>Use the owner wallet on Base to access contract controls.</p><WalletButton/></section>:
      <Panel key={address} account={address} provider={provider}/>}
  </main>;
}
