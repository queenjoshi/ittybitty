import {cleanMaster,cleanFace,cleanArms} from './edge-cleanup.mjs';
import {createSurface,path2d,decodeArt} from './drawing.mjs';
import {positionHat} from './hat-fit';
import {fitCollar} from './garment-fit';
import {drawTealHoodie} from './teal-hoodie';
import {drawSamurai} from './samurai.mjs';
import {drawMeme} from './meme-art';
import {tintLabIrises} from './eye-effects';
import {defaultDress,femaleFace,gestureJacket,withCoat} from './starter';
import {drawStarterEyes} from './starter-preview';
import patterns from './patterns.json';
import expressions from './expressions.json';
import clothing from './clothing.json';
import {paintBody} from './body-colour';
import {drawTrait} from './trait-effects';
import {shadeRearArms} from './expression-artwork';
import {clipSleevelessOutfit} from './clothing-artwork';
import {drawContactShadow} from './contact-shadow';
import {resolveArms,resolveOutfit,fitOutfit} from './pose-outfit.mjs';
function artwork(registry,id,pose) {
  if (!id) return;
  const layer = registry.find(item=>item.id===id)?.poses[pose];
  if (layer?.status!=='approved' || !layer.src) throw Error('Missing layer: '+id);
  return layer;
}

async function load(src) {
  if (!src) return;
  const image=await decodeArt(src);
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
  // Separate the original upper face from each expression's mouth.
  const cuts={EXP006:458,EXP007:466,EXP009:456,EXP011:462,EXP012:469,
    EXP013:464,EXP014:459,EXP015:487,EXP016:456,EXP017:458,
    EXP018:453,EXP019:452,EXP020:431};
  split=cuts[id] ?? split;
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
  if(chosen.female && !chosen['Female Eyes'] && (chosen.Expressions || chosen['Eye Colour'])){
    chosen={...chosen,...femaleFace(chosen.Expressions)};
  }
  const body=chosen['Body Finish'] || chosen['Body Colour'], band=chosen['Eraser Band'];
  const {Expressions}=chosen;
  const faceId=Expressions?.baseExpression ?? Expressions?.id;
  const Mouths=chosen.Mouths ?? Expressions?.defaultMouth;
  const hoodie=chosen.Clothing?.style==='teal-hoodie';
  const dress=defaultDress(chosen);
  const Accessories=dress ? {fittedLayer:dress} : (!hoodie && chosen.Clothing) || chosen.Accessories || {};
  const female=chosen['Female Eyes'];
  const tint=chosen['Eye Colour']?.swatch;
  const Eyes=female || chosen.Eyes || (!Expressions && chosen['Eye Colour'] ? {eyeLayer:'EXP008'} : null);
  const femalePath=item=>item && '/itty/eyes/reference/'+item.id+'-'+pose+'.png';
  const gesture=chosen['Hand Gesture'];
  const gestureId=gesture?.baseExpression ?? gesture?.id;
  const expression=expressions.find(e=>e.id===gestureId);
  const sleeves=chosen.fullSleeve && Accessories.sleeves?.[gestureId];
  const clothingPath=name=>'/itty/clothing/'+pose+'/'+name+'.png';
  const jacket=sleeves
    ? {src:clothingPath('hype-puffer'),hasSleeves:true,arms:{
        backSrc:clothingPath(sleeves.back),
        frontSrc:sleeves.front ? clothingPath(sleeves.front) : null,
        preserveArmFinish:true,shadeFront:false,
      }}
    : chosen.fullSleeve && gestureJacket(Accessories)
    ? resolveOutfit(clothing.find(c=>c.id===Accessories.id).poses,pose,expression,gesture.id) : null;
  if(chosen.fullSleeve && !jacket?.hasSleeves) throw Error('No matching sleeves');
  const arms=gestureId ? resolveArms(artwork(expressions,gestureId,pose),jacket) : null;
  const vest=!jacket && Accessories.fittedLayer
    ? {src:`/itty/clothing/${pose}/${Accessories.fittedLayer}.png`}
    : jacket || artwork(clothing,Accessories.id,pose);
  const pattern=body?.colour ? null : artwork(patterns,body?.pattern,pose);
  const overlay=(Expressions || Mouths) && Eyes?.withMouth || Eyes?.overlay;
  const hairId=!chosen.Memes?.pencilCostume && chosen['Female Hair']?.id;
  const hairPart=part=>load(hairId && '/itty/hair/straight/'+hairId+'-'+part+'.png')
    .then(image=>image && pose!=='straight' ? fitOutfit(image,pose) : image);
  const [base,print,rawBack,rawFront,rawFace,rawGarment,rawEyes,rawOverlay,mouthLayer,brows,hairBack,fringe,skirtBack]=await Promise.all([
    load('/itty/'+pose+'.webp'), load(pattern?.src), load(arms?.backSrc), load(arms?.frontSrc),
    load(Eyes && Mouths ? null : artwork(expressions,faceId,pose)?.src), load(vest?.src),
    load(artwork(expressions,Eyes?.eyeLayer,pose)?.src),
    load(female ? femalePath(female) : overlay && '/itty/eyes/'+pose+'/'+overlay+'.png'),
    load(Mouths?.overlay ? '/itty/mouths/'+pose+'/'+Mouths.overlay+'.png'
      : artwork(expressions,Mouths?.mouthLayer,pose)?.src),
    load(female && femalePath(chosen['Female Brows'])),
    hairPart('back'),hairPart('front'),
    load(dress==='white-flare' ? clothingPath('white-flare-back') : ['CLT069','CLT070','CLT071','CLT072'].includes(Accessories.id) && clothingPath(Accessories.id+'-back')),
  ]);
  const face=tintLabIrises(cleanFace(rawFace,faceId,pose), Eyes || Expressions?.id==='EXP009' ? null : tint);
  const eyeLayer=tintLabIrises(cleanFace(rawEyes),tint);
  const eyewear=female || overlay?.startsWith('wink') || overlay?.startsWith('wild-stare')
    ? tintLabIrises(cleanFace(rawOverlay),tint) : rawOverlay;
  const [rearImage,frontImage,fittedGarment]=[rawBack,rawFront,rawGarment].map(image=>jacket?.fitToPose ? fitOutfit(image,pose) : image);
  const [back,front]=arms?.preserveArmFinish || jacket ? [rearImage,frontImage] : cleanArms(rearImage,frontImage,arms?.shadeFront);
  // Apply the same waist lift to both layers so the folded hem stays joined.
  const lift=gestureId==='EXP003'?42:44;
  function fitTulle(image){
    if(!image || Accessories.id!=='CLT070' || !skirtBack || !['EXP002','EXP003','EXP004','EXP005','EXP021'].includes(gesture?.id))return image;
    const canvas=createSurface();
    const width=canvas.width=image.width;
    const height=canvas.height=image.height;
    const layer=canvas.getContext('2d');
    const waist=800, hem=1220;
    layer.drawImage(image,0,0,width,waist,0,-lift,width,waist);
    layer.drawImage(image,0,waist,width,hem-waist,0,waist-lift,width,hem-waist+lift);
    layer.drawImage(image,0,hem,width,height-hem,0,hem,width,height-hem);
    return canvas;
  }
  const garment=fitTulle(fittedGarment);
  const frame=createSurface();
  frame.width=1122;
  frame.height=1402;
  const ctx=frame.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(base,0,0);
  cleanMaster(ctx);
  paintBody(frame,pose,body?.colour);
  if (body?.colour && body.pattern) drawTrait(frame,pose,body.pattern,true);
  if (body?.finish) drawTrait(frame,pose,body.finish,true);
  const eraser=chosen['Eraser Colour'];
  if (eraser?.finish) drawTrait(frame,pose,eraser.finish,false);
  if (band?.finish) drawTrait(frame,pose,band.finish,false);
  if (print) {
    ctx.save();
    ctx.globalCompositeOperation='source-atop';
    ctx.drawImage(print,0,0);
    ctx.restore();
  }
  if(chosen['Body Pattern']) drawTrait(frame,pose,chosen['Body Pattern'].id,true);
  const hat=chosen.Headwear?.id;
  if(hat) positionHat(ctx,pose,hat,faceId);
  const hands=arms?.shadeFront ? shadeRearArms(ctx,front,pose,true,body?.id) : front;
  if (back) {
    const rear=arms.preserveArmFinish ? back : shadeRearArms(ctx,back,pose,false,body?.id);
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(rear,0,0);
    ctx.restore();
  }
  ctx.save();
  if(garment && !dress && !chosen.female)fitCollar(ctx,pose,garment,face,mouthLayer,!!Accessories.fittedLayer);
  if (face || eyeLayer) {
    ctx.save();
    ctx.globalCompositeOperation='source-atop';
    if (face && !Eyes && !Mouths) ctx.drawImage(face,0,0);
    else if (face) drawFacePart(ctx,face,pose,faceId,!!Mouths);
    if (eyeLayer) drawFacePart(ctx,eyeLayer,pose,Eyes.eyeLayer,true);
    ctx.restore();
  }
  ctx.save();
  if(female && Expressions && !Mouths){
    // Keep the lash line clear of the expression mouth along the barrel.
    const lift=({EXP001:10,EXP005:28,EXP006:6,EXP015:0,EXP017:28,EXP020:30})[Expressions.id] ?? 26;
    ctx.translate(Math.round(lift*(pose==='left'?-.16:pose==='right'?.16:0)),-lift);
  }
  if (eyewear) ctx.drawImage(eyewear,0,0);
  else if (Eyes && !eyeLayer) drawStarterEyes(frame,pose,Eyes);
  if (brows) ctx.drawImage(brows,0,0);
  ctx.restore();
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
  ctx.restore();
  if (hoodie && !chosen.female && !garment && !chosen.Memes?.pencilCostume)
    drawTealHoodie(ctx,pose);
  if(skirtBack){
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(fitTulle(skirtBack),0,0);
    ctx.restore();
  }
  if(hairBack){
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(hairBack,0,0);
    ctx.restore();
  }
  if (garment) {
    ctx.save();
    if(!jacket && !Accessories.fittedLayer) clipSleevelessOutfit(ctx,pose,false);
    drawContactShadow(ctx,garment,0,0,9,.23);
    ctx.drawImage(garment,0,0);
    ctx.restore();
  }

  if(chosen.Memes?.pencilCostume) await drawSamurai(ctx,pose,chosen.samuraiParts,load);
  if(fringe && back){
    // Raised hands can live in the rear arm pass. Exclude only its visible
    // pixels from the fringe so hidden shoulder anchors stay behind the body.
    const mask=createSurface();
    mask.width=frame.width;
    mask.height=frame.height;
    const layer=mask.getContext('2d');
    layer.drawImage(back,0,0);
    layer.globalCompositeOperation='destination-out';
    layer.drawImage(base,0,0);
    if(hairId==='caramel-bob' && gestureId==='EXP002' && !jacket){
      // Continue the diagonal of each raised arm across the barrel edge.
      // The curls turn inward here, so a vertical cut leaves square ends.
      const shift={left:-22,straight:0,right:23}[pose];
      layer.save();
      layer.globalCompositeOperation='source-over';
      const lift=pose==='straight' ? 0 : 11;
      layer.translate(shift,-lift);
      layer.clip(path2d('M380 502 L440 502 Q453 524 483 531 L516 531 V590 H380 Z M745 502 L687 502 Q671 524 644 531 L604 531 V590 H745 Z'));
      layer.drawImage(back,-shift,lift);
      layer.drawImage(base,-shift,lift);
      layer.restore();
    }
    layer.globalCompositeOperation='source-out';
    layer.drawImage(fringe,0,0);
    ctx.drawImage(mask,0,0);
  }else if(fringe)ctx.drawImage(fringe,0,0);
  if(hat) positionHat(ctx,pose,hat,faceId,await load('/itty/headwear/ref-'+hat+'.png'));
  if (hands) ctx.drawImage(hands,0,0);
  if(chosen.Memes && !chosen.Memes.pencilCostume) drawMeme(ctx,chosen.Memes.id,pose);
  return frame;
}

