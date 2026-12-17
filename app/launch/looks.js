import {starter,supportsSleeves,withCoat} from '../lab/starter';
import {packFor} from './ledger.mjs';
export function encodeLook(pose,chosen,bg,pack){
  chosen=withCoat(chosen);
  const traits={};
  for(const [category,items] of Object.entries(starter)){
    if(items.includes(chosen[category]))traits[category]=chosen[category].name;
  }
  return {pose,bg,traits,fullSleeve:!!chosen.fullSleeve,pack:pack||null};
}
export function decodeLook(look){
  const chosen={Accessories:starter.Accessories[0],'Motion Effects':starter['Motion Effects'][0]};
  for(const [category,items] of Object.entries(starter)){
    const item=items.find(i=>(i.name===look?.traits?.[category] || (i.legacyName && i.legacyName===look?.traits?.[category]))&&!i.preview);
    if(item)chosen[category]=item;
  }
  chosen.fullSleeve=!!(look?.fullSleeve&&supportsSleeves(chosen.Accessories,chosen.Expressions));
  return withCoat(chosen);
}
export function dressed(chosen,pack){
  const item=packFor(pack);
  return item?{...chosen,'Body Finish':{name:item.name,pattern:item.id}}:chosen;
}
