import {useRef,useEffect,useState} from 'react';
import {composeStarterFrame} from '../lab/compose';
import {decodeLook,dressed} from './looks';
export default function Portrait({look,pack,alt}){
  const ref=useRef();
  const [failed,setFailed]=useState(false);
  const pattern=pack||look?.pack;
  useEffect(()=>{
    let stale=false;
    setFailed(false);
    composeStarterFrame(look?.pose||'straight',dressed(decodeLook(look),pattern)).then(image=>{
      if(stale)return;
      const ctx=ref.current.getContext('2d');
      ctx.clearRect(0,0,1122,1402);
      ctx.drawImage(image,0,0);
    }).catch(()=>{if(!stale)setFailed(true);});
    return ()=>{stale=true;};
  },[look,pattern]);
  return <div className="portrait" style={{backgroundColor:look?.bg}}>
    {failed && <small>Preview unavailable</small>}
    <canvas ref={ref} width={1122} height={1402} aria-label={alt}/>
  </div>;
}
