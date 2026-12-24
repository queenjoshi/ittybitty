const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');
const clamp=v=>Math.max(0,Math.min(1,v));

async function build(){
  const {data,info}=await sharp('artwork/originals/purple-tulle.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1408 || info.height!==1760)throw Error('Unexpected tulle reference size');
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
    const i=4*(y*info.width+x);
    const g=data[i+1],b=data[i+2];
    let a=0;
    if(y>=770 && y<990 && x>550 && x<860){
      // Keep the gold belt, excluding the yellow barrel at its sides.
      if(y>=803 && x>=568 && x<=842)a=1;
      else if(y>=974 && x>=564 && x<=846)a=1;
      else if(y>=964 && x>=563 && x<=847)a=clamp((247-g)/55);
      else a=clamp((b-g-14)/45)*clamp((235-g)/55);
    }else if(y>=990 && y<=1532){
      const side=clamp((b-g-3)/80);
      const center=clamp(Math.min(x-551,861-x)/12);
      const coverage=clamp((b-g+68)/145);
      a=side*(1-center)+coverage*center;
      a+=clamp((1210-y)/45)*center*(1-a);
    }
    data[i+3]=Math.round(a*255);
  }
  // Restore mesh under bright glitter without filling the transparent folds.
  const alpha=await sharp(data,{raw:info}).extractChannel('alpha').raw().toBuffer();
  const soft=await sharp(alpha,{raw:{width:info.width,height:info.height,channels:1}})
    .greyscale().blur(2).raw().toBuffer();
  for(let y=996;y<=1532;y++)for(let x=120;x<1290;x++){
    const i=y*info.width+x;
    if(soft[i]>90)data[4*i+3]=Math.max(alpha[i],Math.round(soft[i]*.94));
  }
  // Ease the fabric out at the waist so the right seam covers the widest
  // part of the straight barrel without shifting the gold belt or the skirt.
  for(let y=820;y<990;y++){
    const shift=5*smooth((y-820)/80)*smooth((996-y)/38);
    for(let x=866;x>764;x--){
      const pos=x-shift*smooth((x-764)/68);
      const i=4*(y*info.width+x),j=4*(y*info.width+Math.floor(pos));
      const f=pos%1;
      const a=data[j+3]*(1-f),b=data[j+7]*f;
      if(a+b)for(let c=0;c<3;c++)data[i+c]=Math.round((data[j+c]*a+data[j+c+4]*b)/(a+b));
      data[i+3]=Math.round(a+b);
    }
  }
  // End the right fold at the scallop rather than mirroring the narrow
  // remnant at the edge of the reference pencil into a hanging thread.
  for(let y=1506;y<=1532;y++)for(let x=853;x<=868;x++){
    const i=4*(y*info.width+x);
    data[i+3]*=smooth((1511+(x-853)*.42-y)/4);
  }
  // Split the skirt with an overlap. Continue the ruffle behind the barrel
  // so the side pleats don't stop at a vertical cut when the waist lifts.
  const rear=Buffer.alloc(data.length);
  for(let y=1260;y<=1532;y++){
    for(const [edge,sign] of [[557,1],[855,-1]]){
      for(let d=-24;d<140;d++){
        const i=4*(y*info.width+edge+d*sign);
        const j=4*(y*info.width+edge-(Math.abs(d)+1)*sign);
        data.copy(rear,i,j,j+4);
        rear[i+3]=Math.round(rear[i+3]*smooth((y-1260)/68)*smooth((d+24)/24)*smooth((140-d)/24));
      }
    }
  }
  // Continue the intact centre mesh over the exposed reference pencil.
  for(let x=415;x<995;x++){
    const weight=smooth((x-453)/104)*smooth((959-x)/104);
    const edge=1433+18*Math.cos((x-710)/43)+8*Math.sin(x/17);
    for(let y=1532;y>1080;y--){
      const i=4*(y*info.width+x);
      const from=1080+(y-1080)*.43;
      const j=4*(Math.floor(from)*info.width+x);
      const join=smooth((x-533)/24)*smooth((879-x)/24);
      const blend=(weight+(join-weight)*smooth((y-edge+8)/10))*smooth((y-1080)/130);
      if(!blend)continue;
      for(let c=0;c<3;c++){
        const sample=data[j+c]+(data[j+info.width*4+c]-data[j+c])*(from%1);
        data[i+c]=Math.round(data[i+c]*(1-blend)+sample*blend);
      }
      const opacity=(1-.24*smooth((y-1240)/180))*smooth((edge-y+3)/6);
      data[i+3]=Math.round(data[i+3]*(1-blend)+255*opacity*blend);
    }
  }
  const raw={width,height,channels:4};
  for(const [source,suffix] of [[data,''],[rear,'-back']]){
    const base=await sharp(source,{raw:info}).resize(width+44,height,{fit:'fill'}).extract({left:22,top:0,width,height}).raw().toBuffer();
    for(const pose of Object.keys(poses)){
      const pixels=pose==='straight'?base:Buffer.alloc(base.length);
      if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
      await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/CLT070'+suffix+'.png');
    }
  }
}
build();
