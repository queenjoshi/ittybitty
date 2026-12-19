import {canDress,costumeParts,selectedParts,applySamurai} from '../lab/samurai.mjs';
import {femaleFace,freeLayers,starter,supportsSleeves,withCoat} from '../lab/starter';
import {packFor,dressFor} from './ledger.mjs';
export function equippedDress(chosen,pack){
  if(!canDress(pack)||pack===chosen.outfitPack)return;
  const parts=selectedParts(chosen.samuraiParts,pack);
  if(parts.length===1 && parts[0]===costumeParts(pack)[0])return dressFor(chosen.outfitPack);
}
export function encodeLook(pose,chosen,bg,pack){
  const traits={};
  for(const [category,items] of Object.entries(freeLayers)){
    if(items.includes(chosen[category]))traits[category]=chosen[category].name;
  }
  return {pose,bg,traits,...(equippedDress(chosen,pack)?{outfitPack:chosen.outfitPack}:{}),...(costumeParts(pack)?{samuraiParts:selectedParts(chosen.samuraiParts,pack)}:{}),female:!!chosen.female,version:2,pack:pack||null};
}
export function decodeFreeLook(look){
  const chosen={female:look?.female ?? !!look?.traits?.['Female Eyes']};
  for(const [category,items] of Object.entries(freeLayers)){
    const item=items.find(i=>i.name===look?.traits?.[category]);
    if(item)chosen[category]=item;
  }
  if(costumeParts(look?.pack)) chosen.samuraiParts=selectedParts(look.samuraiParts,look.pack);
  if(canDress(look?.pack) && dressFor(look.outfitPack))chosen.outfitPack=look.outfitPack;
  if(!look?.version && chosen.Expressions) chosen['Hand Gesture']=chosen.Expressions;
  return chosen;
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
  const item=packFor(pack);
  if(!item)return chosen;
  const {category,layer}=item;
  if(!category)return {...chosen,'Body Finish':{name:item.name,pattern:item.id}};
  const next={...chosen,[category]:layer};
  if(layer.pencilCostume){
    const result=applySamurai(next);
    const dress=equippedDress(chosen,pack);
    if(dress){
      result.samuraiParts=[...result.samuraiParts,costumeParts(dress.id)[1]];
      delete result['Hand Gesture'];
    }
    return result;
  }
  if(category==='Memes'){
    next.Expressions=starter.Expressions.find(e=>e.name===layer.face);
    next['Hand Gesture']=starter.Expressions.find(e=>e.name===layer.hands);
    if(!next['Body Finish'] && !next['Body Colour']){
      next['Body Colour']=starter['Body Colour'].find(c=>c.name===layer.colour);
    }
  }
  if(category==='Eyes') next.female=false;
  if(category==='Female Eyes' || category==='Female Brows'){
    Object.assign(next,femaleFace(chosen.Expressions),{female:true,[category]:layer});
  }
  if(category==='Accessories'){
    const gesture=chosen['Hand Gesture'];
    const denim=layer.id==='CLT004';
    if(!gesture || (denim && ['EXP001','EXP002'].includes(gesture.id)) ||
       (layer.sleeves && !layer.sleeves[gesture.id])){
      next['Hand Gesture']=freeLayers['Hand Gesture'].find(g=>g.id===(denim?'EXP003':'EXP002'));
    }
  }
  return next;
}
