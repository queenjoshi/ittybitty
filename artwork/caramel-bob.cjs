const sharp=require('sharp');
const {canvas:{width,height}}=require('./anchors.json');

// Keep the side locks behind the arms and the curved tips in front of the shoulders.
async function build(){
  const {data,info}=await sharp('artwork/originals/caramel-bob.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1312 || info.height!==1632)throw Error('Unexpected bob reference');
  const silhouette=`M410 610 L410 310 L522 331 L522 345
    C550 304 741 298 791 346 L791 329 L906 315 L906 610
    L823 656 Q793 669 755 661 Q731 654 721 624
    C757 634 792 601 785 460 L737 376
    Q688 448 615 433 Q603 426 581 437 Q557 448 532 451
    C521 550 523 581 555 611 Q566 629 589 622 Q580 680 494 655 Z`;
  const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1312" height="1632"><path fill="white" d="${silhouette}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  const front=Buffer.alloc(data.length),back=Buffer.alloc(data.length);
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue;
    const x=i%info.width,y=Math.floor(i/info.width),p=i*4;
    const r=data[p],g=data[p+1];
    const outside=x<523 || x>790;
    const alpha=outside ? Math.min(1,Math.max(0,(248-g)/116)) :
      y>580 ? Math.min(1,Math.max(0,(r*.72-g+8)/20)) : 1;
    // Keep the reference lashes out of the swept fringe.
    const lift=19*Math.max(0,1-((x-571)/80)**2)**2*Math.min(1,Math.max(0,(y-398)/37));
    const source=p-4*info.width*Math.floor(lift);
    const fraction=lift-Math.floor(lift);
    // Continue the dark inner lock across the reference pencil's edge.
    const lock=x>=517 && x<=536 && y>465 && y<609;
    const mix=lock ? Math.min(1,(y-465)/30,(609-y)/24,(x-517)/7,(536-x)/7) : 0;
    for(let c=0;c<3;c++){
      const strand=data[source+c]*(1-fraction)+data[source+c-4*info.width]*fraction;
      front[p+c]=Math.round(strand*(1-mix)+data[p-4*16+c]*mix);
    }
    front[p+3]=Math.round(mask[i]*alpha);
  }
  // Continue the temple locks behind the barrel, allowing for both tilts.
  for(let y=322;y<630;y++)for(const sign of [-1,1]){
    const outer=Math.round(149+16*Math.sin(Math.PI*(y-330)/300));
    for(let d=92;d<outer;d++){
      const i=4*(y*info.width+656+sign*d);
      const j=4*(y*info.width+656+sign*Math.round(outer+(outer-d)*.32));
      if(y<382){
        // Keep the curved crown tucked behind the ferrule on both tilts.
        const source=4*(Math.max(y,366)*info.width+656+sign*148);
        data.copy(back,i,source,source+3);
        back[i+3]=Math.round(255*Math.max(0,Math.min(1,(y-317-Math.max(0,d-125)*.86)/4,(outer-d)/3)));
      }else front.copy(back,i,j,j+4);
    }
  }
  for(const [part,pixels] of Object.entries({front,back})){
    await sharp(pixels,{raw:info}).resize(width,height,{fit:'fill'}).png().toFile('public/itty/hair/straight/caramel-bob-'+part+'.png');
  }
}
build();
