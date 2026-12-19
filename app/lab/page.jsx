'use client';
import {flokiId,flokiTab,canDress,costumeTab,costumeParts,pepeId,pepeTab,samuraiId,samuraiTab,compatibleParts} from './samurai.mjs';
import SiteMenu from '../site-menu';
import {palette} from './body-colour';
import {WalletButton} from "../wallet";
import {useEffect, useRef, useState} from 'react';
import {freeLayers as starter} from './starter';
import {composeStarterFrame} from './compose';
import Workbench from '../launch/workbench';
import {packFor,dressPacks,packs} from '../launch/ledger.mjs';
import {dressed,equippedDress} from '../launch/looks';
import Wordmark from '../wordmark';
import './lab.css';
import './studio.css';

const categories = Object.keys(starter);
const costumes=[samuraiTab,pepeTab,flokiTab];
const packGroup=p=>p.category||'Featured';
const groups=[...new Set(packs.map(packGroup))];
const defaults = {female:false};
const poses = ['left','straight','right'];

export default function Lab() {
  const [pack,setPack]=useState(null);
  const [pose,setPose]=useState('straight');
  const [tab,setTab]=useState(categories[0]);
  const [group,setGroup]=useState('Memes');
  const paid=tab==='Packs'||costumes.includes(tab);
  const [chosen,setChosen]=useState(defaults);
  const [bg,setBg]=useState('#ffe0dc');
  const [error,setError]=useState('');
  const [ready,setReady]=useState(null);
  const canvas=useRef(null);
  const displayed=dressed(chosen,pack);
  const female=!!displayed.female;
  const [canExportPack,setCanExportPack]=useState(false);
  const dress=equippedDress(chosen,pack);
  const previewOnly=!!pack && canExportPack!==[pack,dress?.id].filter(Boolean).join('|');
  const expansion=packFor(pack);
  const samurai=!!costumeParts(pack);
  const costumeId=tab===flokiTab?flokiId:tab===pepeTab?pepeId:samuraiId;
  const confidentLayers=costumeParts(costumeId);
  const parts=samurai?displayed.samuraiParts.filter(n=>costumeParts(pack).includes(n)):[];
  useEffect(()=>{if(samurai){setTab(costumeTab(pack));setPose("straight")}},[samurai,pack]);
  useEffect(()=>{
    if(expansion&&!samurai){setGroup(packGroup(expansion));setTab('Packs');}
  },[expansion,samurai]);
  function browsePack(id){
    const item=packFor(id);
    setGroup(packGroup(item));
    setChosen(current=>({...current,samuraiParts:costumeParts(id)||undefined,outfitPack:undefined}));
    setPack(id);
    setTab(costumeParts(id)?costumeTab(id):'Packs');
    if(costumeParts(id))setPose('straight');
  }
  const confident=pack===costumeId;
  function equipParts(names,outfitPack){
    if(names.some(name=>confidentLayers.includes(name)))setPose('straight');
    setChosen(current=>({...current,samuraiParts:names,outfitPack}));
    setPack(names.length?costumeId:null);
  }
  function togglePart(name){
    if(name===confidentLayers[0] && canDress(costumeId) && confident && dress){
      setChosen(current=>({...current,outfitPack:undefined,samuraiParts:[costumeParts(dress.id)[1]]}));
      setPack(dress.id);
      return;
    }
    if(!confident && samurai && name===confidentLayers[0] && parts.includes(costumeParts(pack)[1])){
      equipDress(pack);
      return;
    }
    if(!confident && samurai && name===confidentLayers[1] && parts.includes(costumeParts(pack)[0])){
      equipDress(costumeId,pack);
      return;
    }
    const current=confident?parts:[];
    equipParts(current.includes(name)?current.filter(n=>n!==name):[...current,name]);
  }
  function switchHead(id){
    const outfit=dress?.id || (samurai && parts.includes(costumeParts(pack)[1]) ? pack : undefined);
    if(outfit===id) browsePack(id);
    else equipDress(outfit,id);
  }
  function equipDress(id,headPack=costumeId){
    setPack(headPack);
    setPose('straight');
    setTab(costumeTab(headPack));
    setChosen(current=>({...current,samuraiParts:[costumeParts(headPack)[0]],outfitPack:id}));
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
    if(params.get('pack')===samuraiId && params.get('style')==='confident'){
      initial.samuraiParts=confidentLayers;
      setPose('straight');
    }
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
    setTab(categories[0]);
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
    link.download=pack===flokiId?'floki-viking.png':pack===pepeId?'pepe-samurai.png':samurai?'shibarium-confident.png':'itty.png';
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
        <div className="poses" role="group" aria-label="Pose">{poses.map(p=><button key={p} aria-pressed={pose===p} className={pose===p?'on':''} onClick={()=>{if(samurai&&p!=="straight"){setPack(null);setChosen(c=>({...c,samuraiParts:undefined}));}setPose(p)}}>{p}</button>)}</div>
        <div className="library-switch" role="group" aria-label="Layer library">
          <button className={!paid?'on':''} aria-pressed={!paid} onClick={()=>setTab(categories[0])}>Free layers</button>
          <button className={paid?'on':''} aria-pressed={paid} onClick={()=>setTab(samurai?costumeTab(pack):'Packs')}>Expansions</button>
        </div>
        {paid?<div className="pack-browser">
          <select aria-label="Pack category" value={costumes.includes(tab)?'Memes':group} onChange={e=>{setGroup(e.target.value);setTab('Packs')}}>
            {groups.map(g=><option key={g}>{g}</option>)}
          </select>
          <nav aria-label="Expansion categories">{groups.map(g=><button key={g} className={(costumes.includes(tab)?'Memes':group)===g?'on':''} onClick={()=>{setGroup(g);setTab('Packs')}}>{g}<span>{packs.filter(p=>packGroup(p)===g).length}</span></button>)}</nav>
          <a href="/expansions">View pack store</a>
        </div>:<>
          <div className="mobile-traits"><select aria-label="Free layer" value={tab} onChange={e=>setTab(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select><button onClick={bareBase}>Bare base</button></div>
          <nav aria-label="Free layers">{categories.map(c=><button key={c} className={tab===c?'on':''} aria-pressed={tab===c} onClick={()=>setTab(c)}>{c}<span>{starter[c].length}</span></button>)}
            <button onClick={bareBase}>Bare base</button>
          </nav>
        </>}
      </aside>
      <article className="preview-panel" aria-label="Live preview">
        <div className="stage" style={{backgroundColor:bg}} aria-busy={busy&&!error}>
          <span>{error?'RENDER ERROR':busy?'LOADING':'LIVE PREVIEW'}</span>
          <i className="candy-ring" aria-hidden="true"/><i className="candy-star" aria-hidden="true">✦</i>
          <canvas style={{visibility:error?'hidden':'visible'}} className={motion?'itty-motion-'+motion:''} ref={canvas} width={1122} height={1402}/>
          {motion==='dust' && <div className="itty-motion-particles" aria-hidden="true"/>}

        </div>
        <div className="actions">
          <button onClick={()=>{setChosen(defaults);setPack(null);setTab(categories[0]);}}>Reset</button>
          <button onClick={()=>select('Body Finish',starter['Body Finish'][Math.floor(Math.random()*starter['Body Finish'].length)])}>Random finish</button>
          <Workbench {...{pose,chosen,bg,pack,setPack,setPose,setChosen,setBg,setCanExportPack}} disabled={busy||!!error}/>
          <button className="gold" disabled={busy||!!error||previewOnly} onClick={download}>Export PNG</button>
        </div>
        {error ? <p role="alert">{error}</p> : previewOnly ? <p>Preview only. <a href={"/expansions?pack="+encodeURIComponent(pack)}>Buy a demo pack</a> and bind it in My Itties to export.</p> : null}
      </article>
      <aside className="layer-panel" key={tab} aria-label="Customise layers">
        {tab==='Packs'?<>
          <small>PAID EXPANSIONS</small><h2>{group}</h2>
          <p>Choose a pack to preview it on your Itty.</p>
          <div className="choices pack-options">{packs.filter(p=>packGroup(p)===group).map(p=>
            <button key={p.id} aria-pressed={pack===p.id} className={pack===p.id?'on':''} onClick={()=>browsePack(p.id)}>{p.name}{p.layer?.symbol&&<span>{p.layer.symbol}</span>}</button>)}</div>
          {expansion&&packGroup(expansion)===group&&<p><a href={'/expansions?pack='+pack}>View {expansion.name} · {expansion.priceEth} ETH on Base</a></p>}
        </>:costumes.includes(tab)?<><button className="all-memes" onClick={()=>{setGroup('Memes');setTab('Packs')}}>All meme packs</button><small>{packFor(costumeId).layer.symbol} · PAID EXPANSION</small><h2>{tab}</h2>

          <p>Straight pose only. Tilting removes the outfit.</p>
          <div className="choices">
            <button aria-pressed={confident&&parts.length===2} className={confident&&parts.length===2?'on':''} onClick={()=>equipParts(confidentLayers)}>Confident set</button>
            {confidentLayers.map(name=><button key={name} className={parts.includes(name)?'on':''} aria-pressed={parts.includes(name)} onClick={()=>togglePart(name)}>{name}</button>)}
          </div>
          <fieldset className="meme-colours">
            <legend>Base pencil colour · {displayed['Body Colour']?.name || displayed['Body Finish']?.name || 'Yellow'}</legend>
            {starter['Body Colour'].map(item=>{
              const active=!displayed['Body Finish'] && (displayed['Body Colour']?.colour || 'yellow')===item.colour;
              return <button key={item.colour} type="button" title={item.name} aria-label={item.name} aria-pressed={active}
                style={{'--paint':'rgb('+palette[item.colour].join(',')+')'}}
                onClick={()=>select('Body Colour',item)}/>;
            })}
          </fieldset>
          {canDress(costumeId) && <>
            <h3>Change head</h3>
            <div className="choices">
              {dressPacks.map(item=>{
                const active=pack===item.id && parts.includes(costumeParts(item.id)[0]);
                return <button key={item.id} aria-pressed={active} className={active?'on':''} onClick={()=>switchHead(item.id)}>{item.layer.symbol}</button>;
              })}
            </div>
            <h3>Outfit with {packFor(costumeId).layer.symbol} head</h3>
            <p>Choose from uploaded meme outfits only. Saving a mixed look requires both packs.</p>
            <div className="choices">
              {[null,...dressPacks.filter(item=>item.id!==costumeId)].map(item=>{
                const active=confident&&parts.includes(confidentLayers[0])&&!parts.includes(confidentLayers[1])&&dress?.id===item?.id;
                return <button key={item?.id||'none'} aria-pressed={active} className={active?'on':''} onClick={()=>equipDress(item?.id)}>{item?item.layer.symbol+' · '+costumeParts(item.id)[1]:'Head only'}</button>;
              })}
            </div>
            {dress && <p><a href={'/expansions?pack='+dress.id}>View {dress.name} pack</a></p>}
          </>}
          <div className="choices samurai-actions">
            <button disabled={!confident} onClick={()=>canDress(costumeId)&&parts.includes(confidentLayers[0])?equipDress():equipParts([])}>Clear outfit</button>
          </div>
          <p><a href={'/expansions?pack='+costumeId}>View pack · {packFor(costumeId).priceEth} ETH on Base</a></p>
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
        <details><summary>Selected DNA</summary><p>{female?'Female':'Male'} · {pose}</p>
        {expansion && <p>{expansion.series} · {expansion.name} · {previewOnly?'Paid preview':'Bound'}</p>}
        {samurai && <p>{[...parts,dress&&costumeParts(dress.id)[1]].filter(Boolean).join(' · ')}</p>}
        {!samurai && expansion?.category==='Memes' && <p>This meme sets the face and gesture. Picking another face or gesture removes the pack.</p>}
        {expansion?.category==='Accessories' && displayed['Hand Gesture']!==chosen['Hand Gesture'] &&
          <p>This jacket uses the {displayed['Hand Gesture'].name} gesture for sleeve fit.</p>}
        {categories.map(c=>c!==expansion?.category && displayed[c] && !(replacesBody && c.startsWith('Body ')) && <p key={c}>{c}: {displayed[c].name}</p>)}
        </details>
      </aside>
    </section>
  </main>;
}
