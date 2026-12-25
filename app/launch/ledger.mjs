export const packPriceEth='0.025';
import {starter,freeLayers,gestureJacket} from '../lab/starter.js';

const extraExpressions=starter.Expressions.filter(item=>!freeLayers.Expressions.includes(item));
const paidLayers={
  Headwear:[
    {id:'jester',name:'Jester Hat'},
    {id:'navy',name:'Navy Beanie'},
    {id:'baseball',name:'Blue Baseball Cap'},
    {id:'ski',name:'Black Ski Mask'},
    {id:'viking',name:'Viking Helmet'},
    {id:'camo',name:'Camo Helmet'},
    {id:'fire',name:'Firefighter Helmet'},
  ],
  Memes:[
    {id:'golden-samurai',name:'Golden Samurai',symbol:'SHIB',pencilCostume:true},
    {id:'pepe-samurai',name:'Pepe Samurai',symbol:'PEPE',pencilCostume:true},
    {id:'floki-viking',name:'Floki Viking',symbol:'FLOKI',pencilCostume:true},
    {id:'toshi',name:'Toshi',symbol:'TOSHI',pencilCostume:true},
    {id:'stonks',name:'Stonks',face:'Confident',hands:'Hype',colour:'Green'},
    {id:'fine',name:'This Is Fine',face:'Happy',hands:'Chill',colour:'Orange'},
    {id:'math',name:'Confused Math',face:'Confused',hands:'Thinking',colour:'Blue'},
    {id:'galaxy',name:'Galaxy Brain',face:'Surprised',hands:'Celebration',colour:'Purple'},
    {id:'deal',name:'Deal With It',face:'Cool',hands:'Relaxed',colour:'Neon Pink'},
    {id:'respect',name:'Press F to Pay Respects',face:'Sad',hands:'Focused',colour:'Black'},
  ],
  'Eraser Band':starter['Eraser Band'],
  Clothing:[
    starter.Accessories.find(item=>item.id==='CLT004'),
  ],
  Expressions:extraExpressions,
  'Hand Gesture':extraExpressions,
  Eyes:starter.Eyes,
  'Female Eyes':starter['Female Eyes'],
  'Female Brows':starter['Female Brows'],
  'Motion Effects':starter['Motion Effects'].filter(item=>item.css),
  'Body Pattern':[
    {id:'PAT005',name:'Flowers'},{id:'PAT006',name:'White Polka Dots'},
    {id:'PAT007',name:'Stripes'},{id:'MAT002',name:'Matte'},
  ],
};
const layerPacks=Object.entries(paidLayers).flatMap(([category,items])=>
  items.map(layer=>({
    // Keep the original Denim pack ID for existing purchases and saved looks.
    id:layer.id==='CLT004'?'Accessories-CLT004':category.replaceAll(' ','-')+'-'+(layer.id || layer.overlay || layer.eyeLayer || layer.css),
    category,layer,name:layer.name,series:category,points:15,
  })));
export const packs=[
  {name:'Snowflakes',id:'PAT028',points:10,series:'Seasonal'},
  {name:'Celestial',id:'PAT022',points:15,series:'Standard'},
  {name:'Art Deco',id:'PAT035',points:30,series:'Designer'},
  {name:'Dragon Scales',id:'PAT014',points:35,series:'Luxury'},
  ...layerPacks,
].map(pack=>({...pack,priceEth:packPriceEth}));
export const packFor=id=>packs.find(p=>p.id===id);
export const denimId='Accessories-CLT004';
export const isJacketPack=id=>gestureJacket(packFor(id)?.layer);
export const jacketSlots=['Expressions','Hand Gesture'];
export function requiredPacks(pack,chosen){
  const primary=pack?[pack]:[];
  if(!isJacketPack(pack) && !freeLayers.Clothing.some(c=>c.id===chosen.Clothing?.id))return primary;
  return [...primary,...jacketSlots.map(slot=>chosen.jacketPacks?.[slot]).filter((id,i)=>packFor(id)?.category===jacketSlots[i] && id!==pack)];
}
