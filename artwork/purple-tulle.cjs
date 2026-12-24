const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');
const clamp=v=>Math.max(0,Math.min(1,v));

async function build(){
  const {data,info}=await sharp('artwork/originals/purple-tulle.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1408 || info.height!==1760)throw Error('Unexpected tulle reference size');
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
    const i=4*(y*info.width+x);
    const r=data[i],g=data[i+1],b=data[i+2];
    let a=0;
    if(y>=770 && y<990 && x>550 && x<860){
      // Keep the gold belt, excluding the yellow barrel at its sides.
      a=y>=950 && x>=563 && x<=848 && (y>=969 || (x>=568 && x<=843))
        ? 1 : clamp((b-g-8)/40);
    }else if(y>=990 && y<=1532){
      // The front tulle crosses the yellow lacquer and wood in the source.
      const barrel=y>1180 && x>565 && x<855 && r>b;
      a=barrel ? clamp((b-g+30)/94) : clamp((b-g-2)/85);
      if(barrel && y>1415 && r-b>60)a=0;
    }
    data[i+3]=Math.round(a*255);
  }
  const raw={width,height,channels:4};
  const base=await sharp(data,{raw:info}).resize(width+44,height,{fit:'fill'}).extract({left:22,top:0,width,height}).raw().toBuffer();
  for(const pose of Object.keys(poses)){
    const pixels=pose==='straight'?base:Buffer.alloc(base.length);
    if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
    await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/CLT070.png');
  }
}
build();
