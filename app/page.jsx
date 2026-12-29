'use client';
import SiteMenu from './site-menu';
import {WalletButton} from "./wallet";
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {labLink} from './lab/links.mjs';
import {createFloaters} from './floaters';
import {composeStarterFrame} from './lab/compose';
import {freeLayers as starter} from './lab/starter';
import './world.css';

const homeDress=starter.Clothing.find(item=>item.id==='CLT072');
const homeHat=starter.Headwear.find(item=>item.id==='christmas');
const homeHair=starter['Female Hair'].find(item=>item.id==='copper-waves');
const chapters=['Meet Itty','Expressions','Hand gestures'];
import Wordmark from './wordmark';
function Arrow({down=false}){
  return <svg className={down?'down-arrow':''} width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
}
function Itty({pose,mood,gesture}){
  const canvas=useRef(null);
  const [rendered,setRendered]=useState('');
  const key=[pose,mood.id,(gesture||mood).id].join('/');
  const preset=mood.id==='EXP002' && (gesture||mood).id==='EXP002';
  useEffect(()=>{
    let cancelled=false;
    if(preset)return;
    composeStarterFrame(pose,{female:true,Clothing:homeDress,Headwear:homeHat,'Female Hair':homeHair,Expressions:mood,'Hand Gesture':gesture || mood})
      .then(frame=>{
        if(cancelled)return;
        const ctx=canvas.current.getContext('2d');
        ctx.clearRect(0,0,1122,1402);
        ctx.drawImage(frame,0,0);
        setRendered(key);
      }).catch(error=>{if(!cancelled)console.error(error);});
    return ()=>{cancelled=true;};
  },[pose,mood,gesture,key,preset]);
  return <div className="mascot" role="img" aria-label={'Itty in the '+mood.name+' pose'}>
    {(preset || rendered!==key) && <img src={'/itty-holiday-'+pose+'.webp'} width="1122" height="1402" alt="" fetchPriority="high"/>}
    <canvas style={{visibility:!preset&&rendered===key?'visible':'hidden'}} className="flat-mascot" width="1122" height="1402" ref={canvas}/>
  </div>
}

export default function World(){
  const world=useRef(null),scene=useRef(null),holder=useRef(null);
  const [chapter,setChapter]=useState(0);
  const [mood,setMood]=useState(starter.Expressions[1]);
  const [gesture,setGesture]=useState(starter.Expressions[1]);
  useLayoutEffect(()=>{
    const stage=holder.current;
    const words=stage.querySelector('.chapter:not([inert]) .words');
    const footer=stage.querySelector('.world-footer');
    function fit(){
      if(stage.clientWidth>760)return;
      // Use layout offsets so chapter entrance transforms don't affect the fit.
      const start=words.offsetTop+words.offsetHeight+18;
      const end=footer.offsetTop-8;
      stage.style.setProperty('--mobile-size',Math.max(0,end-start)+'px');
      stage.style.setProperty('--mobile-top',(start+end)/2+'px');
    }
    const observer=new ResizeObserver(fit);
    for(const el of [stage,words,footer])observer.observe(el);
    fit();
    return ()=>observer.disconnect();
  },[chapter]);
  useEffect(()=>{
    const root=world.current,stage=holder.current;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let graphics;
    try {graphics=createFloaters(scene.current);} catch {graphics=null;}
    if(!graphics)root.classList.add('no-gl');
    let motion,lastTick,frame,previous=-1,previousTime=-100;
    function update(time){
      if (!stage.clientHeight || !stage.clientWidth) return;
      const small=stage.clientWidth<=760;
      const target=Math.min(2,Math.max(0,-root.getBoundingClientRect().top/stage.clientHeight));
      // Follow the scroll over the whole chapter, limiting jumps from fast swipes.
      if(reduced.matches || motion===undefined) motion=target;
      else {
        const dt=Math.min(64,time-lastTick);
        const gap=target-motion;
        const step=Math.min(dt/950,Math.abs(gap)*(1-Math.exp(-dt/215)));
        motion=Math.abs(gap)<.0005?target:motion+Math.sign(gap)*step;
      }
      lastTick=time;
      const active=Math.round(motion);
      const t=reduced.matches?active:motion;
      if(active!==previous){setChapter(active);previous=active;}
      const phase=Math.PI*t;
      const seconds=reduced.matches?0:time*.001;
      const arc=Math.sin(phase);
      root.style.setProperty('--position',(50+(small?arc*8:Math.cos(phase)*21.5))+'%');
      root.style.setProperty('--rise',(Math.sin(seconds*.95)*5-arc*(small?10:28))+'px');
      root.style.setProperty('--fade',String(small?1:.26+.74*Math.min(1,Math.abs(Math.cos(phase))*2.2)));
      root.style.setProperty('--progress',String(target/2));
      root.style.setProperty('--scene-mint',String(Math.max(0,1-Math.abs(t-1))));
      root.style.setProperty('--lilac',String(Math.max(0,t-1)));
      if(time-previousTime>30 || reduced.matches){
        graphics?.draw(t,seconds,small);
        previousTime=time;
      }
      if(!reduced.matches)frame=requestAnimationFrame(update);
    }
    function restart() {cancelAnimationFrame(frame);update(performance.now());}
    function sync(){if(reduced.matches)restart();}
    restart();
    reduced.addEventListener('change',restart);
    window.addEventListener('resize',restart);
    window.addEventListener('scroll',sync);
    return ()=>{
      cancelAnimationFrame(frame);
      reduced.removeEventListener('change',restart);
      window.removeEventListener('resize',restart);
      window.removeEventListener('scroll',sync);
      graphics?.dispose();
    };
  },[]);
  function jump(i){
    window.scrollTo({top:world.current.offsetTop+i*holder.current.clientHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  const link=labLink('straight',{female:true,Clothing:homeDress,Headwear:homeHat,'Female Hair':homeHair,
    Expressions:mood,'Hand Gesture':chapter===2?gesture:mood});
  return <main className="world" ref={world}>
    <div className="scene" data-step={chapter} ref={holder}>
      <div className="paper"/>
      <svg className="candy-clouds" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true"><path fill="#fffaf1" fillOpacity=".83" d="M0 14Q86 0 128 64Q212 21 273 92Q362 54 433 120Q548 78 631 130Q740 80 842 122Q912 67 1012 108Q1097 28 1190 82Q1254 5 1330 53Q1390 8 1440 25V140H0Z"/></svg>
      <header className="world-header">
        <button className="house" onClick={()=>jump(0)}><img src="/itty/logo.webp" alt=""/>House of Joshi</button>
        <nav aria-label="Story">{chapters.map((name,i)=><button key={name} aria-current={chapter===i?'step':undefined} onClick={()=>jump(i)}>{name}</button>)}</nav>
        <div className="launch-links"><a href="/mint">Mint</a><a className="enter" href={link}>Open Lab <Arrow/></a><WalletButton/><SiteMenu chapters={chapters} jump={jump} labHref={link}/></div>
      </header>
      <canvas className="floaters" ref={scene} aria-hidden="true"/>
      <div className="spot">
        <div className="soft-shadow"/>
        <div className="lift">
          <Itty pose={['right','left','straight'][chapter] ?? 'right'} mood={mood} gesture={chapter===2?gesture:null}/>
          <svg className="scribble" viewBox="0 0 500 600" aria-hidden="true">
            <g fill="none" stroke="#321d38" strokeWidth="5" strokeLinecap="round">
              <g transform="translate(386 190) rotate(14)"><path fill="#ff80b4" stroke="white" strokeWidth="13" d="M0 28C-70 -11 -24 -49 0 -21C26 -49 68 -10 0 28Z"/><path fill="#ff80b4" d="M0 28C-70 -11 -24 -49 0 -21C26 -49 68 -10 0 28Z"/><path d="M-11 -7v4M11 -7v4M-4 3q4 6 8 0" strokeWidth="3"/></g>
              <path d="M124 94l-26-20m39 7-13-40m30 36 3-27"/>
              <path d="M335 414q67 16 58 42c-10 19-41-16-1-21q22-3 50 24m-21-2 23 4-4-23"/>
              <path d="M107 357q0 22 19 23-19 1-19 22-2-21-20-22 18-2 20-23Z" fill="#fffdf3"/>
            </g>
          </svg>
        </div>
      </div>
      <div className="story-scroll">
        <section className="chapter intro" inert={chapter!==0} aria-label="Meet Itty">
          <div className="words">
            <h1 aria-label="Itty Bitty"><Wordmark/></h1>
            <p>A tiny pencil with a big personality.<br/>Give yours a look of its own.</p>
            <button className="action" onClick={()=>jump(1)}>Meet Itty <Arrow down/></button>
          </div>
        </section>
        <section className="chapter moods" inert={chapter!==1}>
          <div className="words">
            <div className="caption">01 / EXPRESSIONS</div>
            <h2>Pick a mood.</h2>
            <p>From hands in the air to deep in thought. Which Itty are you today?</p>
            <div className="picks">{starter.Expressions.map(e=><button key={e.id} aria-pressed={mood===e} onClick={()=>setMood(e)}>{e.name}</button>)}</div>
            <button className="next-step" onClick={()=>jump(2)}>Pick a gesture <Arrow down/></button>
          </div>
        </section>
        <section className="chapter dress" inert={chapter!==2}>
          <div className="words">
            <div className="caption">02 / HAND GESTURE</div>
            <h2>Pick a gesture.</h2>
            <p>Keep your expression and choose what your hands do.</p>
            <div className="picks">{starter['Hand Gesture'].map(e=><button key={e.name} aria-pressed={gesture===e} onClick={()=>setGesture(e)}>{e.name}</button>)}</div>
            <a className="action" href={link}>Create my Itty <Arrow/></a>
          </div>
        </section>
      </div>
      <footer className="world-footer">
        <button onClick={()=>jump((chapter+1)%3)}><Arrow down/>{chapter===2?'Back to top':'Scroll to explore'}</button>
        <div className="progress-track"><div/></div>
      </footer>
    </div>
  </main>;
}
