const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');
const clamp=v=>Math.max(0,Math.min(1,v));

async function build(){
  const {data,info}=await sharp('artwork/originals/ruby-velvet.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1408 || info.height!==1760)throw Error('Unexpected velvet reference size');
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const w=info.width;
  const mask=path=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1408" height="1760"><path fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  const outline=await mask(`M560 756 C568 694 639 698 701 733 C769 694 840 697 851 757
    C846 823 830 891 858 974 C922 1150 966 1370 1060 1452
    Q1120 1481 1091 1535 Q1082 1619 947 1629
    Q841 1690 802 1632 Q710 1669 607 1618
    Q486 1653 490 1568 C392 1550 401 1463 453 1439
    C502 1244 517 1081 553 968 C584 882 565 825 560 756Z`);
  const opening=await mask(`M505 1482 Q586 1466 584 1400 L584 1380 Q603 1353 644 1390 L665 1406
    Q751 1497 808 1496 Q832 1500 833 1540 L930 1590 V1700 H505Z`);
  const rear=Buffer.alloc(data.length);
  const index=(x,y)=>4*(y*w+x);
  // Locate the outer velvet edge, keeping the gold stars inside untouched.
  for(let y=970;y<1424;y++)for(const sign of [-1,1]){
    for(let x=704+sign*380;sign*(x-704)>0;x-=sign){
      const p=index(x,y);
      if(!outline[p/4])continue;
      if(data[p+1]<120)break;
      outline[p/4]=0;
    }
  }
  for(let i=0;i<outline.length;i++){
    const p=4*i,x=i%w,y=Math.floor(i/w);
    data[p+3]=0;
    if(!outline[i])continue;
    // Limit backdrop removal to the outside of the trim, preserving white fur highlights.
    if(y>=1424 && (x<451 || (x>1020 && data[p+1]>180))){
      const edge=x<451?1440+(451-x)*.48:1449+(x-1045)*.29;
      outline[i]=Math.round(outline[i]*smooth((y-edge+5)/8));
    }
    // Replace yellow pencil fringe only along the neckline, leaving interior gold intact.
    if(y<758 && data[p+1]>65 && data[p+2]<70 && !outline[i-5*w]){
      const inside=index(x+(x<704?3:-3),y+5);
      data.copy(data,p,inside,inside+3);
    }
    // Continue the pleats through the two glove silhouettes.
    const blend=smooth((y-808)/35)*smooth((1004-y)/37)*smooth((Math.abs(x-704)-98)/20);
    if(blend){
      const j=index(x,990+Math.round((y-808)*.85));
      for(let c=0;c<3;c++)data[p+c]=Math.round(data[p+c]*(1-blend)+data[j+c]*blend);
    }
    if(y>=1360){
      // The white trim belongs in front, while the lining curves behind the tip.
      // Sample intact lining and fur away from the pencil and folded front trim.
      // Keep both textures continuous across the entire exposed opening.
      const fill=smooth((x-558)/24)*smooth((844-x)/34);
      const edge=1573+28*smooth((x-583)/261)+4*Math.sin(x/19);
      const trim=smooth((y-edge+6)/12);
      const sx=580+Math.round(13*Math.sin(x/19));
      const lining=index(sx,1529+Math.round(28*Math.sin((y-1529)/32)));
      const fur=index(sx,1599+Math.round(15*Math.sin((y-edge-17)/15)));
      for(let c=0;c<3;c++){
        const continuation=data[lining+c]*(1-trim)+data[fur+c]*trim;
        rear[p+c]=Math.round(data[p+c]*(1-fill)+continuation*fill);
      }
      rear[p+3]=Math.round(outline[i]*smooth((y-1360)/12));
    }
    data[p+3]=Math.round(outline[i]*(1-opening[i]/255));
  }
  const raw={width,height,channels:4};
  for(const [source,suffix] of [[data,''],[rear,'-back']]){
    const base=await sharp(source,{raw:info}).resize(width+88,height,{fit:'fill'}).extract({left:45,top:0,width,height}).raw().toBuffer();
    for(const pose of Object.keys(poses)){
      const pixels=pose==='straight'?base:Buffer.alloc(base.length);
      if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
      await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/CLT072'+suffix+'.png');
    }
  }
}
build();
