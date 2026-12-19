export const samuraiId='Memes-golden-samurai';
export const samuraiTab='Golden Samurai';
export const layers=['Helmet','Shiba face','Armour','Left sleeve','Right sleeve','Golden aura'];
export function selectedParts(list){
  const valid=Array.isArray(list)?layers.filter(name=>list.includes(name)):[];
  return valid.length ? valid : [...layers];
}
export function compatibleParts(parts,category){
  if(['Expressions','Eye Colour','Mouths'].includes(category))return parts.filter(n=>n!=='Shiba face');
  if(category==='Hand Gesture')return parts.filter(n=>!n.endsWith('sleeve'));
  return parts;
}
export function applySamurai(chosen){
  const parts=selectedParts(chosen.samuraiParts);
  const next={...chosen,samuraiParts:parts};
  if(parts.includes('Shiba face')){
    for(const category of ['Expressions','Eye Colour','Mouths','Eyes','Female Eyes','Female Brows'])delete next[category];
  }
  if(parts.some(n=>n.endsWith('sleeve'))) delete next['Hand Gesture'];
  return next;
}

export async function drawSamurai(ctx,pose,parts,load){
  const src=name=>'/itty/samurai/'+pose+'/'+encodeURIComponent(name)+'.png';
  const images=await Promise.all(parts.map(name=>load(src(name))));
  for(const [i,name] of parts.entries()){
    ctx.save();
    if(name==='Golden aura')ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(images[i],0,0);
    ctx.restore();
  }
}
