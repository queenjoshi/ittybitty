import {useEffect,useRef,useState} from 'react';
import {costumeParts} from '../lab/samurai.mjs';
import {packFor} from './ledger.mjs';
import {useDemo} from './store';
import {decodeFreeLook,encodeLook,equippedDress} from './looks';

export default function Workbench({pose,chosen,bg,pack,setPack,setPose,setChosen,setBg,setCanExportPack,disabled}){
  const {data,run,message,setMessage}=useDemo();
  const [tokenId,setTokenId]=useState(0);
  const [review,setReview]=useState(null);
  const dialog=useRef(null);
  const initialised=useRef(false);
  const owned=data?.tokens.filter(t=>t.owner===data.user&&!t.retired)||[];
  const token=owned.find(t=>t.id===tokenId);
  const wallet=data?.wallets[data.user];
  const choices=[...new Set([...(token?.bound||[]),...(wallet?.packs||[]),...(pack?[pack]:[])])];
  const required=[pack,equippedDress(chosen,pack)?.id].filter(Boolean);
  const missing=required.find(id=>!token?.bound.includes(id));
  const bound=!!pack&&!missing;
  const access=bound?required.join('|'):null;
  useEffect(()=>{setCanExportPack(access);},[access,setCanExportPack]);
  const look=encodeLook(pose,chosen,bg,pack);
  const cost=!token?.look?'Free first look':wallet?.passes?'1 restyle pass':'50 $KING + 50 $QUEEN';
  useEffect(()=>{
    if(!data||initialised.current)return;
    initialised.current=true;
    const params=new URLSearchParams(location.search);
    const id=Number(params.get('itty'));
    const layer=params.get('layer');
    const t=data.tokens.find(t=>t.id===id && !t.retired && t.owner===data.user);
    if(t){
      setTokenId(t.id);
      if(t.look){setChosen(decodeFreeLook(t.look));setPose(t.look.pose);setBg(t.look.bg);}
      const preview=params.get('pack');
      setPack(packFor(preview)?preview:t.look?.pack||null);
    }else if(!id && packFor(params.get('pack'))) setPack(params.get('pack'));
    else if(id)setMessage('This Itty is retired or belongs to another demo wallet.');
    const confidentLayers=costumeParts(params.get('pack'));
    if((t||!id) && confidentLayers){
      setPose('straight');
      setChosen(previous=>({...previous,outfitPack:undefined,samuraiParts:confidentLayers.includes(layer)?[layer]:confidentLayers}));
    }
  },[data,setChosen,setPose,setBg,setPack]);
  function confirm(){
    const success=run(review==='bind'?{type:'bind',id:tokenId,pack:missing}:{type:'save',id:tokenId,look},
      review==='bind'?'Pack bound. Save this look to display it in My Itties.':'Look saved to Itty #'+tokenId+'.');
    setReview(null);
    if(success && review==='save')dialog.current.close();
  }
  return <>
    <button onClick={()=>{setReview(null);dialog.current.showModal();}}>{token?'Itty #'+token.id:'My Itties'}</button>
    <dialog className="workbench" ref={dialog} aria-label="My Itties">
      <button className="close-demo" onClick={()=>dialog.current.close()} aria-label="Close">×</button>
      <small>LOCAL DEMO · NO REAL PAYMENTS</small><h2>My Itties</h2>
      {message && <p role="status">{message}</p>}
      {review ? <>
        <h3>{review==='bind'?'Bind '+packFor(missing).name+' to #'+tokenId+'?':'Save this look on #'+tokenId+'?'}</h3>
        <p>{review==='bind'?'This consumes one unopened demo pack. It cannot be transferred or removed after binding.':cost}</p>
        <button onClick={()=>setReview(null)}>Cancel</button> <button className="gold" onClick={confirm}>Confirm {review==='bind'?'binding':'save'}</button>
      </> : <>
        {!owned.length ? <p>Mint a blank demo Itty to save your look and attach packs.</p> :
          <><label>Style an Itty <select value={token?.id||0} onChange={e=>{setTokenId(+e.target.value);setPack(null);setMessage('');}}>
            <option value={0}>Choose an Itty</option>{owned.map(t=><option key={t.id} value={t.id}>Itty #{t.id}</option>)}</select></label>
          {token && <>
            <p>{token.wins.length} / 52 wins · {wallet.king} $KING · {wallet.queen} $QUEEN</p>
            {token.look && <button onClick={()=>{setChosen(decodeFreeLook(token.look));setPose(token.look.pose);setBg(token.look.bg);setPack(token.look.pack);dialog.current.close();}}>Restore saved look</button>}
            <h3>Expansion DNA</h3>
            <p>{token.bound.map(id=>packFor(id).name).join(', ')||'No packs attached.'}</p>
            {choices.length>0 && <div className="demo-packs">{[null,...choices].map(id=>
              <button key={id||'starter'} className={pack===id?'on':''} onClick={()=>{setPack(id);setMessage('');dialog.current.close();}}>
                {id?packFor(id).name+' · '+packFor(id).series:'Free layers'}{id&&token.bound.includes(id)?' · Bound':''}</button>)}</div>}
            {missing ? wallet.packs.includes(missing)?
              <button className="gold" onClick={()=>setReview('bind')}>Bind {packFor(missing).name}</button>:
              <p>Preview only. Get {packFor(missing).name} before binding.</p> :
              <button disabled={disabled} className="gold" onClick={()=>setReview('save')}>Save look · {cost}</button>}
          </>}</>}
        <div className="demo-links"><a href="/mint">Mint</a><a href="/inventory">Inventory</a><a href={'/expansions?itty='+tokenId}>Packs</a><a href="/tournament">Tournament</a></div>
      </>}
    </dialog>
    {pack && <button className="pack-chip" onClick={()=>setPack(null)}>{packFor(pack).name} {bound?'· Bound':'· Preview'} ×</button>}
    {message && <p className="save-status" role="status">{message}</p>}
  </>;
}
