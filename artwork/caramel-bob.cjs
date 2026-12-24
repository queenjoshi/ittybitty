const sharp=require('sharp');
const {canvas:{width,height}}=require('./anchors.json');

// Keep the side locks behind the arms and the curved tips in front of the shoulders.
async function build(){
  const {data,info}=await sharp('artwork/originals/caramel-bob.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1312 || info.height!==1632)throw Error('Unexpected bob reference');
  const silhouette=`M410 610 L410 310 L522 310 L522 345
    C550 304 741 298 791 346 L791 315 L906 315 L906 610
    L823 656 Q793 669 755 661 Q731 654 721 624
    C773 637 799 577 785 460 L737 376
    Q685 454 615 438 Q602 427 580 439 L532 452
    C519 551 522 631 589 622 Q580 680 494 655 Z`;
  const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1312" height="1632"><path fill="white" d="${silhouette}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  const front=Buffer.alloc(data.length),back=Buffer.alloc(data.length);
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue;
    const x=i%info.width,y=Math.floor(i/info.width),p=i*4;
    const r=data[p],g=data[p+1],b=data[p+2];
    const outside=x<523 || x>790;
    const alpha=outside ? Math.min(1,Math.max(0,(248-g)/116)) :
      y>580 ? Math.min(1,Math.max(0,(r*.72-g+8)/20)) : 1;
    // Overlap the two passes to prevent seams after pose projection.
    if(y>420 && y<613 && (x<510 || x>805)){
      data.copy(back,p,p,p+3);
      back[p+3]=Math.round(mask[i]*alpha);
      if(y>450 && y<600 && (x<490 || x>825))continue;
    }
    // Keep the reference lashes out of the swept fringe.
    const source=x>531 && x<616 && y>424 && r<68 ? p-4*info.width*14 : p;
    data.copy(front,p,source,source+3);
    front[p+3]=Math.round(mask[i]*alpha);
  }
  for(const [part,pixels] of Object.entries({front,back})){
    await sharp(pixels,{raw:info}).resize(width,height,{fit:'fill'}).png().toFile('public/itty/hair/straight/caramel-bob-'+part+'.png');
  }
}
build();
