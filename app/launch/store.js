import {useEffect,useState} from 'react';
import {KEY,apply,fresh} from './ledger.mjs';

export function readDemo(){
  const raw=localStorage.getItem(KEY);
  if(raw)return JSON.parse(raw);
  const first=fresh();
  localStorage.setItem(KEY,JSON.stringify(first));
  return first;
}
export function useDemo(){
  const [data,setData]=useState(null);
  const [message,setMessage]=useState('');
  useEffect(()=>{
    function sync(){
      try { setData(readDemo()); }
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
        setData(current);throw Error('The collection changed. Review it and try again.');
      }
      const updated=apply(current,action);
      localStorage.setItem(KEY,JSON.stringify(updated));
      setData(updated);setMessage(text||'');
      return updated;
    }catch(error){setMessage(error.message);return null;}
  }
  return {data,run,message,setMessage};
}
