import {applySamurai} from '../lab/samurai.mjs';
import {compatibleClothing,femaleFace,freeLayers,starter,supportsSleeves,withCoat} from '../lab/starter.js';
import {packFor,isJacketPack,requiredPacks} from './ledger.mjs';
export function encodeLook(pose,chosen,bg,pack){
  chosen=compatibleClothing(chosen);
  const traits={};
  for(const [category,items] of Object.entries(freeLayers)){
    if(items.includes(chosen[category]))traits[category]=chosen[category].name;
  }
  const extras=requiredPacks(pack,chosen).slice(pack?1:0);
  // Keep the original field on disk so saved denim looks remain compatible.
  const denimPacks=Object.fromEntries(extras.map(id=>[packFor(id).category,id]));
  return {...(extras.length?{denimPacks}:{}),pose,bg,traits,female:!!chosen.female,version:2,pack:pack||null};
}
export function decodeFreeLook(look){
  const chosen={female:look?.female ?? !!look?.traits?.['Female Eyes']};
  for(const [category,items] of Object.entries(freeLayers)){
    const item=items.find(i=>i.name===look?.traits?.[category]);
    if(item)chosen[category]=item;
  }
  if((isJacketPack(look?.pack) || chosen.Clothing) && look.denimPacks)chosen.jacketPacks={...look.denimPacks};
  if(!look?.version && chosen.Expressions) chosen['Hand Gesture']=chosen.Expressions;
  return compatibleClothing(chosen);
}
export function decodeLook(look){
  if(look?.version===2) return decodeFreeLook(look);
  const chosen={Accessories:starter.Accessories[0],'Motion Effects':starter['Motion Effects'][0]};
  for(const [category,items] of Object.entries(starter)){
    // Older looks stored rubber colours alongside metal bands.
    const name=look?.traits?.[category] ?? (category==='Eraser Colour' ? look?.traits?.['Eraser Band'] : undefined);
    const item=items.find(i=>(i.name===name || (i.legacyName && i.legacyName===name))&&!i.preview);
    if(item)chosen[category]=item;
  }
  chosen.fullSleeve=!!(look?.fullSleeve&&supportsSleeves(chosen.Accessories,chosen.Expressions));
  const legacy=withCoat(chosen);
  return {...legacy,'Hand Gesture':legacy.Expressions};
}
export function dressed(chosen,pack){
  chosen=compatibleClothing(chosen);
  const item=packFor(pack);
  if(freeLayers.Clothing.includes(chosen.Clothing)){
    chosen={...chosen};
    for(const id of requiredPacks(pack,chosen).slice(pack?1:0)){
      const extra=packFor(id);
      chosen[extra.category]=extra.layer;
    }
  }
  if(!item)return withCoat(chosen);
  const {category,layer}=item;
  if(!category)return withCoat({...chosen,'Body Finish':{name:item.name,pattern:item.id}});
  const next={...chosen,[category]:layer};
  if(category==='Headwear'){
    next.Expressions ??= starter.Expressions.find(e=>e.id==='EXP019');
    next['Hand Gesture'] ??= next.Expressions;
  }
  if(layer.pencilCostume)return applySamurai(next);
  if(category==='Memes'){
    next.Expressions=starter.Expressions.find(e=>e.name===layer.face);
    next['Hand Gesture']=starter.Expressions.find(e=>e.name===layer.hands);
    if(!next['Body Finish'] && !next['Body Colour']){
      next['Body Colour']=starter['Body Colour'].find(c=>c.name===layer.colour);
    }
  }
  if(category==='Eyes') next.female=false;
  if(category==='Clothing' && !isJacketPack(pack)){
    next.female=false;
    next['Hand Gesture'] ??= freeLayers['Hand Gesture'][1];
  }
  if(category==='Female Eyes' || category==='Female Brows'){
    Object.assign(next,femaleFace(chosen.Expressions),{female:true,[category]:layer});
  }
  if(isJacketPack(pack)){
    if(category==='Accessories')delete next.Clothing;
    else delete next.Accessories;
    for(const id of requiredPacks(pack,chosen).slice(pack?1:0)){
      const extra=packFor(id);
      next[extra.category]=extra.layer;
    }
    return withCoat(next);
  }
  if(category==='Accessories'){
    const gesture=chosen['Hand Gesture'];
    if(!gesture || (layer.sleeves && !layer.sleeves[gesture.id])){
      next['Hand Gesture']=freeLayers['Hand Gesture'][1];
    }
  }
  return freeLayers.Clothing.includes(next.Clothing) ? withCoat(next) : compatibleClothing(next);
}
