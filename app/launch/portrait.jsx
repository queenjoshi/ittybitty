import '../lab/pack-motion.css';
import {packFor} from './ledger.mjs';
import {useRef,useEffect,useState} from 'react';
import {composeStarterFrame} from '../lab/compose';
import {decodeLook,dressed} from './looks';
export default function Portrait({look,pack,alt}){
  const ref=useRef();
  const [failed,setFailed]=useState(false);
  const pattern=pack||look?.pack;
  const motion=packFor(pattern)?.layer?.css;
  useEffect(()=>{
    let stale=false;
    setFailed(false);
    composeStarterFrame(look?.pose||'straight',dressed(decodeLook(look),pattern)).then(image=>{
      if(stale)return;
      const ctx=ref.current.getContext('2d');
      ctx.canvas.width=image.width;ctx.canvas.height=image.height;
      ctx.drawImage(image,0,0);
    }).catch(()=>{if(!stale)setFailed(true);});
    return ()=>{stale=true;};
  },[look,pattern]);
  return <div className="portrait" style={{backgroundColor:look?.bg,position:"relative"}}>
    {failed && <small>Preview unavailable</small>}
    <canvas className={motion?'itty-motion-'+motion:''} ref={ref} width={1122} height={1402} aria-label={alt}/>
    {motion==='dust' && <span aria-hidden="true" className="itty-motion-particles"/>}
  </div>;
}
