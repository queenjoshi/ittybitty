'use client';
import {layers,samuraiId,samuraiTab,compatibleParts} from './samurai.mjs';
import SiteMenu from '../site-menu';
import {palette} from './body-colour';
import {WalletButton} from "../wallet";
import {useEffect, useRef, useState} from 'react';
import {freeLayers as starter} from './starter';
import {composeStarterFrame} from './compose';
import Workbench from '../launch/workbench';
import {packFor} from '../launch/ledger.mjs';
import {dressed} from '../launch/looks';
import Wordmark from '../wordmark';
import './lab.css';
import './studio.css';

const categories = Object.keys(starter);
const defaults = {female:false};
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
  const displayed=dressed(chosen,pack);
  const female=!!displayed.female;
  const [canExportPack,setCanExportPack]=useState(false);
  const previewOnly=!!pack && canExportPack!==pack;
  const expansion=packFor(pack);
  const samurai=pack===samuraiId;
  const parts=samurai?displayed.samuraiParts:[];
  useEffect(()=>{if(samurai)setTab(samuraiTab)},[samurai]);
  function equipParts(names){
    setChosen(current=>({...current,samuraiParts:names}));
    setPack(names.length?samuraiId:null);
  }
  function togglePart(name){
    equipParts(parts.includes(name)?parts.filter(n=>n!==name):[...parts,name]);
  }
  const motion=expansion?.layer?.css;
  const replacesBody=!!expansion && !expansion.category;
  function changeGender(female) {
    if(['Eyes','Female Eyes','Female Brows'].includes(expansion?.category)) setPack(null);
    setChosen(current=>({...current,female}));
  }
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const requestedPose=params.get('pose');
    if(poses.includes(requestedPose)) setPose(requestedPose);
    const initial={female:params.get('gender')==='female'};
    const expression=starter.Expressions.find(item=>item.id===params.get('expression'));
    const gesture=starter['Hand Gesture'].find(item=>item.id===(params.get('gesture') ?? expression?.id));
    const colour=starter['Body Colour'].find(item=>item.colour===params.get('colour'));
    const finish=starter['Body Finish'].find(item=>item.id && item.id===params.get('body'));
    if(expression) initial.Expressions=expression;
    if(gesture) initial['Hand Gesture']=gesture;
    if(finish) initial['Body Finish']=finish;
    else if(colour) initial['Body Colour']=colour;
    if(expression && !colour) setTab('Expressions');
    setChosen(initial);
  },[]);
  const busy=ready?.pack!==pack || ready?.pose!==pose || ready?.chosen!==chosen;
  useEffect(()=>{
    let cancelled=false;
    setError('');
    composeStarterFrame(pose,dressed(chosen,pack)).then(frame=>{
      if (cancelled) return;
      const ctx=canvas.current.getContext('2d');
      ctx.canvas.width=frame.width;ctx.canvas.height=frame.height;
      ctx.drawImage(frame,0,0);
      setReady({pose,chosen,pack});
    }).catch(reason=>{
      if (!cancelled) setError('Unable to render this selection. '+reason.message);
    });
    return ()=>{cancelled=true;};
  },[pose,chosen,pack]);

  function select(category,item) {
    const remaining=samurai?compatibleParts(parts,category):null;
    if(remaining?.length===0)setPack(null);
    if((!samurai && expansion?.category==='Memes' && ['Expressions','Hand Gesture'].includes(category)) || (replacesBody && category.startsWith('Body ')) || expansion?.category===category) setPack(null);
    setChosen(current=>{
      const next={...current,[category]:item};
      if(remaining)next.samuraiParts=remaining;
      if(category==='Body Colour') delete next['Body Finish'];
      if(category==='Body Finish'){
        delete next['Body Colour'];
      }
      return next;
    });
  }
  function bareBase(){
    setPack(null);
    setChosen({female});
  }
  function download() {
    if (busy || error || previewOnly) return;
    const out=document.createElement('canvas');
    out.width=canvas.current.width;
    out.height=canvas.current.height;
    const ctx=out.getContext('2d');
    ctx.fillStyle=bg;
    if(!samurai) ctx.fillRect(0,0,out.width,out.height);
    ctx.drawImage(canvas.current,0,0);
    const link=document.createElement('a');
    link.download=samurai?'golden-samurai.png':'itty.png';
    link.href=out.toDataURL();
    link.click();
  }
  return <main className="ittylab">
    <header>
      <a className="house" href="/"><img src="/itty/logo.webp" alt=""/>House of Joshi</a>
      <h1 aria-label="Itty Bitty Lab"><Wordmark/>Lab</h1>
      <div className="itty-actions"><WalletButton/><SiteMenu/></div>
    </header>
    <section className="labgrid">
      <aside className="trait-panel" aria-label="Trait library">
        <small>01 / MASTER BODY</small><h2>Character</h2>
        <div className="poses gender-options" role="group" aria-label="Character gender">
          {['Male','Female'].map((label,index)=>{
            const active=female===(index===1);
            return <button key={label} aria-pressed={active} className={active?'on':''} onClick={()=>changeGender(index===1)}>{label}</button>;
          })}
        </div>
        <div className="poses" role="group" aria-label="Pose">{poses.map(p=><button key={p} aria-pressed={pose===p} className={pose===p?'on':''} onClick={()=>setPose(p)}>{p}</button>)}</div>
        <small>02 / FREE LAYERS</small>
        <nav><button onClick={bareBase} aria-pressed={!pack && !categories.some(c=>chosen[c])}>Bare Base</button>{categories.map(c=><button key={c} className={tab===c?'on':''} aria-pressed={tab===c} onClick={event=>{setTab(c);event.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"});}}>{c}<span>{starter[c].length}</span></button>)}
          <button aria-pressed={tab===samuraiTab} className={tab===samuraiTab?'on':''} onClick={()=>setTab(samuraiTab)}>Golden Samurai<span>SHIB · Paid</span></button>
          <button onClick={()=>window.location.assign('/expansions')}>Paid expansion packs ↗</button>
        </nav>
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
          <button onClick={()=>select('Body Finish',starter['Body Finish'][Math.floor(Math.random()*starter['Body Finish'].length)])}>Random finish</button>
          <Workbench {...{pose,chosen,bg,pack,setPack,setPose,setChosen,setBg,setCanExportPack}} disabled={busy||!!error}/>
          <button className="gold" disabled={busy||!!error||previewOnly} onClick={download}>Export PNG</button>
        </div>
        {error ? <p role="alert">{error}</p> : previewOnly ? <p>Preview only. <a href={"/expansions?pack="+encodeURIComponent(pack)}>Buy a demo pack</a> and bind it in My Itties to export.</p> : null}
      </article>
      <aside className="layer-panel" key={tab} aria-label="Customise layers">
        {tab===samuraiTab?<><small>SHIB · PAID EXPANSION</small><h2>Golden Samurai</h2>
          <p>Mix pieces on your pencil. The Shiba face replaces facial traits and the sleeves replace hand gestures.</p>
          <div className="choices">{layers.map(name=>
            <button key={name} className={parts.includes(name)?'on':''} aria-pressed={parts.includes(name)} onClick={()=>togglePart(name)}>{name}</button>
          )}</div>
          <div className="choices samurai-actions">
            <button onClick={()=>equipParts(layers)}>Full outfit</button>
            <button disabled={!samurai} onClick={()=>equipParts([])}>Clear outfit</button>
          </div>
          <p><a href={'/expansions?pack='+samuraiId}>View pack · {packFor(samuraiId).priceEth} ETH on Base</a></p>
        </>:<><small>03 / CUSTOMISE</small><h2>{tab}</h2>
        {tab==='Expressions' && <p>Choose a face here. Pick the arms separately under Hand Gesture.</p>}
        {tab==='Hand Gesture' && <p>Change the arms and hands while keeping the face.</p>}
        <div className="choices">{starter[tab].map(item=>
          <button key={item.name} disabled={!!item.preview} className={!(replacesBody && tab.startsWith("Body ")) && displayed[tab]===item?'on':''} aria-pressed={!(replacesBody && tab.startsWith("Body ")) && displayed[tab]===item} onClick={()=>select(tab,item)}>
            {item.swatch && <span aria-hidden="true" className="colour-dot" style={{backgroundColor:item.swatch}}/>}
            {tab==='Body Colour' && <span aria-hidden="true" className="colour-dot" style={{backgroundColor:'rgb('+palette[item.colour].join(',')+')'}}/>}
            {item.name}{item.preview && <small> · Pending</small>}
          </button>)}</div>
        {displayed[tab] && !(replacesBody && tab.startsWith('Body ')) && <button className="clear-trait" onClick={()=>setChosen(current=>{
          const next={...current};
          delete next[tab];
          return next;
        })}>Clear selection</button>}
        </>}
        <label className="studio-color">Studio background<input aria-label="Studio background" type="color" value={bg} onChange={e=>setBg(e.target.value)}/></label>
        <h2>Selected DNA</h2><p>{female?'Female':'Male'} · {pose}</p>
        {expansion && <p>{expansion.series} · {expansion.name} · {previewOnly?'Paid preview':'Bound'}</p>}
        {samurai && <p>{parts.join(' · ')}</p>}
        {!samurai && expansion?.category==='Memes' && <p>This meme sets the face and gesture. Picking another face or gesture removes the pack.</p>}
        {expansion?.category==='Accessories' && displayed['Hand Gesture']!==chosen['Hand Gesture'] &&
          <p>This jacket uses the {displayed['Hand Gesture'].name} gesture for sleeve fit.</p>}
        {categories.map(c=>c!==expansion?.category && displayed[c] && !(replacesBody && c.startsWith('Body ')) && <p key={c}>{c}: {displayed[c].name}</p>)}
      </aside>
    </section>
  </main>;
}
