'use client';
import {WalletButton} from "../wallet";
import {useEffect, useRef, useState} from 'react';
import {starter,supportsSleeves,withCoat} from './starter';
import {composeStarterFrame} from './compose';
import Workbench from '../launch/workbench';
import {dressed} from '../launch/looks';
import Wordmark from '../wordmark';
import './lab.css';
import './studio.css';

const categories = Object.keys(starter);
const defaults = {Accessories:starter.Accessories[0], 'Motion Effects':starter['Motion Effects'][0]};
const poses = ['left','straight','right'];

export default function Lab() {
  const [pack,setPack]=useState(null);
  const [pose,setPose]=useState('straight');
  const [tab,setTab]=useState(categories[0]);
  const [chosen,setChosen]=useState(defaults);
  const [bg,setBg]=useState('#ffe0dc');
  const [error,setError]=useState('');
  const [ready,setReady]=useState(null);
  const canvas=useRef(null);
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const requestedPose=params.get('pose');
    if(poses.includes(requestedPose)) setPose(requestedPose);
    const expression=starter.Expressions.find(item=>item.id===params.get("expression"));
    const outfit=starter.Accessories.find(item=>item.id && item.id===params.get("outfit"));
    const finish=starter['Body Finish'].find(item=>item.id && item.id===params.get('body'));
    if(expression || outfit || finish) setChosen(withCoat({...defaults,...(finish?{'Body Finish':finish}:{}),fullSleeve:!!(supportsSleeves(outfit,expression) && params.get("sleeves")==="full"),...(expression?{Expressions:expression}:{}),Accessories:outfit||defaults.Accessories}));
  },[]);
  const motion=chosen['Motion Effects'].css;
  const busy=ready?.pack!==pack || ready?.pose!==pose || ready?.chosen!==chosen;
  useEffect(()=>{
    let cancelled=false;
    setError('');
    composeStarterFrame(pose,dressed(chosen,pack)).then(frame=>{
      if (cancelled) return;
      const ctx=canvas.current.getContext('2d');
      ctx.clearRect(0,0,1122,1402);
      ctx.drawImage(frame,0,0);
      setReady({pose,chosen,pack});
    }).catch(reason=>{
      if (!cancelled) setError('Unable to render this selection. '+reason.message);
    });
    return ()=>{cancelled=true;};
  },[pose,chosen,pack]);

  function select(category,item) {
    if(category==="Body Finish")setPack(null);
    setChosen(current=>{
      const next={...current,[category]:item};
      if(category==="Accessories" || !supportsSleeves(next.Accessories,next.Expressions)) next.fullSleeve=false;
      return withCoat(next);
    });
  }
  function applyFocusedPuffer() {
    setPose('straight');
    setPack(null);
    setChosen(withCoat({
      ...defaults,
      Expressions:starter.Expressions.find(item=>item.id==='EXP005'),
      Accessories:starter.Accessories.find(item=>item.id==='CLT012'),
    }));
  }
  function download() {
    if (busy || error) return;
    const out=document.createElement('canvas');
    out.width=1122;
    out.height=1402;
    const ctx=out.getContext('2d');
    ctx.fillStyle=bg;
    ctx.fillRect(0,0,out.width,out.height);
    ctx.drawImage(canvas.current,0,0);
    const link=document.createElement('a');
    link.download='itty.png';
    link.href=out.toDataURL();
    link.click();
  }
  return <main className="ittylab">
    <header>
      <a className="house" href="/"><img src="/itty/logo.webp" alt=""/>House of Joshi</a>
      <h1 aria-label="Itty Bitty Lab"><Wordmark/>Lab</h1>
      <WalletButton/>
    </header>
    <section className="labgrid">
      <aside className="trait-panel" aria-label="Trait library">
        <small>01 / MASTER BODY</small><h2>Choose your pose</h2>
        <div className="poses">{poses.map(p=><button key={p} aria-pressed={pose===p} className={pose===p?'on':''} onClick={()=>setPose(p)}>{p}</button>)}</div>
        <small>02 / STARTER TRAITS</small>
        <nav>{categories.map(c=><button key={c} className={tab===c?'on':''} aria-pressed={tab===c} onClick={event=>{setTab(c);event.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"});}}>{c}<span>{starter[c].length}</span></button>)}</nav>
      </aside>
      <article className="preview-panel" aria-label="Live preview">
        <div className="stage" style={{backgroundColor:bg}} aria-busy={busy&&!error}>
          <span>{error?'RENDER ERROR':busy?'LOADING':'LIVE PREVIEW'}</span>
          <i className="candy-ring" aria-hidden="true"/><i className="candy-star" aria-hidden="true">✦</i>
          <canvas style={{visibility:error?'hidden':'visible'}} className={motion?'itty-motion-'+motion:''} ref={canvas} width={1122} height={1402}/>
          {motion==='dust' && <div className="itty-motion-particles" aria-hidden="true"/>}
        </div>
        <div className="actions">
          <button onClick={()=>{setChosen(defaults);setPack(null);}}>Reset</button>
          <button onClick={()=>select('Body Finish',starter['Body Finish'][Math.floor(Math.random()*6)])}>Random finish</button>
          <Workbench {...{pose,chosen,bg,pack,setPack,setPose,setChosen,setBg}} disabled={busy||!!error}/>
          <button className="gold" disabled={busy||!!error} onClick={download}>Export PNG</button>
        </div>
        {error ? <p role="alert">{error}</p> : motion ? <p>Motion plays in the preview. PNG exports are still images.</p> : null}
      </article>
      <aside className="layer-panel" key={tab} aria-label="Customise layers">
        <small>03 / CUSTOMISE</small><h2>{tab}</h2>
        <div className="choices">{starter[tab].map(item=>
          <button key={item.name} disabled={!!item.preview} className={!(pack && tab==="Body Finish") && chosen[tab]===item?'on':''} aria-pressed={!(pack && tab==="Body Finish") && chosen[tab]===item} onClick={()=>select(tab,item)}>
            {item.name}{item.preview && <small> · Pending</small>}
          </button>)}</div>
        {!(tab==="Expressions" && chosen.fullSleeve) && chosen[tab] && !(pack && tab==='Body Finish') && !defaults[tab] && <button className="clear-trait" onClick={()=>setChosen(current=>{
          const next={...current};
          delete next[tab];
          if(tab==="Expressions") next.fullSleeve=false;
          return next;
        })}>Clear selection</button>}
        {tab==='Accessories' && <button className="focused-look" onClick={applyFocusedPuffer}>
          <img src="/itty/focused-puffer.webp" alt="" width="54" height="64"/>
          <span>Try Focused Puffer<small>Yellow · Straight</small></span>
        </button>}
        <label className="studio-color">Studio background<input aria-label="Studio background" type="color" value={bg} onChange={e=>setBg(e.target.value)}/></label>
        <h2>Selected DNA</h2><p>Male · {pose}</p>
        {pack && <p>Expansion: {dressed(chosen,pack)['Body Finish'].name}</p>}
        {categories.map(c=>chosen[c] && !(pack && c==='Body Finish') && <p key={c}>{c}: {chosen[c].name}</p>)}
      </aside>
    </section>
  </main>;
}
