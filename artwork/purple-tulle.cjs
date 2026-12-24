const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');
const clamp=v=>Math.max(0,Math.min(1,v));

async function build(){
  const {data,info}=await sharp('artwork/originals/purple-tulle.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1408 || info.height!==1760)throw Error('Unexpected tulle reference size');
  // Follow the front ruffle over the barrel. Keying individual glitter pixels
  // here leaves isolated holes where the original lacquer shows through.
  const hem=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1408" height="1760">
    <path fill="white" d="M0 0H1408V1534H855V1369 Q834 1382 808 1386 L790 1315
    Q780 1360 721 1360 L703 1334 Q696 1280 625 1260 L613 1365
    Q591 1350 557 1348 V1534H0Z"/>
  </svg>`);
  const front=await sharp(hem).extractChannel('alpha').blur(1).raw().toBuffer();
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
    const i=4*(y*info.width+x);
    const g=data[i+1],b=data[i+2];
    let a=0;
    if(y>=770 && y<990 && x>550 && x<860){
      // Keep the gold belt, excluding the yellow barrel at its sides.
      if(y>=803 && x>=568 && x<=842)a=1;
      else if(y>=964 && x>=563 && x<=847)a=clamp((247-g)/55);
      else a=clamp((b-g-14)/45)*clamp((235-g)/55);
    }else if(y>=990 && y<=1532){
      const side=clamp((b-g-3)/80);
      const center=clamp(Math.min(x-557,855-x)/20);
      const coverage=clamp((b-g+68)/145);
      a=(side*(1-center)+coverage*center)*front[i/4]/255;
      a+=clamp((1210-y)/45)*center*(1-a);
    }
    data[i+3]=Math.round(a*255);
  }
  // Carry the same side folds behind the pencil. Only the opaque master
  // hides their inner edges, so tilted and raised waistlines stay connected.
  const rear=Buffer.alloc(data.length);
  for(let y=1260;y<1533;y++){
    for(const [edge,sign] of [[557,1],[855,-1]]){
      for(let d=-3;d<128;d++){
        const i=4*(y*info.width+edge+d*sign);
        const j=4*(y*info.width+edge-(Math.abs(d)+4)*sign);
        data.copy(rear,i,j,j+4);
        rear[i+3]*=clamp((y-1260)/60)*clamp((d+3)/4)*clamp((128-d)/16);
      }
    }
  }
  // Continue the intact centre mesh across the exposed reference pencil.
  // Blend into the existing side pleats, following the scalloped front edge.
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  for(let x=415;x<995;x++){
    const weight=smooth((x-415)/145)*smooth((995-x)/145);
    const edge=1433+18*Math.cos((x-710)/43)+8*Math.sin(x/17);
    for(let y=1480;y>1080;y--){
      const i=4*(y*info.width+x);
      const from=1080+(y-1080)*.43;
      const j=4*(Math.floor(from)*info.width+x);
      const blend=weight*smooth((y-1080)/130)*smooth((edge-y+3)/5);
      if(!blend)continue;
      for(let c=0;c<3;c++){
        const sample=data[j+c]+(data[j+info.width*4+c]-data[j+c])*(from%1);
        data[i+c]=Math.round(data[i+c]*(1-blend)+sample*blend);
      }
      const opacity=1-.32*smooth((y-1240)/180);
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
