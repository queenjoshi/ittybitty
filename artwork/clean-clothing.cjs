// Run after generating the garment masks. Fit the combined silhouette so
// boundaries shared with gloves and cuffs stay intact.
const sharp=require('sharp');
const fs=require('node:fs/promises');
const {canvas:{width,height}}=require('./anchors.json');
const size=width*height;
const steps=[-1,1,-width,width];
const check=process.argv.includes('--check');

function regions(mask,bit,visit){
  const seen=new Uint8Array(size), queue=new Int32Array(size);
  for(let start=0;start<size;start++){
    if(seen[start] || mask[start]!==bit)continue;
    seen[start]=1;
    queue[0]=start;
    let count=1;
    for(let head=0;head<count;head++){
      for(const delta of steps){
        const next=queue[head]+delta;
        if(mask[next]!==bit || seen[next])continue;
        seen[next]=1;
        queue[count++]=next;
      }
    }
    // All fitted layers have transparent margins. Pixel zero belongs to
    // the exterior, which includes open necklines and raised elbows.
    if(start && count<400)visit(queue.subarray(0,count));
  }
}
async function read(src){
  const {data,info}=await sharp('public'+src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==width || info.height!==height)throw Error(src);
  return {src,data,changed:false};
}
async function clean(id,variant){
  const layers=await Promise.all([variant.src,variant.arms?.frontSrc,variant.arms?.backSrc].filter(Boolean).map(read));
  const mask=new Uint8Array(size);
  for(const {data} of layers)for(let p=0;p<size;p++)if(data[4*p+3]>=128)mask[p]=1;
  let changes=0;
  const effect=p=>id==='EXP004' && (p<width*540 || (p%width>700 && p<width*630));
  // Keep a one-pixel antialiasing margin around solid fabric. A fine
  // filament attached to a sleeve escapes a connected-component scan.
  const core=new Uint8Array(size), support=new Uint8Array(size);
  for(let p=2*width;p<size-2*width;p++){
    if(!mask[p])continue;
    let solid=true;
    for(let y=-2;y<=2 && solid;y++)for(let x=-2;x<=2;x++){
      if(!mask[p+y*width+x]){solid=false;break}
    }
    if(!solid)continue;
    core[p]=1;
    // Adjacent centres share six columns of the same neighbourhood.
    for(let y=-3;y<=3;y++){
      if(core[p-1])support[p+y*width+3]=1;
      else support.fill(1,p+y*width-3,p+y*width+4);
    }
  }
  for(let p=0;p<size;p++){
    if(effect(p))continue;
    if(!support[p]){
      mask[p]=0;
      for(const layer of layers){
        const a=4*p+3;
        if(!layer.data[a])continue;
        layer.data[a]=0;
        layer.changed=true;
        changes++;
      }
    }else if(core[p]){
      const a=4*p+3;
      let strongest=layers[0];
      for(const layer of layers)if(layer.data[a]>strongest.data[a])strongest=layer;
      if(strongest.data[a]===255)continue;
      strongest.data[a]=255;
      strongest.changed=true;
      changes++;
    }
  }
  regions(mask,1,region=>{
    if(region.length>80 || effect(region[0]))return;
    for(const p of region){
      mask[p]=0;
      for(const layer of layers)if(layer.data[4*p+3]){
        layer.data[4*p+3]=0;
        layer.changed=true;
      }
      changes++;
    }
  });
  regions(mask,0,region=>{
    // Preserve the space between bent arms and torso and the hologram.
    if(region.length>240 || effect(region[0]))return;
    const pending=new Set(region);
    while(pending.size){
      const ring=[];
      for(const p of pending){
        const q=steps.map(d=>p+d).find(q=>mask[q]);
        if(q===undefined)continue;
        const layer=layers.find(l=>l.data[q*4+3]>=128);
        if(!layer)continue;
        layer.data.copy(layer.data,p*4,q*4,q*4+4);
        layer.data[p*4+3]=255;
        layer.changed=true;
        ring.push(p);
      }
      if(!ring.length)break;
      for(const p of ring){pending.delete(p);mask[p]=1;changes++}
    }
  });
  if(!check)for(const {src,data,changed} of layers){
    if(!changed)continue;
    const image=sharp(data,{raw:{width,height,channels:4}});
    const file=src.endsWith('.webp')?image.webp({lossless:true}):image.png();
    await fs.writeFile('public'+src,await file.toBuffer());
  }
  return changes;
}
// Projecting masks separately can expose the barrel at a shared subpixel
// edge. Carry denim one pixel under the glove, never past its silhouette.
async function overlapCuffs(variant,id){
  const arms=variant.arms ?? require('../app/lab/expressions.json').find(e=>e.id===id).poses.straight;
  if(!arms.frontSrc)return;
  const [{data,src},{data:front}]=await Promise.all([variant.src,arms.frontSrc].map(read));
  const jacket=Buffer.from(data);
  const neighbours=[...steps,width-1,width+1,-width-1,-width+1];
  let changed=false;
  for(let i=4*width;i<data.length-4*width;i+=4){
    if(front[i+3]<230 || jacket[i+3]===255)continue;
    // Shared bare-hand layers are outside the garment cleanup mask. Avoid
    // extending the very tips of exposed cuffs beyond their supported edge.
    if(!variant.arms && neighbours.filter(d=>jacket[i+4*d+3]>230 && front[i+4*d+3]<16).length<3)continue;
    const d=neighbours.find(d=>jacket[i+4*d+3]>230 && front[i+4*d+3]<16);
    if(d===undefined)continue;
    jacket.copy(data,i,i+4*d,i+4*d+3);
    data[i+3]=255;
    changed=true;
  }
  if(changed && !check)await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public'+src);
  return changed;
}

async function main(){
  let count=0,changes=0;
  for(const c of require('../app/lab/clothing.json')){
    if(!['CLT004','CLT008'].includes(c.id))continue;
    if(process.argv.includes('--denim') && c.id!=='CLT004')continue;
    for(const [id,v] of Object.entries(c.poses.straight.byExpression)){
      // Filling a pinhole may expose another interior edge on the next pass.
      for(let pass=0;pass<8;pass++){
        const delta=await clean(id,v);
        changes+=delta;
        if(check || !delta)break;
        if(pass===7)throw Error("Unstable garment mask "+v.src);
      }
      if(c.id==='CLT004' && await overlapCuffs(v,id))changes++;
      count++;
    }
  }
  console.log({count,changes});
  if(check && changes)process.exitCode=1;
}
main();
