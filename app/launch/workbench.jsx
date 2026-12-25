import {useEffect,useRef,useState} from 'react';
import {packFor,requiredPacks,quoteSave} from './ledger.mjs';
import {balanceWei,formatEth,toWei} from './base-eth.mjs';
import {canPayCoin} from './meme-coins.mjs';
import {useDemo} from './store';
import {decodeFreeLook,encodeLook} from './looks';

export default function Workbench({pose,chosen,bg,pack,setPack,setPose,setChosen,setBg,setCanExportPack,disabled,browsePack}){
  const {data,run,message,setMessage}=useDemo();
  const [tokenId,setTokenId]=useState(0);
  const [pending,setPending]=useState(null);
  // Another tab may spend a pass, switch wallets or bind a pack mid-review.
  const review=pending?.revision===data?.revision ? pending?.action : null;
  const setReview=action=>setPending(action ? {action,revision:data.revision} : null);
  const dialog=useRef(null);
  const initialised=useRef(false);
  const owned=data?.tokens.filter(t=>t.owner===data.user&&!t.retired)||[];
  const token=owned.find(t=>t.id===tokenId);
  const wallet=data?.wallets[data.user];
  const required=requiredPacks(pack,chosen);
  const choices=[...new Set([...(token?.bound||[]),...(wallet?.packs||[]),...required])];
  const missing=required.find(id=>!token?.bound.includes(id));
  const bound=required.length>0 && !missing;
  const look=encodeLook(pose,chosen,bg,pack);
  const quote=token&&!missing?quoteSave(token,look):null;
  const access=bound&&!quote?.wei?required.join('|'):null;
  useEffect(()=>{setCanExportPack(access);},[access,setCanExportPack]);
  const cost=[quote?.wei && formatEth(quote.wei)+' demo ETH',
    quote?.regular && (wallet?.passes?'1 restyle pass':'50 $KING + 50 $QUEEN')
  ].filter(Boolean).join(' + ') || (quote?.included.length?'First use prepaid':'Free first look');
  const shortEth=quote && balanceWei(wallet)<quote.wei;
  const shortCoins=quote?.regular && !wallet.passes && (wallet.king<50 || wallet.queen<50);
  const insufficient=shortEth || shortCoins;
  const breakdown=quote && <>
    {quote.included.map(id=><p key={id}>{packFor(id).name} · First use included in purchase</p>)}
    {quote.charged.map(id=><p key={id}>{packFor(id).name} · {packFor(id).priceEth} demo ETH</p>)}
    {shortCoins && <p role="alert">You need a restyle pass or 50 $KING and 50 $QUEEN to save these regular changes.</p>}
    {shortEth && <p role="alert">Insufficient demo ETH. Balance {formatEth(balanceWei(wallet))} ETH.</p>}
  </>;
  useEffect(()=>{
    if(!data||initialised.current)return;
    initialised.current=true;
    const params=new URLSearchParams(location.search);
    const id=Number(params.get('itty'));
    const t=data.tokens.find(t=>t.id===id && !t.retired && t.owner===data.user);
    if(t){
      setTokenId(t.id);
      if(t.look){setChosen(decodeFreeLook(t.look));setPose(t.look.pose);setBg(t.look.bg);}
      const preview=params.get('pack');
      setPack(packFor(preview)?preview:t.look?.pack||null);
    }else if(!id && packFor(params.get('pack'))) setPack(params.get('pack'));
    else if(id)setMessage('This Itty is retired or belongs to another demo wallet.');
  },[data,setChosen,setPose,setBg,setPack]);
  const item=packFor(missing);
  const unchanged=token?.look && JSON.stringify(token.look)===JSON.stringify(look);
  const price=review==='mint'?'0.025 ETH':review==='coin'?item?.coin?.price+' '+item?.coin?.symbol:item?.priceEth+' ETH';
  function confirm(){
    if(review==='mint'){
      const next=run({type:'mint'});
      if(next){
        const id=next.tokens.at(-1).id;
        setTokenId(id);
        setMessage('Blank Itty #'+id+' minted. Your preview is ready to apply.');
      }
      setReview(null);
      return;
    }
    if(review==='buy'||review==='coin'){
      run({type:'buy',pack:missing,currency:review==='coin'?item.coin.symbol:'ETH'},
        item.name+' purchased. Attach it to Itty #'+tokenId+' to use it.');
      setReview(null);
      return;
    }
    const success=run(review==='bind'?{type:'bind',id:tokenId,pack:missing}:{type:'save',id:tokenId,look},
      review==='bind'?'Pack bound. Save this look to display it in My Itties.':'Look saved to Itty #'+tokenId+'.');
    setReview(null);
    if(success && review==='save')dialog.current.close();
  }
  return <>
    <button onClick={()=>{setReview(null);setMessage('');dialog.current.showModal();}}>My Itties{token?' #'+token.id:''}</button>
    <dialog className="workbench" ref={dialog} aria-label="My Itties">
      <button className="close-demo" onClick={()=>dialog.current.close()} aria-label="Close">×</button>
      <small>LOCAL DEMO · NO REAL PAYMENTS</small><h2>My Itties</h2>
      {message && <p role="status">{message}</p>}
      {review==='mint'||review==='buy'||review==='coin' ? <>
        <h3>{review==='mint'?'Mint a blank Itty?':'Buy '+item.name+'?'}</h3>
        <p>{price} from your demo wallet. {review==='mint'?'Your preview stays in the Lab until you save it.':'The first use is included. Reapplying this pack later costs 0.025 demo ETH.'}</p>
        <button onClick={()=>setReview(null)}>Cancel</button> <button className="gold" onClick={confirm}>{review==='mint'?'Confirm mint':'Confirm purchase'}</button>
      </> : review ? <>
        <h3>{review==='bind'?'Bind '+packFor(missing).name+' to #'+tokenId+'?':'Save this look on #'+tokenId+'?'}</h3>
        {review==='save' && breakdown}
        <p>{review==='bind'?'This consumes one unopened demo pack. It cannot be transferred or removed after binding.':'Total for this save · '+cost}</p>
        <button onClick={()=>setReview(null)}>Cancel</button> <button className="gold" onClick={confirm}>Confirm {review==='bind'?'binding':'save'}</button>
      </> : <>
        {!data ? <p>Loading your collection…</p> : !owned.length ? <>
          <p>Mint a blank Itty, then save your first regular look free. Try Regular Packs as often as you like. Expansion Packs are optional.</p>
          <button className="gold" disabled={balanceWei(wallet)<toWei('0.025')} onClick={()=>setReview('mint')}>Mint blank Itty · 0.025 demo ETH</button>
        </> :
          <><label>Style an Itty <select value={token?.id||0} onChange={e=>{setTokenId(+e.target.value);setMessage('');}}>
            <option value={0}>Choose an Itty</option>{owned.map(t=><option key={t.id} value={t.id}>Itty #{t.id}</option>)}</select></label>
          {token && <>
            <p>{formatEth(balanceWei(wallet))} demo ETH · {wallet.passes} restyle passes</p>
            <p>{token.wins.length} / 52 wins · {wallet.king} $KING · {wallet.queen} $QUEEN</p>
            {token.look && <button onClick={()=>{setChosen(decodeFreeLook(token.look));setPose(token.look.pose);setBg(token.look.bg);setPack(token.look.pack);dialog.current.close();}}>Restore saved look</button>}
            <h3>{token.look?'Remake Itty #':'Style blank Itty #'}{token.id}</h3>
            <p>Regular Packs are free to try. {token.look?'Regular changes cost a restyle. Reapplying an expansion costs 0.025 demo ETH each. Unchanged packs cost nothing.':'Your first regular save is free. Expansion purchases include first use.'}</p>
            <p>{token.bound.map(id=>packFor(id).name).join(', ')||'No packs attached.'}</p>
            {choices.length>0 && <div className="demo-packs">{[null,...choices].map(id=>
              <button key={id||'starter'} className={(id?required.includes(id):!required.length)?'on':''} onClick={()=>{if(id)browsePack(id);else {setPack(null);setChosen(({jacketPacks,...free})=>free);}setMessage('');dialog.current.close();}}>
                {id?packFor(id).name+' · '+packFor(id).series:'Regular Packs'}{id&&token.bound.includes(id)?' · Bound':''}</button>)}</div>}
            {missing ? wallet.packs.includes(missing)?
              <button className="gold" onClick={()=>setReview('bind')}>Bind {packFor(missing).name}</button>:
              <>
                <p>{item.name} · Balance {formatEth(balanceWei(wallet))} demo ETH</p>
                <button className="gold" disabled={balanceWei(wallet)<toWei(item.priceEth)} onClick={()=>setReview('buy')}>Buy {item.name} · {item.priceEth} ETH</button>
                {item.coin && <button disabled={!canPayCoin(wallet,item.coin)} onClick={()=>setReview('coin')}>Pay {item.coin.price} {item.coin.symbol}</button>}
              </> :
              <>{!unchanged && breakdown}<button disabled={disabled||!!unchanged||!!insufficient} className="gold" onClick={()=>setReview('save')}>{unchanged?'Look saved':(token.look?'Remake':'Save look')+' · '+cost}</button></>}
          </>}</>}
        <div className="demo-links"><a href="/mint">Mint</a><a href="/inventory">Inventory</a><a href={'/expansions?itty='+tokenId}>Expansion Packs</a><a href="/tournament">Tournament</a></div>
      </>}
    </dialog>
    {pack && <button className="pack-chip" onClick={()=>setPack(null)}>{packFor(pack).name} {access?'· Bound':'· Preview'} ×</button>}
    {message && <p className="save-status" role="status">{message}</p>}
  </>;
}
