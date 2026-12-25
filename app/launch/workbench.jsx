import {useEffect,useRef,useState} from 'react';
import {formatEther} from 'viem';
import {packFor,requiredPacks} from './ledger.mjs';
import {connectBase} from './chain.mjs';
import {useCollection} from './collection';
import {decodeFreeLook,encodeLook} from './looks';

export default function Workbench({pose,chosen,bg,pack,setPack,setPose,setChosen,setBg,setCanExportPack,disabled}){
  const {tokens,pagination,run,busy,notice,provider,address}=useCollection();
  const [id,select]=useState('');
  const [review,setReview]=useState(null);
  const dialog=useRef(null);
  const restored=useRef(false);
  const token=tokens?.find(t=>t.id===id);
  const look=encodeLook(pose,chosen,bg,pack);
  const serialized=JSON.stringify(look);
  const unchanged=serialized===JSON.stringify(token?.look);
  const required=requiredPacks(pack,chosen).join('|');
  function restore(saved){
    setChosen(decodeFreeLook(saved));setPose(saved.pose);setBg(saved.bg);setPack(saved.pack);
  }
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    select(params.get('itty')||'');
  },[setPack]);
  useEffect(()=>{
    if(token&&!restored.current){
      restored.current=true;
      if(token.look && new URLSearchParams(location.search).get('itty')===id)restore(token.look);
    }
  },[token,id]);
  useEffect(()=>{setCanExportPack(unchanged?required:null)},[unchanged,required,setCanExportPack]);
  useEffect(()=>{
    let stale=false;
    setReview(null);
    if(token&&!unchanged&&!disabled){
      connectBase(provider,address).then(c=>c.quote(token,JSON.parse(serialized)))
        .then(q=>{if(!stale)setReview({q,serialized,token})})
        .catch(e=>{if(!stale)setReview({error:e.shortMessage||e.message,serialized,token})});
    }
    return ()=>{stale=true};
  },[token,serialized,unchanged,provider,address,disabled]);
  const current=review?.token===token && review?.serialized===serialized?review:null;
  const q=current?.q;
  const coin=q?.approvals[0];
  return <>
    <button onClick={()=>dialog.current.showModal()}>My Itties{id?' #'+id:''}</button>
    <dialog className="workbench" ref={dialog} aria-label="My Itties">
      <button className="close-collection" onClick={()=>dialog.current.close()} aria-label="Close">×</button>
      <h2>My Itties</h2>{notice}
      {tokens?.length>0 && <label>Apply preview to <select value={token?.id||''} disabled={busy} onChange={e=>select(e.target.value)}>
        <option value="">Choose an Itty</option>{tokens.map(t=><option key={t.id} value={t.id}>Itty #{t.id}</option>)}</select></label>}
      {pagination}
      {token?.look && <button disabled={busy} onClick={()=>{restore(token.look);dialog.current.close()}}>Restore saved look</button>}
      {token && (unchanged?<p>Look saved.</p>:current?.error?<p role="alert">{current.error}</p>:q?<div>
        <p>{[q.value>0n&&formatEther(q.value)+' ETH',q.pass&&'1 restyle pass',q.pay&&formatEther(q.amount)+' KING + '+formatEther(q.amount)+' QUEEN'].filter(Boolean).join(' + ')||'No styling fee'} · Network fees apply</p>
        {coin?<button className="gold" disabled={busy||disabled} onClick={()=>run((c,hash)=>c.approve(coin,hash,q.amount))}>Approve {formatEther(q.amount)} {coin===q.coins[0]?'KING':'QUEEN'}</button>:
        <button className="gold" disabled={busy||disabled} onClick={()=>run((c,hash)=>c.save(q,hash))}>Confirm save to #{id}</button>}
      </div>:<p>Checking the price…</p>)}
      <div className="collection-links"><a href="/mint">Mint</a><a href="/inventory">Inventory</a><a href="/expansions">Expansion Packs</a></div>
    </dialog>
    {pack && <button className="pack-chip" onClick={()=>setPack(null)}>{packFor(pack).name} {unchanged?'· Saved':'· Preview'} ×</button>}
  </>;
}
