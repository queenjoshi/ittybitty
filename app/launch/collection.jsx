import {useState,useEffect,useRef} from 'react';
import {useWallet,WalletButton} from '../wallet';
import {connectBase,enabled} from './chain.mjs';

export function useCollection(){
  const {address,provider}=useWallet();
  const [page,setPage]=useState(0);
  const [revision,reload]=useState(0);
  const [data,setData]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [hash,setHash]=useState('');
  const locked=useRef(false);
  const refresh=()=>reload(n=>n+1);
  useEffect(()=>{
    setPage(0);setMessage('');setHash('');
    provider?.on?.('chainChanged',refresh);
    return ()=>provider?.removeListener?.('chainChanged',refresh);
  },[provider,address]);
  useEffect(()=>{
    let stale=false;
    setData(null);
    if(enabled && address)connectBase(provider,address).then(c=>c.inventory(page*12))
      .then(result=>{if(!stale)setData({...result,address});})
      .catch(e=>{if(!stale)setData({address,error:e.shortMessage||e.message});});
    return ()=>{stale=true};
  },[address,provider,page,revision]);
  async function run(action){
    if(locked.current)return;
    locked.current=true;
    setBusy(true);setHash('');setMessage('Check your wallet on Base.');
    try{
      const result=await action(await connectBase(provider,address),tx=>{
        setHash(tx);setMessage('Waiting for confirmation on Base…');
      });
      setMessage('Confirmed on Base.');
      refresh();
      return result;
    }catch(e){setMessage(e.shortMessage||e.message||'Transaction failed.');}
    finally{locked.current=false;setBusy(false);}
  }
  const current=data?.address===address?data:null;
  const notice=<>
    {!enabled ? <p>Minting and paid styling are closed. You can still design and share looks in the Lab.</p> :
      !address ? <WalletButton/> : !current ? <p>Reading your collection…</p> :
      current.error ? <p role="alert">{current.error} <button onClick={refresh}>Retry</button></p> : null}
    {message && <p role="status">{message} {hash && <a href={'https://basescan.org/tx/'+hash} target="_blank" rel="noreferrer">View transaction ↗</a>}</p>}
  </>;
  const pagination=current?.count>12 && <div>
    <button disabled={busy||!page} onClick={()=>setPage(page-1)}>Previous</button>
    <button disabled={busy||(page+1)*12>=current.count} onClick={()=>setPage(page+1)}>Next</button>
  </div>;
  return {settings:current,notice,pagination,run,busy,address,provider,tokens:current?.tokens,page,setPage};
}
