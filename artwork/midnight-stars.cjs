const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');
const clamp=v=>Math.max(0,Math.min(1,v));

async function build(){
  const {data,info}=await sharp('artwork/originals/midnight-stars.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width;
  if(w!==1312 || info.height!==1632)throw Error('Unexpected Midnight Stars reference');
  const rear=Buffer.alloc(data.length);
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const path='M524 701 C531 645 592 645 655 680 C718 642 780 650 790 703 L784 813 Q782 861 800 901 L1050 1390 L999 1540 H400 L390 1390 L516 901 Q534 842 530 796Z';
  const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1312" height="1632"><path fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  for(let i=0;i<mask.length;i++){
    const x=i%w,y=Math.floor(i/w),p=4*i;
    data[p+3]=0;
    if(!mask[i])continue;
    const sample=(sx,sy)=>4*(Math.round(sy)*w+Math.round(sx));
    const mix=(a,b,f)=>Math.round(a+(b-a)*f);
    // Continue the waist under the gloves from the intact pleats below.
    const glove=smooth((y-780)/22)*smooth((921-y)/26)*smooth((Math.abs(x-655)-99)/12);
    const waist=sample(x,905+(y-780)*.88);
    const hem=1301+Math.max(0,574-x)*.65+Math.max(0,x-574)*.46;
    const centre=smooth((x-515)/29)*smooth((802-x)/43);
    const fold=centre*smooth((y-1210)/42);
    const mesh=sample(x,y-134);
    // The train passes behind the barrel. Extend the dark lining inside the pencil silhouette.
    const lining=sample(x,1050+(y-1210)*.46);
    const hidden=smooth((x-520)/21)*smooth((797-x)/31)*smooth((y-1210)/48);
    for(let c=0;c<3;c++){
      const fabric=mix(data[p+c],data[waist+c],glove);
      rear[p+c]=mix(fabric,data[lining+c]*.48+[4,7,22][c],hidden);
      data[p+c]=mix(fabric,data[mesh+c],fold);
    }
    const outer=y>901 && (x<515 || x>800 || y>1460);
    const opacity=outer?smooth((252-rear[p+1])/130):1;
    const front=1-smooth((y-hem+4)/8);
    if(y>1150)rear[p+3]=Math.round(mask[i]*opacity*smooth((y-hem+45)/35)*(1-hidden*smooth((y-1480)/50)));
    data[p+3]=Math.round(mask[i]*opacity*front*(1-.45*centre*smooth((y-1220)/80)));
  }
  const raw={width,height,channels:4};
  for(const [source,suffix] of [[data,''],[rear,'-back']]){
    const base=await sharp(source,{raw:info}).resize(width+58,height,{fit:'fill'}).extract({left:30,top:0,width,height}).raw().toBuffer();
    for(const pose of Object.keys(poses)){
      const pixels=pose==='straight'?base:Buffer.alloc(base.length);
      if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
      await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/CLT071'+suffix+'.png');
    }
  }
}
build();
