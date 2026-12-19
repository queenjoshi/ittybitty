export const samuraiId='Memes-golden-samurai';
export const samuraiTab='Golden Samurai';
export const layers=['Helmet','Shiba face','Armour','Left sleeve','Right sleeve','Golden aura'];
export const confidentLayers=['Shiba head','Samurai dress'];
export const pepeId='Memes-pepe-samurai';
export const pepeTab='Pepe Samurai';
export const flokiId='Memes-floki-viking';
export const flokiTab='Floki Viking';
// Only explicitly approved meme outfits can be mixed.
export const memeWardrobe=Object.freeze([samuraiId,pepeId,flokiId]);
export const canDress=id=>memeWardrobe.includes(id);
export const costumeTab=id=>id===flokiId?flokiTab:id===pepeId?pepeTab:samuraiTab;
export const costumeParts=id=>id===flokiId?['Floki head','Viking armour']:id===pepeId?['Pepe head','Pepe armour']:id===samuraiId?confidentLayers:null;
export function selectedParts(list,id=samuraiId){
  const available=costumeParts(id);
  const confident=available.filter(name=>Array.isArray(list)&&list.includes(name));
  return confident.length ? confident : [...available];
}
export function compatibleParts(parts,category){
  if(['Expressions','Eye Colour','Mouths'].includes(category))return parts.filter(n=>!n.endsWith(' head'));
  if(category==='Hand Gesture')return parts.filter(n=>n.endsWith(' head'));
  return parts;
}
export function applySamurai(chosen){
  const parts=selectedParts(chosen.samuraiParts,'Memes-'+chosen.Memes.id);
  const next={...chosen,samuraiParts:parts};
  if(parts.some(n=>n.endsWith(' head'))){
    for(const category of ['Expressions','Eye Colour','Mouths','Eyes','Female Eyes','Female Brows'])delete next[category];
  }
  if(parts.some(n=>!n.endsWith(' head'))) delete next['Hand Gesture'];
  return next;
}

export async function drawSamurai(ctx,pose,parts,load){
  const src=name=>'/itty/samurai/'+pose+'/'+encodeURIComponent(name)+'.png';
  const passes=parts.includes('Samurai dress')?[...parts,'Shiba lining']:parts.includes('Viking armour')?[...parts,'Floki lining']:parts.includes('Pepe armour')?[...parts,'Pepe lining']:parts;
  const images=await Promise.all(passes.map(name=>load(src(name))));
  for(const [i,name] of passes.entries()){
    ctx.save();
    if(name.endsWith(' lining'))ctx.globalCompositeOperation='destination-over';
    const soloDress=parts.length===1 && !name.endsWith(' head');
    const neckline=parts.includes('Samurai dress')?424:parts.includes('Viking armour')?406:parts.includes('Pepe armour')?392:null;
    const chin={'Shiba head':parts.includes('Samurai dress')?424:454,'Floki head':406,'Pepe head':392}[name];
    const headOffset=neckline && chin ? neckline-chin : 0;
    const shift=parts.includes('Shiba head') && !parts.includes('Samurai dress') && parts.length>1?32:0;
    ctx.drawImage(images[i],0,soloDress?(name.startsWith('Pepe ')?154:name==='Samurai dress'||name==='Shiba lining'?122:144):headOffset+shift);
    ctx.restore();
  }
}
