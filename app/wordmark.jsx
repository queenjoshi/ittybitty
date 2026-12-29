'use client';
import logo from '../public/itty/itty-bitty-logo.png';

export default function Wordmark({footer=false}){
  return <img className={footer?'footer-mark':'wordmark'} src={logo.src}
    width={footer?128:logo.width} height={footer?128:logo.height}
    fetchPriority={footer?'auto':'high'} alt={footer?'Itty Bitty home':'Itty Bitty'}
    onError={event=>{
      const image=event.currentTarget;
      if(!image.src.endsWith('/apple-icon.png'))image.src='/apple-icon.png';
    }}/>;
}
