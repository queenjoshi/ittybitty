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
    Q486 1653 490 1568 Q360 1544 453 1436
    C502 1244 517 1081 553 968 C584 882 565 825 560 756Z`);
  const opening=await mask(`M505 1482 Q586 1466 585 1400 Q592 1335 665 1406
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
    // Continue the pleats through the two glove silhouettes.
    const blend=smooth((y-808)/35)*smooth((1004-y)/37)*smooth((Math.abs(x-704)-98)/20);
    if(blend){
      const j=index(x,990+Math.round((y-808)*.85));
      for(let c=0;c<3;c++)data[p+c]=Math.round(data[p+c]*(1-blend)+data[j+c]*blend);
    }
    if(y>=1360 && x>570 && x<830 && data[p]-data[p+2]>72 && data[p+1]>62)opening[i]=255;
    if(y>=1360){
      // The white trim belongs in front, while the lining curves behind the tip.
      const depth=Math.min(x-580,818-x);
      const sx=x<704?575:829;
      const sample=index(sx,Math.max(1490,Math.min(y,1613)));
      const fill=smooth((depth+8)/14);
      const trim=smooth((y-1566-18*Math.sin((x-580)/75))/35);
      const lining=index(550+Math.round(20*Math.sin(x/18)),1498+Math.round((y-1360)*.24));
      const fur=index(540+Math.round(22*Math.sin(x/20)),1595+Math.round(8*Math.sin(y/16)));
      for(let c=0;c<3;c++){
        const continuation=data[lining+c]*(1-trim)+data[fur+c]*trim;
        const inner=data[sample+c]*(1-smooth(depth/24))+continuation*smooth(depth/24);
        rear[p+c]=Math.round(data[p+c]*(1-fill)+inner*fill);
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
