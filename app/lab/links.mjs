import {freeLayers,availableClothing} from './starter.js';
import {packFor,jacketSlots,requiredPacks} from '../launch/ledger.mjs';

const fields=[
  ['clothing','Clothing'],['headwear','Headwear'],['hair','Female Hair'],
  ['expression','Expressions'],['gesture','Hand Gesture'],['mouth','Mouths'],
  ['colour','Body Colour'],['body','Body Finish'],['eraser','Eraser Colour'],['eyes','Eye Colour']
];
const key=item=>item.id||item.colour||item.pattern||item.name;
const background='#ffe0dc';

export function labLink(pose,chosen,bg=background,pack=null){
  const params=new URLSearchParams({gender:chosen.female?'female':'male'});
  for(const [name,category] of fields){
    const item=chosen[category];
    if(freeLayers[category].includes(item))params.set(name,key(item));
  }
  // Explicit omissions distinguish cleared layers from older preset defaults.
  if(!chosen.Expressions && chosen.Clothing?.defaultGesture)params.set('expression','none');
  if(!chosen['Hand Gesture'] && (chosen.Expressions||chosen.Clothing?.defaultGesture))params.set('gesture','none');
  if(pose!=='straight')params.set('pose',pose);
  if(bg!==background)params.set('bg',bg.slice(1));
  if(pack)params.set('pack',pack);
  for(const id of requiredPacks(pack,chosen).slice(pack?1:0))params.append('extra',id);
  return '/lab?'+params;
}

export function readLabLink(params){
  const get=name=>params.get(name)?.replace(/\\+$/,'');
  const chosen={female:get('gender')==='female'};
  for(const [name,category] of fields){
    const value=get(name);
    if(!value)continue;
    const item=freeLayers[category].find(layer=>key(layer)===value);
    if(item)chosen[category]=item;
  }
  if(chosen['Female Hair'] && !get('gender'))chosen.female=true;
  if(!chosen.female)delete chosen['Female Hair'];
  if(chosen['Body Finish'])delete chosen['Body Colour'];
  const requested=get('pack');
  const pack=packFor(requested)?.id||null;
  const clothing=availableClothing(chosen.female).find(c=>c===chosen.Clothing||requested==='Clothing-'+c.id);
  if(!clothing)delete chosen.Clothing;
  else chosen.Clothing=clothing;
  if(!get('gesture')){
    const hand=chosen.Expressions||freeLayers.Expressions.find(e=>e.id===clothing?.defaultGesture);
    if(hand)chosen['Hand Gesture']=hand;
    if(hand && clothing?.defaultGesture && !get('expression'))chosen.Expressions=hand;
  }
  for(const id of params.getAll('extra')){
    const category=packFor(id)?.category;
    if(jacketSlots.includes(category))chosen.jacketPacks={...chosen.jacketPacks,[category]:id};
  }
  const pose=['left','right'].includes(get('pose'))?get('pose'):'straight';
  const bg=/^[a-f0-9]{6}$/i.test(get('bg')||'')?'#'+get('bg'):background;
  return {chosen,pose,bg,pack};
}
