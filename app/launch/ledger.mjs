// Browser-only launch rehearsal. No on-chain transactions.
import {canDress} from '../lab/samurai.mjs';
import {memeCoins,spendCoin} from './meme-coins.mjs';
import {spendEth,toWei,formatEth} from './base-eth.mjs';
export const packPriceEth='0.025';
export const KEY='itty.launch.demo.v5';
export const DAY=86400000;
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
    coin:category==='Memes' ? memeCoins[layer.id] : undefined,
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
function selection(look){
  return [...new Set([look?.pack,...Object.values(look?.denimPacks||{})].filter(Boolean))];
}

// Existing saves predate first-use tracking. Only a blank token can be
// certain that none of its previously bound packs have been applied.
function prepaid(token){
  return token.firstUses ?? (token.look ? [] : token.bound);
}

export function quoteSave(token,look){
  const previous=selection(token.look);
  const added=selection(look).filter(id=>!previous.includes(id));
  const included=added.filter(id=>prepaid(token).includes(id));
  const charged=added.filter(id=>!included.includes(id));
  const wei=charged.reduce((sum,id)=>sum+toWei(packFor(id).priceEth),0n);
  // A pack-only application is covered by the expansion price.
  const regular=!!token.look && (!added.length ||
    ['pose','bg','female'].some(key=>token.look[key]!==look[key]) ||
    Object.keys(freeLayers).some(key=>token.look.traits?.[key]!==look.traits?.[key]));
  return {included,charged,wei,regular};
}

export const score=token=>token.bound.reduce((sum,id)=>sum+(packFor(id)?.points ?? 0),0);
const wallet=()=>({ethWei:toWei("1").toString(),king:2000,queen:2000,credits:0,passes:0,packs:[]});
export function fresh(now=Date.now()){
  return {wallets:[wallet(),wallet()],user:0,pool:200,tokens:[],round:1,ends:now+DAY,entries:[],last:null,revision:0};
}
export function standings(s){
  return s.entries.map(id=>s.tokens.find(t=>t.id===id)).map(t=>({id:t.id,points:score(t)}))
    .sort((a,b)=>b.points-a.points||a.id-b.id);
}
function check(ok,reason){if(!ok)throw Error(reason)}
export function apply(input,a,now=Date.now()){
  const s=structuredClone(input);
  const w=s.wallets[s.user];
  const token=s.tokens.find(t=>t.id===a.id);
  const active=token && token.owner===s.user && !token.retired;
  const pack=packFor(a.pack);
  function debit(cost){
    check(w.king>=cost && w.queen>=cost,'Insufficient demo KING or QUEEN.');
    w.king-=cost;w.queen-=cost;
  }
  switch(a.type){
    case 'switch':s.user=1-s.user;break;
    case 'mint':
    case 'house':
    case 'claim':
      if(a.type==='mint')spendEth(w,'0.025');
      if(a.type==='house'){check(s.pool>0,'No House mints left.');s.pool--;}
      if(a.type==='claim'){check(w.credits>0,'No available credit.');w.credits--;}
      s.tokens.push({id:s.tokens.length+1,owner:s.user,source:a.type,created:now,bound:[],wins:[],look:null,retired:false});
      break;
    case 'buy':
      check(pack,'Unknown pack.');
      if(a.currency===undefined || a.currency==='ETH') spendEth(w,pack.priceEth);
      else spendCoin(w,pack,a.currency);
      w.packs.push(pack.id);
      break;
    case 'send':
    case 'bind':{
      const index=w.packs.indexOf(a.pack);
      check(pack && index>=0,'This pack is no longer available.');
      if(a.type==='bind'){
        check(active,'Choose an active Itty.');
        check(!token.bound.includes(pack.id),'Already attached to this Itty.');
        check(!s.entries.includes(token.id)||now<s.ends,'Start a new round before changing this entry.');
        token.firstUses=[...prepaid(token),pack.id];
        token.bound.push(pack.id);
      }else s.wallets[1-s.user].packs.push(pack.id);
      w.packs.splice(index,1);break;
    }
    case 'save':{
      check(active,'Choose an active Itty.');
      check(a.look && (!a.look.pack || (packFor(a.look.pack) && token.bound.includes(a.look.pack))),'Pack must be attached first.');
      for(const [slot,id] of Object.entries(a.look.denimPacks || {})){
        check((isJacketPack(a.look.pack) || freeLayers.Clothing.some(c=>c.name===a.look.traits?.Clothing)) && jacketSlots.includes(slot) && packFor(id)?.category===slot && token.bound.includes(id),'Attach the selected face and hand packs first.');
      }
      check(!a.look.outfitPack && !(canDress(a.look.pack) && a.look.samuraiParts),'Choose a complete meme set.');
      for(const [category,name] of Object.entries(a.look.traits || {})){
        check(Object.hasOwn(freeLayers,category) && freeLayers[category].some(item=>item.name===name),'Choose paid layers through their expansion pack.');
      }
      check(JSON.stringify(token.look)!==JSON.stringify(a.look),'This look is already saved.');
      const quote=quoteSave(token,a.look);
      if(quote.wei)spendEth(w,formatEth(quote.wei));
      token.firstUses=prepaid(token).filter(id=>!selection(a.look).includes(id));
      if(quote.regular){
        if(w.passes)w.passes--;else debit(50);
      }
      token.look=a.look;break;
    }
    case 'register':
      check(active && now<s.ends,'Registration is closed or the Itty is inactive.');
      check(!s.entries.includes(token.id),'Already registered.');
      s.entries.push(token.id);break;
    case 'next':
      check(now>=s.ends,'The current round is still open.');
      s.last={round:s.round,rankings:standings(s)};
      s.round++;s.ends=now+DAY;s.entries=[];break;
    case 'pass':w.passes++;break;
    case 'win':
      check(active,'Only active Itties can earn wins.');
      token.wins.push(now);
      if(token.wins.length===52){
        token.retired=true;token.retiredAt=now;w.credits++;
      }
      break;
    default:throw Error('Unknown action.');
  }
  s.revision++;
  return s;
}
