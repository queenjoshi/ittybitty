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
async function main(){
  let count=0,changes=0;
  for(const c of require('../app/lab/clothing.json')){
    if(!['CLT004','CLT008'].includes(c.id))continue;
    for(const [id,v] of Object.entries(c.poses.straight.byExpression)){
      changes+=await clean(id,v);
      count++;
    }
  }
  console.log({count,changes});
  if(check && changes)process.exitCode=1;
}
main();
