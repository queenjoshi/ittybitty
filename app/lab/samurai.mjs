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
// Only explicitly approved meme outfits can be mixed.
export const memeWardrobe=Object.freeze([samuraiId,pepeId,flokiId,toshiId]);
export const canDress=id=>memeWardrobe.includes(id);
export const costumeTab=id=>id===toshiId?toshiTab:id===flokiId?flokiTab:id===pepeId?pepeTab:samuraiTab;
export const costumeParts=id=>id===toshiId?['Toshi head','Toshi hoodie']:id===flokiId?['Floki head','Viking armour']:id===pepeId?['Pepe head','Pepe armour']:id===samuraiId?confidentLayers:null;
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
  const lining={'Toshi hoodie':'Toshi lining','Samurai dress':'Shiba lining','Viking armour':'Floki lining','Pepe armour':'Pepe lining'};
  const outfit=parts.find(name=>lining[name]);
  const head=parts.find(name=>name.endsWith(' head'));
  // Keep the original eraser band on the master. Only bridge exposed collar seams.
  const passes=head==='Toshi head' || outfit==='Toshi hoodie'
    ? [outfit,head] : [head,outfit];
  if(head && outfit==='Toshi hoodie')passes.unshift('Toshi inner hood');
  if(outfit)passes.push(lining[outfit]);
  const images=new Map(await Promise.all(passes.filter(Boolean).map(async name=>[name,await load(src(name))])));
  const dress=images.get(outfit);
  if(head==='Pepe head' && outfit==='Pepe armour')ctx.drawImage(dress,442,394,234,6,442,382,234,14);
  if(head && outfit==='Samurai dress'){
    const top={'Pepe head':384,'Floki head':398,'Shiba head':416,'Toshi head':416}[head];
    ctx.drawImage(dress,662,427,10,9,664,top,11,448-top);
    ctx.drawImage(dress,439,427,232,head==='Pepe head'?36:10,439,top,235,429-top);
  }
  if(head && outfit==='Viking armour'){
    const top=head==='Pepe head'?383:394;
    ctx.drawImage(dress,440,415,239,10,440,top,239,414-top);
    ctx.drawImage(dress,441,461,237,25,441,481,237,30);
  }
  for(const [name,image] of images){
    ctx.save();
    if(name.endsWith(' lining'))ctx.globalCompositeOperation='destination-over';
    ctx.drawImage(image,0,0);
    ctx.restore();
  }
}
