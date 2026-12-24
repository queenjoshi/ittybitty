import {encodeLook,decodeFreeLook} from '../launch/looks.js';
import {packFor} from '../launch/ledger.mjs';

// Stable keys keep older links independent of menu ordering.
export function shareCode(pose,chosen,bg,pack){
  const look=encodeLook(pose,chosen,bg,pack);
  const bytes=new TextEncoder().encode(JSON.stringify(look));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}

export function readShare(code){
  if(typeof code!=='string'||code.length>1800||!/^[\w-]+$/.test(code))return null;
  try{
    const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
    const look=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    const {pose,bg,pack}=look;
    if(!['left','straight','right'].includes(pose)||!/^#[a-f0-9]{6}$/i.test(bg)||typeof bg!=='string'||(pack&&!packFor(pack)))return null;
    const chosen=decodeFreeLook(look);
    if(shareCode(pose,chosen,bg,pack)!==code)return null;
    return {pose,chosen,bg,pack};
  }catch{return null;}
}
