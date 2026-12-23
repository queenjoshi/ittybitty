import {useEffect,useState} from 'react';
import {KEY,apply,fresh,packFor} from './ledger.mjs';

export function readDemo(){
  const raw=localStorage.getItem(KEY);
  if(raw)return JSON.parse(raw);
  const first=fresh();
  localStorage.setItem(KEY,JSON.stringify(first));
  return first;
}
// Hide discontinued packs without deleting ownership records in browser storage.
function visibleCollection(data){
  if(!data)return data;
  return {...data,
    wallets:data.wallets.map(wallet=>({...wallet,packs:wallet.packs.filter(packFor)})),
    tokens:data.tokens.map(token=>({...token,bound:token.bound.filter(packFor),
      look:token.look?.pack==='Clothing-CLT008'
        ? {...token.look,pack:null,traits:{...token.look.traits,Clothing:'Cardigan'}}
        : token.look?.pack && !packFor(token.look.pack)?{...token.look,pack:null}:token.look
    }))
  };
}
export function useDemo(){
  const [data,setData]=useState(null);
  const [message,setMessage]=useState('');
  useEffect(()=>{
    function sync(){
      try { setData(visibleCollection(readDemo())); }
      catch { setMessage('Local storage unavailable. Allow site data to use the demo.'); }
    }
    sync();
    window.addEventListener('storage',sync);
    window.addEventListener('pageshow',sync);
    return ()=>{window.removeEventListener('storage',sync);window.removeEventListener('pageshow',sync);};
  },[]);
  function run(action,text){
    try{
      const current=readDemo();
      if(!data||current.revision!==data.revision){
        setData(visibleCollection(current));throw Error('The collection changed. Review it and try again.');
      }
      const updated=apply(current,action);
      localStorage.setItem(KEY,JSON.stringify(updated));
      setData(visibleCollection(updated));setMessage(text||'');
      return updated;
    }catch(error){setMessage(error.message);return null;}
  }
  return {data,run,message,setMessage};
}
