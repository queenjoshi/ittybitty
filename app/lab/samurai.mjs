import {createSurface} from './drawing.mjs';
import {fitOutfit} from './pose-outfit.mjs';
export const samuraiId='Memes-golden-samurai';
export const samuraiTab='Golden Samurai';
export const layers=['Helmet','Shiba face','Armour','Left sleeve','Right sleeve','Golden aura'];
export const confidentLayers=['Shiba head','Samurai dress'];
export const pepeId='Memes-pepe-samurai';
export const pepeTab='Pepe Samurai';
export const flokiId='Memes-floki-viking';
export const flokiTab='Floki Viking';
export const toshiId='Memes-toshi';
export const toshiTab='Toshi';
// Each pack owns one complete head and outfit pair.
export const memeWardrobe=Object.freeze([samuraiId,pepeId,flokiId,toshiId]);
export const canDress=id=>memeWardrobe.includes(id);
export const costumeTab=id=>id===toshiId?toshiTab:id===flokiId?flokiTab:id===pepeId?pepeTab:samuraiTab;
export const costumeParts=id=>id===toshiId?['Toshi head','Toshi hoodie']:id===flokiId?['Floki head','Viking armour']:id===pepeId?['Pepe head','Pepe armour']:id===samuraiId?confidentLayers:null;
export function applySamurai(chosen){
  const parts=costumeParts('Memes-'+chosen.Memes.id);
  const next={...chosen,samuraiParts:parts};
  for(const category of ['Expressions','Eye Colour','Mouths','Eyes','Female Eyes','Female Brows','Hand Gesture'])delete next[category];
  return next;
}

export async function drawSamurai(ctx,pose,parts,load){
  if(!memeWardrobe.some(id=>costumeParts(id).every(name=>parts.includes(name))) || parts.length!==2)
    throw new Error('Choose a matching meme set.');
  const src=name=>'/itty/samurai/straight/'+encodeURIComponent(name)+'.png';
  const target=ctx;
  // Project only the costume. Keep the rear cape behind the untouched pose master.
  const layer=()=>{
    const canvas=createSurface();
    canvas.width=target.canvas.width;
    canvas.height=target.canvas.height;
    return canvas.getContext('2d');
  };
  if(pose!=='straight')ctx=layer();
  const lining={'Toshi hoodie':'Toshi lining','Samurai dress':'Shiba lining','Viking armour':'Floki lining','Pepe armour':'Pepe lining'};
  const outfit=parts.find(name=>lining[name]);
  const head=parts.find(name=>name.endsWith(' head'));
  const passes=outfit==='Toshi hoodie'
    ? ['Toshi inner hood',outfit,head,lining[outfit]]
    : [head,outfit,lining[outfit]];
  const images=new Map(await Promise.all(passes.map(async name=>[name,await load(src(name))])));
  const dress=images.get(outfit);
  if(outfit==='Pepe armour')ctx.drawImage(dress,442,394,234,6,442,382,234,14);
  if(outfit==='Samurai dress'){
    ctx.drawImage(dress,662,427,10,9,664,416,11,32);
    ctx.drawImage(dress,439,427,232,10,439,416,235,13);
  }
  if(outfit==='Viking armour'){
    ctx.drawImage(dress,440,415,239,10,440,394,239,20);
    ctx.drawImage(dress,441,461,237,25,441,481,237,30);
  }
  for(const [name,image] of images){
    if(name===lining[outfit] && pose!=='straight'){
      target.drawImage(fitOutfit(ctx.canvas,pose,true),0,0);
      ctx=layer();
    }
    ctx.save();
    if(name===lining[outfit]){
      ctx.globalCompositeOperation='destination-over';
      // Continue the cape behind the bent elbows without painting over the sleeves.
      if(outfit==='Samurai dress'){
        ctx.drawImage(image,450,970,48,68,356,622,48,68);
        ctx.drawImage(image,602,970,42,60,711,632,42,60);
      }else if(outfit==='Toshi hoodie'){
        ctx.drawImage(image,450,970,60,80,380,606,60,80);
        ctx.drawImage(image,590,970,60,80,683,606,60,80);
      }
    }
    ctx.drawImage(image,0,0);
    ctx.restore();
  }
  if(pose!=='straight'){
    target.save();
    target.globalCompositeOperation='destination-over';
    target.drawImage(fitOutfit(ctx.canvas,pose,true),0,0);
    target.restore();
  }
}
