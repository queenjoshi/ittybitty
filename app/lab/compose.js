import {withCoat} from './starter';
import {drawStarterEyes} from './starter-preview';
import patterns from './patterns.json';
import expressions from './expressions.json';
import clothing from './clothing.json';
import {paintBody} from './body-colour';
import {drawTrait} from './trait-effects';
import {shadeRearArms} from './expression-artwork';
import {clipSleevelessOutfit} from './clothing-artwork';
import {drawContactShadow} from './contact-shadow';
import {resolveOutfit,fitOutfit} from './pose-outfit.mjs';
function artwork(registry,id,pose) {
  if (!id) return;
  const layer = registry.find(item=>item.id===id)?.poses[pose];
  if (layer?.status!=='approved' || !layer.src) throw Error('Missing layer: '+id);
  return layer;
}

async function load(src) {
  if (!src) return;
  const image = new Image();
  image.src=src;
  await image.decode();
  if (src!=='/itty/logo.webp' && (image.naturalWidth!==1122 || image.naturalHeight!==1402))
    throw Error('Incompatible canvas: '+src);
  return image;
}

// Split approved faces in the transparent gap between the eyes and mouth.
// Path coordinates refer to the original 1122 x 1402 pose canvases.
function drawFacePart(ctx,image,pose,id,upper) {
  const [x,y,slope]=id==="EXP001" && pose!=="straight"
    ? (pose==="left" ? [517,473,-.1763] : [604,473,.1763])
    : pose==='left'?[510,461,-.14]:pose==='right'?[620,461,.14]:[561,461,0];
  let split=y;
  if(id==='EXP008') split=pose==='left'?457:pose==='right'?461:456;
  if(id==='EXP010') split=pose==='left'?458:pose==='right'?460:457;
  if(id==='EXP004') split=468;
  if(id==="EXP001") split=473;
  if(id==="EXP002") split=pose==="right"?464:pose==="left"?462:461;
  if(id==="EXP003") split=pose==="right"?458:pose==="left"?457:455;
  if(id==="EXP005") split=454;
  const edge=upper?0:600;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x-140,split-140*slope);
  ctx.lineTo(x+140,split+140*slope);
  ctx.lineTo(x+140,edge);
  ctx.lineTo(x-140,edge);
  ctx.clip();
  ctx.drawImage(image,0,0);
  ctx.restore();
}

export async function composeStarterFrame(pose,chosen) {
  chosen=withCoat(chosen);
  const body=chosen['Body Finish'], band=chosen['Eraser Band'];
  const {Expressions, Eyes, Mouths, Accessories}=chosen;
  const expression=expressions.find(e=>e.id===Expressions?.id);
  const sleeves=chosen.fullSleeve && Accessories.sleeves?.[Expressions?.id];
  const clothingPath=name=>'/itty/clothing/'+pose+'/'+name+'.png';
  const jacket=sleeves
    ? {src:clothingPath('hype-puffer'),hasSleeves:true,arms:{
        backSrc:clothingPath(sleeves.back),
        frontSrc:sleeves.front ? clothingPath(sleeves.front) : null,
        preserveArmFinish:true,shadeFront:false,
      }}
    : chosen.fullSleeve && Accessories.id==='CLT004'
    ? resolveOutfit(clothing.find(c=>c.id==='CLT004').poses,pose,expression) : null;
  if(chosen.fullSleeve && !jacket?.hasSleeves) throw Error('No matching sleeves');
  const arms=expression ? {...artwork(expressions,Expressions.id,pose),...jacket?.arms} : null;
  const vest=!jacket && Accessories.fittedLayer
    ? {src:`/itty/clothing/${pose}/${Accessories.fittedLayer}.png`}
    : jacket || artwork(clothing,Accessories.id,pose);
  const pattern=body?.colour ? null : artwork(patterns,body?.pattern,pose);
  const overlay=(Expressions || Mouths) && Eyes?.withMouth || Eyes?.overlay;
  const [base,print,rawBack,rawFront,face,rawGarment,eyeLayer,eyewear,mouthLayer]=await Promise.all([
    load('/itty/'+pose+'.webp'), load(pattern?.src), load(arms?.backSrc), load(arms?.frontSrc),
    load(Eyes && Mouths ? null : arms?.src), load(vest?.src),
    load(artwork(expressions,Eyes?.eyeLayer,pose)?.src),
    load(overlay && '/itty/eyes/'+pose+'/'+overlay+'.png'),
    load(Mouths?.overlay ? '/itty/mouths/'+pose+'/'+Mouths.overlay+'.png'
      : artwork(expressions,Mouths?.mouthLayer,pose)?.src),
  ]);
  const [back,front,garment]=[rawBack,rawFront,rawGarment].map(image=>jacket?.fitToPose ? fitOutfit(image,pose) : image);
  const frame=document.createElement('canvas');
  frame.width=1122;
  frame.height=1402;
  const ctx=frame.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(base,0,0);
  paintBody(frame,pose,body?.colour);
  if (body?.colour && body.pattern) drawTrait(frame,pose,body.pattern,true);
  if (body?.finish) drawTrait(frame,pose,body.finish,true);
  if (band?.finish) drawTrait(frame,pose,band.finish,false);
  if (print) {
    ctx.save();
    ctx.globalCompositeOperation='source-atop';
    ctx.drawImage(print,0,0);
    ctx.restore();
  }
  const hands=arms?.shadeFront ? shadeRearArms(ctx,front,pose,true,body?.id) : front;
  if (back) {
    const rear=arms.preserveArmFinish ? back : shadeRearArms(ctx,back,pose,false,body?.id);
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(rear,0,0);
    ctx.restore();
  }
  if (face || eyeLayer) {
    ctx.save();
    ctx.globalCompositeOperation='source-atop';
    if (face && !Eyes && !Mouths) ctx.drawImage(face,0,0);
    else if (face) drawFacePart(ctx,face,pose,Expressions.id,!!Mouths);
    if (eyeLayer) drawFacePart(ctx,eyeLayer,pose,Eyes.eyeLayer,true);
    ctx.restore();
  }
  if (eyewear) ctx.drawImage(eyewear,0,0);
  else if (Eyes && !eyeLayer) drawStarterEyes(frame,pose,Eyes);
  if (mouthLayer) {
    ctx.save();
    if (Mouths.overlay==="bubble-gum") drawContactShadow(ctx,mouthLayer,0,4,12,.36);
    if (Mouths.mouthLayer) {
      // Reuse just the approved smirk, widening it around the pose's mouth centre.
      const x={left:534,straight:571,right:605}[pose];
      ctx.translate(x,492);
      ctx.scale(1.2,1.2);
      ctx.translate(-x,-479);
      drawFacePart(ctx,mouthLayer,pose,Mouths.mouthLayer,false);
    } else ctx.drawImage(mouthLayer,0,0);
    ctx.restore();
  } else if (Mouths) drawTrait(frame,pose,Mouths.id);
  if (garment) {
    ctx.save();
    if(!jacket && !Accessories.fittedLayer) clipSleevelessOutfit(ctx,pose,false);
    drawContactShadow(ctx,garment,0,0,9,.23);
    ctx.drawImage(garment,0,0);
    ctx.restore();
  }

  if (hands) ctx.drawImage(hands,0,0);
  return frame;
}

