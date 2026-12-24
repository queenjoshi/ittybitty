const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');
const clamp=v=>Math.max(0,Math.min(1,v));

async function build(){
  const {data,info}=await sharp('artwork/originals/midnight-stars.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width;
  if(w!==1312 || info.height!==1632)throw Error('Unexpected Midnight Stars reference');
  const original=Buffer.from(data);
  const rear=Buffer.alloc(data.length);
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const path='M524 701 C531 645 592 645 655 680 C718 642 780 650 790 703 Q789 820 794 867 L800 901 L1050 1390 L999 1540 H400 L390 1390 L516 901 Q527 842 525 796Z';
  const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1312" height="1632"><path fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  // Follow the train across the hidden centre instead of fading rectangular strips.
  const hemPath='M390 1120 H1020 V1460 L926 1483 Q875 1507 826 1518 Q800 1531 751 1525 Q738 1533 686 1530 Q625 1535 590 1516 Q550 1521 513 1501 L400 1470Z';
  const train=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1312" height="1632"><path fill="white" d="${hemPath}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  for(let i=0;i<mask.length;i++){
    const x=i%w,y=Math.floor(i/w),p=4*i;
    data[p+3]=0;
    if(!mask[i])continue;
    const sample=(sx,sy)=>4*(Math.round(sy)*w+Math.round(sx));
    const mix=(a,b,f)=>Math.round(a+(b-a)*f);
    // Continue the waist under the gloves from the intact pleats below.
    const glove=smooth((y-780)/22)*smooth((921-y)/26)*smooth((Math.abs(x-655)-99)/12);
    // Compress the side panels gradually so no single border pixel stretches into a stripe.
    const inset=smooth((y-694)/46)*smooth((909-y)/46);
    const side=x<655?Math.max(0,565-x)*.24:-Math.max(0,x-750)*.25;
    const inner=sample(x+side*inset,y);
    const waist=sample(x,905+(y-780)*.88);
    const hem=1301+Math.max(0,574-x)*.65+Math.max(0,x-574)*.46;
    const centre=smooth((x-515)/29)*smooth((802-x)/43);
    const fold=centre*smooth((y-1210)/42);
    const mesh=sample(x,y-156);
    // The train passes behind the barrel. Extend the dark lining inside the pencil silhouette.
    const lining=sample(x,978+(y-1210)*.72);
    const hidden=smooth((x-520)/21)*smooth((797-x)/31)*smooth((y-1210)/48);
    for(let c=0;c<3;c++){
      const fabric=mix(original[inner+c],original[waist+c],glove);
      rear[p+c]=mix(fabric,Math.min(110,original[lining+c])*.42+[4,7,22][c],hidden);
      data[p+c]=mix(fabric,original[mesh+c],fold);
    }
    // Only the side mesh is translucent. Keep highlights inside the satin opaque.
    const outer=smooth((y-900)/20)*Math.max(smooth((515-x)/14),smooth((x-800)/14),smooth((y-1430)/45));
    // Separate the white backdrop by blue chroma. Keep the sheer folds
    // continuous even where the gold specks are brighter than the mesh.
    const opacity=1-outer*(1-Math.max(smooth((252-rear[p+1])/130),
      .48*smooth((rear[p+2]-rear[p])/32)));
    const front=1-smooth((y-hem+4)/8);
    if(y>1150)rear[p+3]=Math.round(mask[i]*opacity*train[i]/255*smooth((y-hem+125)/65)*(1-.35*hidden*smooth((y-1480)/48)));
    data[p+3]=Math.round(mask[i]*opacity*front*(1-.22*centre*smooth((y-1230)/80)));
  }
  // Fill isolated transparent flecks from gold reflections without growing the silhouette.
  for(const layer of [data,rear]){
    const alpha=Buffer.alloc(mask.length);
    for(let i=0;i<alpha.length;i++)alpha[i]=layer[4*i+3];
    for(let i=w;i<alpha.length-w;i++){
      const across=Math.min(alpha[i-1],alpha[i+1]);
      const down=Math.min(alpha[i-w],alpha[i+w]);
      if(Math.min(across,down)>240)layer[i*4+3]=Math.max(alpha[i],across,down);
    }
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
