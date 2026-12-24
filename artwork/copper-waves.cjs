const sharp=require('sharp');
const {canvas:{width,height}}=require('./anchors.json');
const smooth=x=>{const t=Math.max(0,Math.min(x,1));return t*t*(3-2*t)};

async function build(){
  const {data,info}=await sharp('artwork/originals/copper-waves.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width;
  if(w!==1312 || info.height!==1632)throw Error('Unexpected copper reference');
  const path='M405 478 Q465 316 523 304 C568 273 623 264 655 313 Q710 298 789 324 L900 478 L805 499 Q775 454 750 408 Q723 327 657 335 Q578 328 561 410 L504 504Z';
  const fringe=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1312" height="1632"><path fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  const front=Buffer.alloc(data.length),back=Buffer.alloc(data.length);
  for(let y=265;y<1260;y++)for(let x=250;x<1070;x++){
    const i=(y*w+x)*4;
    const [r,g,b]=data.subarray(i,i+3);
    const alpha=x<516 || x>796 ? smooth((249-g)/108) : 1;
    if(fringe[i/4] && !(g>1.7*b+22 && g>92 && y>380)){
      data.copy(front,i,i,i+3);
      front[i+3]=Math.round(alpha*fringe[i/4]);
    }
    const side=x<656?-1:1,dist=Math.abs(x-656);
    if(y<283)continue;
    // Use the inner curls below the hands to continue the hair behind the arms.
    const blend=smooth((y-563)/68)*smooth((948-y)/45)*smooth((305-dist)/58);
    // Continue the strand direction into the area hidden by the barrel.
    const dx=Math.max(145,dist);
    const shift=Math.max(0,145-dist);
    const sourceY=y+Math.round(shift*1.35*smooth((y-300)/65)*smooth((1150-y)/120));
    const j=(sourceY*w+656+side*dx)*4;
    const sy=Math.round(913+(y-563)*.42);
    const k=(sy*w+656+side*(dx+6))*4;
    for(let c=0;c<3;c++)back[i+c]=Math.round(data[j+c]*(1-blend)+data[k+c]*blend);
    const edge=smooth((250-back[i+1])/95)*smooth((back[i]-back[i+2])/36);
    const taper=smooth((dist-76)/38)*smooth((y-284-Math.max(0,dist-133)*.8)/10);
    back[i+3]=Math.round(255*Math.max(edge,blend,smooth((125-back[i+1])/62))*taper*(1-smooth((y-1110)/60)*smooth((151-dist)/17)));
  }
  for(const [part,pixels] of Object.entries({front,back})){
    await sharp(pixels,{raw:info}).resize(width,height,{fit:'fill'}).png().toFile('public/itty/hair/straight/copper-waves-'+part+'.png');
  }
}
build();
