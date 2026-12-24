const sharp=require('sharp');
const {canvas:{width,height}}=require('./anchors.json');
const smooth=x=>{const t=Math.max(0,Math.min(x,1));return t*t*(3-2*t)};

async function build(){
  const {data,info}=await sharp('artwork/originals/auburn-waves.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width;
  if(w!==1408 || info.height!==1760)throw Error('Unexpected auburn reference');
  const path='M434 508 L440 410 L556 365 Q588 333 696 333 Q806 331 854 361 L990 497 L910 506 L845 476 Q786 449 749 438 Q703 432 677 379 Q651 432 605 453 L557 492Z';
  const fringe=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1408" height="1760"><path fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  const front=Buffer.alloc(data.length),back=Buffer.alloc(data.length);
  for(let y=330;y<1530;y++)for(let x=130;x<1270;x++){
    const i=(y*w+x)*4;
    const [r,g,b]=data.subarray(i,i+3);
    const alpha=smooth((249-g)/140)*smooth((r-b)/38);
    if(fringe[i/4] && !(g>1.75*b+18 && g>95)){
      data.copy(front,i,i,i+3);
      front[i+3]=Math.round(alpha*fringe[i/4]);
    }
    if(y<364 || (y<481 && x>=559 && x<=847))continue;
    const side=x<704?-1:1,dist=Math.abs(x-704);
    // Blend uninterrupted locks from below the gloves behind the arm openings.
    const blend=smooth((y-570)/91)*smooth((1060-y)/100)*smooth((344-dist)/72);
    const dx=Math.max(158,dist);
    const j=(y*w+704+side*dx)*4;
    const sy=Math.round(974+(y-595)*.77+12*Math.sin(dist/36));
    const k=(sy*w+704+side*Math.max(159,dx+Math.round(14*Math.sin(y/48))))*4;
    for(let c=0;c<3;c++)back[i+c]=Math.round(data[j+c]*(1-blend)+(blend?data[k+c]*blend:0));
    const edge=smooth((249-back[i+1])/140)*smooth((back[i]-back[i+2])/38);
    const opacity=y<1340 ? Math.max(edge,blend,dist<190?1:0) : edge;
    const taper=smooth((dist-80)/60)*smooth((y-364)/85)*smooth((1525-y)/45);
    back[i+3]=Math.round(255*opacity*taper*(1-smooth((y-1340)/55)*smooth((194-dist)/34)));
  }
  for(const [part,pixels] of Object.entries({front,back})){
    await sharp(pixels,{raw:info}).resize(width,height,{fit:'fill'}).png().toFile('public/itty/hair/straight/auburn-waves-'+part+'.png');
  }
}
build();
