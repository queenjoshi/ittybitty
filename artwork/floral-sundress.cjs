const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');

async function build(){
  const {data,info}=await sharp('artwork/originals/floral-sundress.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1312 || info.height!==1632)throw Error('Unexpected dress reference size');
  // Key only the outside edges. Preserve white flowers and lace inside the skirt.
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
    const i=4*(y*info.width+x);
    const r=data[i],g=data[i+1],b=data[i+2];
    let opacity=1;
    const outside=x<510 || x>805;
    const yellow=g-b>53 && b<148;
    if((y<713 && (x<525 || x>790)) || (y>1226 && (x<530 || x>795) && b>225) || y<615 || y>1235 || x<315 || x>1003 || (y<780 && outside)
      || (y<685 && Math.abs(Math.abs(x-657)-(129-(y-615)*.25))>6)
      || (y<722 && yellow) || (y>1125 && x>=526 && x<=800 && yellow))opacity=0;
    else if(outside || (y<855 && (x<529 || x>787)) || (y>1140 && (x<400 || x>920))){
      opacity*=Math.min(1,Math.max(0,(250-Math.min(r,g,b))/19));
    }
    data[i+3]=Math.round(255*opacity);
  }
  const raw={width,height,channels:4};
  const base=await sharp(data,{raw:info}).resize(width,height,{fit:'fill'}).raw().toBuffer();
  for(const pose of Object.keys(poses)){
    const pixels=pose==='straight'?base:Buffer.alloc(base.length);
    if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
    // Extend the inner edge of the rear ruffle up to the actual barrel.
    const body=await sharp('public/itty/'+pose+'.webp').ensureAlpha().raw().toBuffer();
    for(let y=970;y<1064;y++)for(const dir of [-1,1]){
      let x=560;
      const index=()=>4*(y*width+x);
      while(x>390 && x<740 && body[index()+3]>128)x+=dir;
      const edge=x;
      while(Math.abs(x-edge)<30 && pixels[index()+3]<200)x+=dir;
      if(Math.abs(x-edge)>=30)continue;
      const source=index();
      while(x!==edge-dir){
        pixels.copy(pixels,index(),source,source+4);
        x-=dir;
      }
    }
    await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/CLT069.png');
  }
}
build();
