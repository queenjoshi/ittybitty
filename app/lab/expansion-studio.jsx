'use client';
import {useState,useRef,useEffect} from 'react';
import baseLayers from './layers.json';
import materials from './materials.json';
import patterns from './patterns.json';
import erasers from './erasers.json';
import bands from './bands.json';
import eyes from './eyes.json';
import eyebrows from './eyebrows.json';
import mouths from './mouths.json';
import expressions from './expressions.json';
import gloves from './gloves.json';
import hair from './hair.json';
import facialHair from './facial-hair.json';
import clothing from './clothing.json';
import headwear from './headwear.json';
import eyewear from './eyewear.json';
import jewellery from './jewellery.json';
import accessories from './accessories.json';
import backgrounds from './backgrounds.json';
import effects from './effects.json';
import motion from './motion.json';
import hairColours from './hair-colours.json';
import {paintBody} from './body-colour';
import {drawContactShadow} from './contact-shadow';
import {drawTrait} from './trait-effects';
import {drawEyes, drawSuppliedEyes} from './eye-effects';
import {drawMatchingEyebrows, drawSelectedBrows} from './eyebrow-effects';
import {drawSuppliedMouth} from './mouth-effects';
import {drawAlignedFace} from './face-alignment';
import {drawSuppliedHair, recolourHair} from './hair-effects';
import {drawSuppliedExpression, shadeRearArms, colourGloves} from './expression-artwork';
import {clipSleevelessOutfit, drawSuppliedClothing} from './clothing-artwork';
import {resolveOutfit, fitOutfit} from './pose-outfit.mjs';
import './lab.css';

const catalogs = new Map([
  ['Body material', materials],
  ['3D pattern', patterns],
  ['Eraser', erasers],
  ['Band', bands],
  ['Eyes', eyes],
  ['Eyebrows', eyebrows],
  ['Mouth', mouths],
  ['Expression', expressions],
  ['Hair', hair],
  ['Facial hair', facialHair],
  ['Clothing', clothing.filter(item=>['CLT004','CLT008'].includes(item.id))],
  ['Headwear', headwear],
  ['Eyewear', eyewear],
  ['Jewellery', jewellery],
  ['Accessories', accessories],
]);

const layers = [
  ...baseLayers,
  ...Array.from(catalogs, ([category, entries]) =>
    entries.flatMap(entry =>
      Object.entries(entry.poses)
        .filter(([, artwork]) => isRenderable(artwork))
        .map(([pose, artwork]) => ({
          id: entry.id,
          name: entry.name,
          pose,
          category,
          src: artwork.src,
          backSrc: artwork.backSrc,
          frontSrc: artwork.frontSrc,
          shadeFront: artwork.shadeFront,
          preserveArmFinish: artwork.preserveArmFinish,
          face: artwork.face,
          clip: artwork.clip,
          adaptedFrom: artwork.adaptedFrom,
          hasSleeves: artwork.hasSleeves,
          hideEraserTo: artwork.hideEraserTo,
          procedural: artwork.status === 'procedural',
        }))
    )
  ).flat(),
];

function isRenderable(artwork) {
  return artwork.status === 'procedural' || (artwork.status === 'adapted' && !!artwork.src && !!artwork.clip) || (artwork.status === 'preview' && !!(artwork.css || artwork.backSrc)) || (artwork.status === 'approved' && !!(artwork.src || artwork.backSrc || artwork.frontSrc));
}

function usesBase(artwork) {
  return artwork?.status === 'original' || artwork?.status === 'default' || artwork?.status === 'none';
}

function CatalogChoices({ entries, pose, selected, onSelect, variantId, resolveArtwork }) {
  const isGloveCatalog = entries === gloves;
  const isBrowCatalog = entries === eyebrows;
  const artworkFor = entry => {
    if (resolveArtwork) return resolveArtwork(entry);
    if (entry.id === 'EFX001' || entry.id === 'MOT001') return {status: 'none'};
    if (entry.variants) return entry.variants[variantId]?.[pose];
    return entry.poses ? entry.poses[pose] : entry;
  };
  const groups = [...new Set(entries.map(entry => entry.group))];
  return (
    <div className="choices">
      {isBrowCatalog && (
        <button aria-pressed={selected == null} className={selected == null ? 'on' : ''}
          onClick={() => onSelect(null)}>
          Match eyes
        </button>
      )}
      {!isGloveCatalog && !entries.some(entry => usesBase(artworkFor(entry))) && (
        <button aria-pressed={isBrowCatalog ? selected === 'none' : !selected}
          className={(isBrowCatalog ? selected === 'none' : !selected) ? 'on' : ''}
          onClick={() => onSelect(isBrowCatalog ? 'none' : null)}>
          {entries === backgrounds ? 'Studio background' : 'None'}
        </button>
      )}
      {groups.map(group => (
        <section className="catalog-group" key={group ?? "ungrouped"}>
          {group && <h3>{group}</h3>}
          {entries.filter(entry => entry.group === group).map(entry => {
            const artwork = artworkFor(entry);
            const original = usesBase(artwork);
            const enabled = !!artwork && (original || isRenderable(artwork));
            const active = enabled && (original ? !selected : entry.id === selected);

            return (
              <button
                key={entry.id}
                disabled={!enabled}
                aria-pressed={active}
                className={active ? 'on' : ''}
                onClick={() => onSelect(original ? null : entry.id)}
              >
                {entry.name}
                {entry.gesture && <small>{entry.gesture}</small>}
                {!enabled && entry.id !== 'GLV001' && <small>Pending artwork</small>}
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}

const irisColours = [
  ['Ocean Blue', '#2589c3'], ['Emerald Green', '#189b63'],
  ['Chocolate Brown', '#86502c'], ['Hazel', '#aa8a43'],
  ['Amber', '#e19026'], ['Ice Blue', '#83ddec'],
  ['Grey', '#909ba6'], ['Violet', '#9b61d8'],
];

function EyeColourChoices({ colour, onChange }) {
  return (
    <div className="eye-colours">
      <h3>Eye colour</h3>
      <div className="choices">
        <button aria-pressed={!colour} className={!colour ? 'on' : ''} onClick={() => onChange(null)}>
          Preset colour
        </button>
        {irisColours.map(([name, value]) => (
          <button key={value} aria-pressed={colour === value} className={colour === value ? 'on' : ''}
            onClick={() => onChange(value)}>
            <span className="iris-swatch" style={{background: value}} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <label>Custom iris colour <input type="color" value={colour ?? '#238d92'}
        onChange={event => onChange(event.target.value)} /></label>
    </div>
  );
}

const expressionParts = new Set(['Eyes', 'Eyebrows', 'Mouth', 'Hands']);
const layerOrder=['Body colour','Body material','3D pattern','HOJ pattern','Eraser','Band','Expression','Eyes','Eyebrows','Mouth','Hands','Gloves','Hair','Hair colour','Facial hair','Clothing','Headwear','Eyewear','Jewellery','Accessories','Background','Effects','Motion'];
// The trait library order is independent of the canvas compositing order.
const categories = layerOrder.filter(category => category !== 'Expression').flatMap(category =>
  category === 'Clothing' ? [category, 'Expression'] : [category]
);
export default function Lab(){const [pose,P]=useState('straight'),[tab,T]=useState('Body colour'),[selected,S]=useState({}),[bg,B]=useState('#20152e'),[error,E]=useState('');const canvas=useRef(null);const available=layers.filter(x=>x.pose===pose&&x.category===tab);const selectedExpression = layers.find(layer =>
  layer.pose === pose && layer.category === 'Expression' && layer.id === selected.Expression
);
const garmentVariant = resolveOutfit(
  clothing.find(item => item.id === selected.Clothing)?.poses,
  pose, expressions.find(item => item.id === selectedExpression?.id)
);
const expressionLayer = garmentVariant?.arms
  ? {...selectedExpression, ...garmentVariant.arms}
  : selectedExpression;
const hasExpression = !!expressionLayer;
const glove = gloves.find(entry => entry.id === selected.Gloves);
const gloveLayer = expressionLayer?.frontSrc && glove?.palette.length
  ? { ...glove, category: 'Gloves' }
  : null;
const hairLayer = layers.find(layer =>
  layer.pose === pose && layer.category === 'Hair' && layer.id === selected.Hair
);
const hairColour = hairColours.find(entry => entry.id === selected['Hair colour']);
const colouredHair = hairLayer && hairColour
  ? { ...hairLayer, name: `${hairLayer.name} · ${hairColour.name}`, palette: hairColour.palette }
  : hairLayer;
const active = layerOrder
  .filter(category => !hasExpression || expressionLayer.face || !expressionParts.has(category))
  .map(category => {
    if (category === 'Expression') return expressionLayer;
    if (category === 'Gloves') return gloveLayer;
    if (category === 'Hair') return colouredHair;
    const selectedLayer = layers.find(layer =>
      layer.pose === pose && layer.category === category && layer.id === (Object.hasOwn(selected, category) ? selected[category] : expressionLayer?.face?.[category]));
    // Keep both selections independent. Only the rendered garment changes.
    const variant = category === 'Clothing' && selectedLayer && garmentVariant;
    return variant ? {...selectedLayer, ...variant} : selectedLayer;
  })
  .filter(Boolean);
const background = backgrounds.find(entry =>
  entry.id === selected.Background && entry.status === 'approved' && entry.src
);
const backgroundSource = background?.src;
const motionPreview = motion.find(entry => entry.id === selected.Motion && entry.status === 'preview');
const effect = effects.find(entry => entry.id === selected.Effects);
const effectArtwork = effect?.poses[pose];
const effectBackSource = effectArtwork?.status === 'approved' ? effectArtwork.backSrc : null;
const effectFrontSource = effectArtwork?.status === 'approved' ? effectArtwork.frontSrc || effectArtwork.src : null;
const colour = active.find(layer => layer.category === 'Body colour')?.id;
const eyeLayer = active.find(layer => layer.category === 'Eyes');
const irisColour = eyeLayer || hasExpression ? selected.irisColour : null;
const matchEyebrows = !!eyeLayer && selected.Eyebrows == null;
const overlayKey = JSON.stringify(active.filter(layer => layer.category !== 'Body colour'));

useEffect(() => {
  let cancelled = false;
  const load = src => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

  async function render() {
    try {
      const overlays = JSON.parse(overlayKey);
      const needsLogo = overlays.some(({id, procedural}) =>
        procedural && (id === 'PAT002' || id === 'PAT004' || id === 'BND016'));
      const [base, logo, backdrop, effectBack, effectFront, rawBack, rawFront, ...images] = await Promise.all([
        load('/itty/' + pose + '.webp'),
        needsLogo ? load('/itty/logo.webp') : null,
        backgroundSource ? load(backgroundSource) : null,
        effectBackSource ? load(effectBackSource) : null,
        effectFrontSource ? load(effectFrontSource) : null,
        expressionLayer?.backSrc ? load(expressionLayer.backSrc) : null,
        expressionLayer?.frontSrc ? load(expressionLayer.frontSrc) : null,
        ...overlays.map(layer => layer.src && !layer.procedural ? load(layer.src) : null),
      ]);
      if (cancelled) return;
      const fit = overlays.some(layer => layer.fitToPose);
      const armsBack = fit ? fitOutfit(rawBack, pose) : rawBack;
      const armsFront = fit ? fitOutfit(rawFront, pose) : rawFront;
      const preview = canvas.current;
      const context = preview.getContext('2d', {willReadFrequently: true});
      context.clearRect(0, 0, preview.width, preview.height);
      context.drawImage(base, 0, 0, preview.width, preview.height);
      paintBody(preview, pose, colour);
      let foregroundArms = armsFront;
      const glovePalette = overlays.find(layer => layer.category === 'Gloves')?.palette;
      overlays.forEach((layer, index) => {
        const image = layer.fitToPose ? fitOutfit(images[index], pose) : images[index];
        if (layer.backSrc || layer.frontSrc) {
          if (layer.shadeFront && armsFront) foregroundArms = shadeRearArms(context, armsFront, pose, true);
          if (glovePalette && foregroundArms) {
            foregroundArms = colourGloves(armsFront, foregroundArms, glovePalette, layer.id === 'EXP004');
          }
          if (armsBack) {
            const shadedArms = layer.preserveArmFinish ? armsBack : shadeRearArms(context, armsBack, pose);
            context.save();
            context.globalCompositeOperation = 'destination-over';
            context.drawImage(shadedArms, 0, 0);
            context.restore();
          }
          if (image) {
            context.save();
            context.globalCompositeOperation = 'source-atop';
            context.drawImage(image, 0, 0);
            context.restore();
          }
          return;
        }
        if (layer.category === 'Eyebrows') {
          const eyes = overlays.find(item => item.category === 'Eyes');
          if (layer.adaptedFrom || eyes?.adaptedFrom) {
            drawAlignedFace(preview, pose, aligned => {
              drawSelectedBrows(aligned, 'straight', layer, image, eyes?.id);
            });
          } else {
            drawSelectedBrows(preview, pose, layer, image, eyes?.id);
          }
          return;
        }
        if (layer.adaptedFrom && layer.clip) {
          drawAlignedFace(preview, pose, (aligned, alignedContext) => {
            if (layer.category === 'Eyes') {
              drawSuppliedEyes(alignedContext, image, layer.clip, irisColour);
              if (matchEyebrows) drawMatchingEyebrows(aligned, layer.adaptedFrom, layer.id, image);
            }
            if (layer.category === 'Mouth') drawSuppliedMouth(alignedContext, image, layer.clip);
          });
          return;
        }

        if (layer.procedural && layer.category === 'Eyes') {
          drawEyes(preview, pose, Number(layer.id.slice(3)) - 1, irisColour);
        } else if (layer.procedural) drawTrait(preview, pose, layer.id, !!colour, logo);
        else if (layer.clip && layer.category === 'Eyes') drawSuppliedEyes(context, image, layer.clip, irisColour);
        else if (layer.clip && layer.category === 'Mouth') drawSuppliedMouth(context, image, layer.clip);
        else if (layer.category === 'Hair') {
          if (layer.clip) drawSuppliedHair(context, image, layer.clip, layer.palette);
          else {
            const hairImage = layer.palette ? recolourHair(image, layer.palette) : image;
            drawContactShadow(context, hairImage, 0, 0, 5, .17);
            context.drawImage(hairImage, 0, 0, preview.width, preview.height);
          }
        }
        else if (layer.clip && layer.category === 'Expression') {
          drawSuppliedExpression(preview, image, layer.clip, irisColour);
        } else if (layer.category === '3D pattern' || layer.category === 'HOJ pattern') {
          context.save();
          context.globalCompositeOperation = 'source-atop';
          context.drawImage(image, 0, 0);
          context.restore();
        } else if (layer.category === 'Gloves') {
          // Glove colour is applied in the foreground arm pass.
          return;
        } else if (layer.category === 'Clothing') {
          context.save();
          if (layer.id !== 'CLT008' && !layer.hasSleeves && layer.adaptedFrom !== 'straight') {
            clipSleevelessOutfit(context, pose, layer.id === 'CLT047');
          }
          if (layer.clip) drawSuppliedClothing(context, image, layer.clip);
          else {
            drawContactShadow(context, image, 0, 0, 9, .23);
            context.drawImage(image, 0, 0, preview.width, preview.height);
          }
          context.restore();
        } else {
          // The rounded knit crown replaces the wider eraser silhouette.
          if (layer.hideEraserTo) {
            const center = {left: 450, straight: 562, right: 674}[pose];
            context.clearRect(center - 142, 0, 284, layer.hideEraserTo);
          }
          if (['Facial hair', 'Headwear', 'Eyewear', 'Jewellery', 'Accessories'].includes(layer.category)) {
            drawContactShadow(context, image, 0, 0, 6, .18);
          }
          context.drawImage(image, 0, 0, preview.width, preview.height);
        }

        if (matchEyebrows && layer.category === 'Eyes') {
          drawMatchingEyebrows(preview, pose, layer.id, image);
        }
      });
      if (foregroundArms) context.drawImage(foregroundArms, 0, 0);
      if (effectFront) context.drawImage(effectFront, 0, 0, preview.width, preview.height);
      if (effectBack || backdrop) {
        context.save();
        context.globalCompositeOperation = 'destination-over';
        if (effectBack) context.drawImage(effectBack, 0, 0, preview.width, preview.height);
        if (backdrop) context.drawImage(backdrop, 0, 0, preview.width, preview.height);
        context.restore();
      }
      E('');
    } catch {
      if (!cancelled) E('Could not load a layer.');
    }
  }

  render();
  return () => { cancelled = true; };
}, [pose, colour, overlayKey, backgroundSource, effectBackSource, effectFrontSource, irisColour, matchEyebrows]);

function selectTrait(id) {
  S(current => {
    const next = {...current, [tab]: id};
    if (tab === 'Hair' && id !== current.Hair) next['Hair colour'] = null;
    return next;
  });
}

function download(){let c=document.createElement('canvas');c.width=1122;c.height=1402;let ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(canvas.current,0,0);let a=document.createElement('a');a.download='itty.png';a.href=c.toDataURL();a.click()}return <main className="ittylab"><header><img src="/itty/logo.webp" alt="HOJ"/><div><small>THE HOUSE OF JOSHI</small><h1>ITTY LAB</h1></div><span>COMMUNITY EDITION · MALE</span></header><section className="labgrid"><aside className="trait-panel" aria-label="Trait library" tabIndex={0}><small>01 / MASTER BODY</small><h2>Choose your pose</h2><div className="poses">{['left','straight','right'].map(p=><button className={p===pose?'on':''} key={p} onClick={()=>P(p)}>{p}</button>)}</div><small>02 / TRAIT LIBRARY</small><nav>{categories.map(c=><button key={c} className={tab===c?'on':''} onClick={()=>T(c)}>{c}<span>{c === 'Motion' ? motion.length : c === 'Effects' ? effects.length : c === 'Background' ? backgrounds.length : c === 'Gloves' ? gloves.length : c === 'Hair colour' ? hairColours.length : catalogs.get(c)?.length ?? layers.filter(x=>x.pose===pose&&x.category===c).length}</span></button>)}</nav></aside><article className="preview-panel" aria-label="Live preview"><div className="stage" style={{background:bg}}><span>LIVE PREVIEW · #0001</span><canvas className={motionPreview?.css ? `itty-motion-${motionPreview.css}` : undefined} ref={canvas} width={1122} height={1402}/></div><div className="actions"><button onClick={()=>S({})}>Reset</button><button onClick={()=>S(s=>({...s,'Body colour':available.length&&tab==='Body colour'?available[Math.floor(Math.random()*available.length)].id:layers.filter(x=>x.pose===pose&&x.category==='Body colour')[Math.floor(Math.random()*13)].id}))}>Random colour</button><button className="gold" disabled={!!error} onClick={download}>Export PNG</button></div>{error&&<p>{error}</p>}</article><aside className="layer-panel" aria-label="Customise layers" tabIndex={0}><small>03 / CUSTOMISE</small><h2>{tab}</h2>{tab === 'Eyes' && <EyeColourChoices colour={selected.irisColour} onChange={value => S(s => ({...s, irisColour: value}))} />}{hasExpression && !expressionLayer.face && (tab === 'Expression' || expressionParts.has(tab)) && <p>Choose None under Expression to show your individual face and hand choices.</p>}{tab === 'Motion' ? (
  <CatalogChoices entries={motion} pose={pose} selected={motionPreview?.id} onSelect={id => S(s => ({...s, Motion: id}))} />
) : tab === 'Effects' ? (
  <CatalogChoices entries={effects} pose={pose} selected={effectBackSource || effectFrontSource ? effect.id : null} onSelect={id => S(s => ({...s, Effects: id}))} />
) : tab === 'Background' ? (
  <CatalogChoices entries={backgrounds} pose={pose} selected={background?.id} onSelect={id => S(s => ({...s, Background: id}))} />
) : tab === 'Gloves' ? (
  <>
    {!hasExpression && <p>Choose an expression to change glove colour.</p>}
    <CatalogChoices entries={gloves} pose={pose} resolveArtwork={entry => expressionLayer?.frontSrc && {
      status: entry.palette.length ? 'procedural' : 'default'
    }} selected={gloveLayer?.id} onSelect={id => S(s => ({...s, Gloves: id}))} />
  </>
) : tab === 'Hair colour' ? (
  <>
    {!hairLayer && <p>Choose a hairstyle with artwork to apply a hair colour.</p>}
    <CatalogChoices entries={hairColours} pose={pose} resolveArtwork={() => hairLayer ? {status: 'procedural'} : undefined} selected={colouredHair?.palette ? hairColour.id : null} onSelect={id => S(s => ({...s, 'Hair colour': id}))} />
  </>
) : catalogs.has(tab) ? (
  <CatalogChoices entries={catalogs.get(tab)} pose={pose} selected={selected[tab]} onSelect={selectTrait} />
) : <div className="choices"><button className={!selected[tab]?'on':''} onClick={()=>S(s=>({...s,[tab]:null}))}>Original / None</button>{available.map(x=><button key={x.id} className={selected[tab]===x.id?'on':''} onClick={()=>S(s=>({...s,[tab]:x.id}))}>{x.name}</button>)}</div>}{tab !== 'Motion' && tab !== 'Effects' && tab !== 'Background' && tab !== 'Hair colour' && tab !== 'Gloves' && !catalogs.has(tab) && !available.length&&<p>Awaiting approved transparent layers.</p>}<h2>Studio background</h2><input type="color" value={bg} onChange={e=>{B(e.target.value); S(s=>({...s,Background:null}));}}/><h2>Selected DNA</h2><p>Male · {pose}</p>{background && <p>Background: {background.name}</p>}{(effectBackSource || effectFrontSource) && <p>Effects: {effect.name}</p>}{motionPreview && <p>Motion: {motionPreview.name} (preview only)</p>}{matchEyebrows && <p>Eyebrows: Match eyes</p>}{active.map(x=><p key={x.category}>{x.category}: {x.name}</p>)}<small>Original base geometry is preserved. King and Queen are not selectable.</small></aside></section></main>}
