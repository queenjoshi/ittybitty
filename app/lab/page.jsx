'use client';
import {memeWardrobe,costumeTab,costumeParts,samuraiId} from './samurai.mjs';
import SiteMenu from '../site-menu';
import {palette} from './body-colour';
import {WalletButton} from "../wallet";
import {useEffect, useRef, useState} from 'react';
import {freeLayers as starter,availableClothing,compatibleClothing} from './starter';
import {composeStarterFrame} from './compose';
import Workbench from '../launch/workbench';
import {packFor,packs,isJacketPack,jacketSlots,requiredPacks} from '../launch/ledger.mjs';
import {dressed} from '../launch/looks';
import {shareCode,readShare} from './share.mjs';
import Wordmark from '../wordmark';
import './lab.css';
import './studio.css';
import './royal.css';

const allCategories = Object.keys(starter);
const costumes=memeWardrobe.map(costumeTab);
const packGroup=p=>p.category||'Featured';
const groups=[...new Set(packs.map(packGroup))];
const defaults = {female:false};
const poses = ['left','straight','right'];

function MemePencil({displayed,select}) {
  const finish=displayed['Body Finish'];
  const body=finish ? null : displayed['Body Colour']?.name || 'Yellow';
  const eraser=displayed['Eraser Colour']?.name || 'Standard Pink';
  return <>
    <label className="meme-finish">Body Finish
      <select value={finish?.name || ''} onChange={event=>{
        const item=starter['Body Finish'].find(option=>option.name===event.target.value);
        if(item) select('Body Finish',item);
        else select('Body Finish',null);
      }}>
        <option value="">Solid colour</option>
        {starter['Body Finish'].map(item=><option key={item.name}>{item.name}</option>)}
      </select>
    </label>
    {['Body Colour','Eraser Colour'].map(category=>{
      const current=category==='Body Colour'?body:eraser;
      return <fieldset key={category} className="meme-colours">
        <legend>{category}{current && ' · '+current}</legend>
        {starter[category].map(item=>
          <button key={item.name} type="button" title={item.name} aria-label={item.name}
            aria-pressed={current===item.name}
            style={{'--paint':item.swatch || 'rgb('+palette[item.colour].join(',')+')'}}
            onClick={()=>select(category,item)}/>)}
      </fieldset>;
    })}
  </>;
}

export default function Lab({sharedCode}) {
  const [shareStatus,setShareStatus]=useState('');
  const shareTimer=useRef(null);
  useEffect(()=>()=>clearTimeout(shareTimer.current),[]);
  async function share(){
    const url=location.origin+'/share/'+shareCode(pose,chosen,bg,pack);
    try{
      if(navigator.share){
        await navigator.share({title:'Meet my Itty',url});
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareStatus('Copied!');
      clearTimeout(shareTimer.current);
      shareTimer.current=setTimeout(()=>setShareStatus(''),2200);
    }catch(reason){
      if(reason.name!=='AbortError')window.prompt('Copy your Itty link',url);
    }
  }
  const [pack,setPack]=useState(null);
  const [pose,setPose]=useState('straight');
  const [tab,setTab]=useState(allCategories[0]);
  const [group,setGroup]=useState('Memes');
  const paid=tab==='Packs'||costumes.includes(tab);
  const [chosen,setChosen]=useState(defaults);
  const [bg,setBg]=useState('#ffe0dc');
  const [error,setError]=useState('');
  const [ready,setReady]=useState(null);
  const canvas=useRef(null);
  const displayed=dressed(chosen,pack);
  const female=!!displayed.female;
  const categories=allCategories;
  const clothingOptions=availableClothing(female);
  const choices=tab==='Clothing'?clothingOptions:starter[tab];
  const [canExportPack,setCanExportPack]=useState(false);
  const required=requiredPacks(pack,chosen);
  const previewOnly=required.length>0 && canExportPack!==required.join('|');
  const viewed=required.map(packFor).find(p=>packGroup(p)===group);
  const expansion=packFor(pack);
  const samurai=!!costumeParts(pack);
  const costumeId=memeWardrobe.find(id=>costumeTab(id)===tab)||samuraiId;
  useEffect(()=>{if(samurai){setTab(costumeTab(pack))}},[samurai,pack]);
  useEffect(()=>{
    if(expansion&&!samurai){setGroup(packGroup(expansion));setTab('Packs');}
  },[expansion,samurai]);
  function browsePack(id){
    const item=packFor(id);
    if((isJacketPack(pack) || (!pack && chosen.Clothing)) && jacketSlots.includes(item.category)){
      setChosen(current=>{
        const jacketPacks={...current.jacketPacks};
        if(jacketPacks[item.category]===id)delete jacketPacks[item.category];
        else jacketPacks[item.category]=id;
        return {...current,jacketPacks};
      });
      setGroup(item.category);
      setTab('Packs');
      return;
    }
    if(isJacketPack(id) && !isJacketPack(pack)){
      setChosen(current=>({...current,jacketPacks:jacketSlots.includes(expansion?.category)?{[expansion.category]:pack}:{}}));
    }
    if(item.category==='Clothing' || item.category==='Accessories' || item.layer?.pencilCostume)
      setChosen(({Clothing,...rest})=>rest);
    setGroup(packGroup(item));
    setPack(id);
    setTab(costumeParts(id)?costumeTab(id):'Packs');
  }
  const motion=expansion?.layer?.css;
  const replacesBody=!!expansion && !expansion.category;
  function changeGender(female) {
    if((female && expansion?.category==='Clothing' && !isJacketPack(pack)) || ['Eyes','Female Eyes','Female Brows'].includes(expansion?.category)) setPack(null);
    setChosen(current=>{
      const next={...current,female};
      if(!female)delete next['Female Hair'];
      return compatibleClothing(next);
    });
  }
  useEffect(()=>{
    const shared=readShare(sharedCode);
    if(shared){
      setChosen(shared.chosen);
      setPose(shared.pose);
      setPack(shared.pack);
      setBg(shared.bg);
      return;
    }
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
    const hair=starter['Female Hair'].find(item=>item.id===params.get('hair'));
    if(hair)initial.female=true;
    const clothing=availableClothing(initial.female).find(c=>params.get('clothing')===c.id || params.get('pack')==='Clothing-'+c.id);
    if(clothing){
      initial.Clothing=clothing;
      if(clothing.defaultGesture && !params.has('gesture'))applyDressGesture(initial,clothing);
      setTab('Hand Gesture');
    }
    const hat=starter.Headwear.find(item=>item.id===params.get('headwear'));
    if(hat){
      initial.Headwear=hat;
      setTab('Headwear');
    }
    if(hair){
      initial['Female Hair']=hair;
      setTab('Female Hair');
    }
    setChosen(initial);
  },[sharedCode]);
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

  function applyDressGesture(next,item){
    const current=(next['Hand Gesture'] ?? next.Expressions)?.id;
    const supported=item.presets?.includes(current) ?? starter['Hand Gesture'].some(hand=>hand.id===current);
    const id=supported ? current : item.defaultGesture;
    next['Hand Gesture']=starter['Hand Gesture'].find(hand=>hand.id===id);
    next.Expressions ??= next['Hand Gesture'];
    next.jacketPacks={...next.jacketPacks};
    delete next.jacketPacks['Hand Gesture'];
  }

  function select(category,item) {
    if(category==='Clothing' && (jacketSlots.includes(expansion?.category) || samurai || expansion?.category==='Accessories' || expansion?.category==='Female Eyes' || expansion?.category==='Female Brows'))setPack(null);
    if(samurai && ['Expressions','Hand Gesture','Eye Colour','Mouths'].includes(category))setPack(null);
    if((!samurai && expansion?.category==='Memes' && ['Expressions','Hand Gesture'].includes(category)) || (replacesBody && category.startsWith('Body ')) || expansion?.category===category) setPack(null);
    setChosen(current=>{
      const next={...current,[category]:item};
      if(category==='Female Hair' && item)next.female=true;
      if(current.jacketPacks?.[category]){
        next.jacketPacks={...current.jacketPacks};
        delete next.jacketPacks[category];
      }
      if(category==='Clothing' && jacketSlots.includes(expansion?.category)){
        next.jacketPacks={...current.jacketPacks,[expansion.category]:pack};
      }
      if(category==='Clothing' && item?.femaleOnly)next.female=true;
      if(category==='Clothing' && item?.defaultGesture)applyDressGesture(next,item);
      if(!item)delete next[category];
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
    link.download=pack===samuraiId?'shibarium-confident.png':samurai?expansion.layer.id+'.png':'itty.png';
    link.href=out.toDataURL();
    link.click();
  }
  return <main className="ittylab royal">
    <header>
      <a className="house" href="/"><img src="/itty/logo.webp" alt=""/>House of Joshi</a>
      <h1 aria-label="Itty Bitty Lab"><Wordmark/>Lab</h1>
      <div className="itty-actions"><WalletButton/><SiteMenu/></div>
    </header>
    <section className="labgrid">
      <aside className="trait-panel" aria-label="Trait library">
        <small>Create</small><h2>Character</h2>
        <div className="poses gender-options" role="group" aria-label="Character gender">
          {['Male','Female'].map((label,index)=>{
            const active=female===(index===1);
            return <button key={label} aria-pressed={active} className={active?'on':''} onClick={()=>changeGender(index===1)}>{label}</button>;
          })}
        </div>
        <div className="poses" role="group" aria-label="Pose">{poses.map(p=><button key={p} aria-pressed={pose===p} className={pose===p?'on':''} onClick={()=>setPose(p)}>{p}</button>)}</div>
        <div className="library-switch" role="group" aria-label="Layer library">
          <button className={!paid?'on':''} aria-pressed={!paid} onClick={()=>setTab(categories[0])}>Regular Packs</button>
          <button className={paid?'on':''} aria-pressed={paid} onClick={()=>setTab(samurai?costumeTab(pack):'Packs')}>Expansion Packs</button>
        </div>
        {paid?<div className="pack-browser">
          <select aria-label="Expansion pack category" value={costumes.includes(tab)?'Memes':group} onChange={e=>{setGroup(e.target.value);setTab('Packs')}}>
            {groups.map(g=><option key={g}>{g}</option>)}
          </select>
          <nav aria-label="Expansion categories">{groups.map(g=><button key={g} className={(costumes.includes(tab)?'Memes':group)===g?'on':''} onClick={()=>{setGroup(g);setTab('Packs')}}>{g}<span>{packs.filter(p=>packGroup(p)===g).length}</span></button>)}</nav>
          <a href="/expansions">View pack store</a>
        </div>:<>
          <div className="mobile-traits"><select aria-label="Regular Packs" value={tab} onChange={e=>setTab(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select><button onClick={bareBase}>Bare base</button></div>
          <nav aria-label="Regular Packs">{categories.map(c=><button key={c} className={tab===c?'on':''} aria-pressed={tab===c} onClick={()=>setTab(c)}>{c}<span>{c==='Clothing'?clothingOptions.length:starter[c].length}</span></button>)}
            <button onClick={bareBase}>Bare base</button>
          </nav>
        </>}
      </aside>
      <article className="preview-panel" aria-label="Live preview">
        <div className="stage" style={{backgroundColor:bg}} aria-busy={busy&&!error}>
          <div className="portrait-bar">
            <span role="status">{error?'RENDER ERROR':busy?'LOADING':'Live preview'}</span>
            <svg aria-hidden="true" width="38" height="30" viewBox="0 0 40 32" fill="#ffcf57" stroke="#813f21" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M6 23 3 8l10 7 7-12 7 12 10-7-3 15Z"/>
              <rect x="6" y="24" width="28" height="5" rx="2.5"/>
              <path fill="#ec6397" d="m20 12 4 5-4 5-4-5Z"/>
              <circle cx="3" cy="7" r="2.2"/><circle cx="37" cy="7" r="2.2"/><circle cx="20" cy="3" r="2.2"/>
            </svg>
            <label className="studio-color">Background<input aria-label="Studio background" type="color" value={bg} onChange={e=>setBg(e.target.value)}/></label>
          </div>
          <i className="sparkles" aria-hidden="true"/>
          <canvas style={{visibility:error?'hidden':'visible'}} className={motion?'itty-motion-'+motion:''} ref={canvas} width={1122} height={1402}/>
          {motion==='dust' && <div className="itty-motion-particles" aria-hidden="true"/>}

        </div>
        <div className="actions">
          <button onClick={()=>{setChosen(defaults);setPack(null);setTab(categories[0]);}}>Reset</button>
          <button onClick={()=>select('Body Finish',starter['Body Finish'][Math.floor(Math.random()*starter['Body Finish'].length)])}>Random finish</button>
          <Workbench {...{browsePack,pose,chosen,bg,pack,setPack,setPose,setChosen,setBg,setCanExportPack}} disabled={busy||!!error}/>
          <button className="share-itty" aria-live="polite" disabled={busy||!!error} onClick={share}>{shareStatus||'Share Itty'}</button>
          <button className="gold" disabled={busy||!!error||previewOnly} onClick={download}>Export PNG</button>
        </div>
        {error ? <p role="alert">{error}</p> : previewOnly ? <p>Preview only. Open My Itties to purchase, attach or pay for reuse before exporting.</p> : null}
      </article>
      <aside className="layer-panel" key={tab} aria-label="Customise layers">
        {tab==='Packs'?<>
          <small>PAID EXPANSION PACKS</small><h2>{group}</h2>
          <p>Preview freely. Each expansion costs 0.025 demo ETH to apply. Purchase includes first use. Reuse costs the same.</p>
          <div className="choices pack-options">{packs.filter(p=>packGroup(p)===group).map(p=>
            <button key={p.id} aria-pressed={required.includes(p.id)} className={required.includes(p.id)?'on':''} onClick={()=>browsePack(p.id)}>{p.name}{p.layer?.symbol&&<span>{p.layer.symbol}</span>}</button>)}</div>
          {group==='Memes' && <MemePencil displayed={displayed} select={select}/>}
          {viewed&&<p><a href={'/expansions?pack='+viewed.id}>View {viewed.name} · {viewed.priceEth} ETH on Base</a></p>}
        </>:costumes.includes(tab)?<><button className="all-memes" onClick={()=>{setGroup('Memes');setTab('Packs')}}>All meme packs</button><small>{packFor(costumeId).layer.symbol} · PAID EXPANSION PACK</small><h2>{tab}</h2>

          <p>Each head stays with its matching outfit. Switch poses freely. Choosing a face or gesture removes the set.</p>
          <div className="choices" role="group" aria-label="Meme sets">
            {memeWardrobe.map(id=><button key={id} aria-pressed={pack===id} className={pack===id?'on':''} onClick={()=>browsePack(id)}>{packFor(id).layer.symbol}</button>)}
          </div>
          <MemePencil displayed={displayed} select={select}/>
          <div className="choices samurai-actions">
            <button disabled={!samurai} onClick={()=>{setPack(null);setTab('Packs')}}>Clear set</button>
          </div>
          <p><a href={'/expansions?pack='+costumeId}>View pack · {packFor(costumeId).priceEth} ETH on Base</a></p>
        </>:<><small>Customise</small><h2>{tab}</h2>
        <p>Try Regular Packs for free. {tab==='Clothing'?'Your first save is free. Each saved outfit change costs one restyle pass or 50 $KING + 50 $QUEEN, even when switching back.':'Save your first regular look free in My Itties.'}</p>
        {tab==='Expressions' && <p>Choose a face here. Pick the arms separately under Hand Gesture.</p>}
        {tab==='Hand Gesture' && <p>Change the arms and hands while keeping the face.</p>}
        <div className="choices" data-category={tab}>{choices.map(item=>
          <button key={item.name} disabled={!!item.preview} className={!(replacesBody && tab.startsWith("Body ")) && displayed[tab]===item?'on':''} aria-pressed={!(replacesBody && tab.startsWith("Body ")) && displayed[tab]===item} onClick={()=>select(tab,item)}>
            {item.swatch && <span aria-hidden="true" className="colour-dot" style={{backgroundColor:item.swatch}}/>}
            {tab==='Body Colour' && <span aria-hidden="true" className="colour-dot" style={{backgroundColor:'rgb('+palette[item.colour].join(',')+')'}}/>}
            {item.name}{item.preview && <small> · Pending</small>}
          </button>)}</div>
        {displayed[tab] && !(replacesBody && tab.startsWith('Body ')) && <button className="clear-trait" onClick={()=>setChosen(current=>{
          const next={...current};
          if(current.jacketPacks?.[tab]){
            next.jacketPacks={...current.jacketPacks};
            delete next.jacketPacks[tab];
          }
          if(tab==='Clothing')delete next.jacketPacks;
          delete next[tab];
          return next;
        })}>Clear selection</button>}
        </>}

        <details><summary>Selected DNA</summary><p>{female?'Female':'Male'} · {pose}</p>
        {expansion && <p>{expansion.series} · {expansion.name} · {previewOnly?'Paid preview':'Bound'}</p>}
        {samurai && <p>{costumeParts(pack).join(' · ')}</p>}
        {!samurai && expansion?.category==='Memes' && <p>This meme sets the face and gesture. Picking another face or gesture removes the pack.</p>}
        {(displayed.fullSleeve || expansion?.category==='Accessories') && displayed['Hand Gesture']!==chosen['Hand Gesture'] &&
          <p>This jacket uses the {displayed['Hand Gesture'].name} gesture for sleeve fit.</p>}
        {categories.map(c=>c!==expansion?.category && displayed[c] && !(replacesBody && c.startsWith('Body ')) && <p key={c}>{c}: {displayed[c].name}</p>)}
        </details>
      </aside>
    </section>
  </main>;
}
