const sharp=require('sharp'),assert=require('node:assert/strict');
const {canvas,poses}=require('./anchors.json');
const expressions=require('../app/lab/expressions.json');
const sheet='artwork/originals/clothing/straight/puffer-fit.png';
const raw={...canvas,channels:4};
async function build(pose,name,index){
  const entry=expressions[index].poses[pose];
  const back=[],front=[];
  const L=poses[pose].left.x-452,R=poses[pose].right.x-672;
  async function add(layers,left,top,width,height,w,h,x,y,flip=false,angle=0){
    const crop=await sharp(sheet).extract({left,top,width,height}).resize(w,h,{fit:'fill'}).flop(flip).png().toBuffer();
    const {data,info}=await sharp(crop).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    const input=left===1268 ? await sharp(data).composite([{input:Buffer.from('<svg width="153" height="163" xmlns="http://www.w3.org/2000/svg"><rect width="153" height="163" rx="59"/></svg>'),blend:"dest-in"}]).png().toBuffer() : data;
    layers.push({input,left:Math.round(x+(w-info.width)/2),top:Math.round(y+(h-info.height)/2)});
  }
  if(name==='focused'){
    await add(back,1707,211,358,414,165,198,330+L,530,true);
    await add(back,1707,211,358,414,185,217,626+R,529);
    await add(front,1268,202,287,366,153,163,371+L,565);
  }else{
    if(name==='glitch'){
      // Preserve the holograms while removing the bare metal forearms behind the cuffs.
      const fx=await sharp('public'+entry.backSrc).raw().toBuffer();
      for(let y=0;y<raw.height;y++)for(let x=0;x<raw.width;x++){
        const i=4*(y*raw.width+x);
        const distance=x<561 ? Math.max(y-570,Math.min(x-365-L,y-522)) : Math.max(y-657,Math.min(729+R-x,y-530));
        fx[i+3]*=Math.max(0,Math.min(1,-distance/18));
      }
      back.push({input:fx,raw});
      await add(back,654,199,370,360,210,178,286+L,495,false,-25);
      await add(back,654,199,370,360,205,167,615+R,530,true,49);
    }else{
      await add(back,654,199,370,360,234,200,266+L,460,false,-6);
      await add(back,654,199,370,360,234,200,623+R,460,true,6);
    }
  }
  const gloves=await sharp('public'+entry.frontSrc).raw().toBuffer();
  if(name==='focused')for(let j=0;j<gloves.length;j+=4){
    if(gloves[j]-gloves[j+2]>56 && gloves[j+1]-gloves[j+2]>10)gloves[j+3]=0;
  }
  if(name==='focused'){
    // Align each glove independently to its knitted cuff.
    for(const [left,width,dx,dy] of [[0,630,-3,0],[630,492,0,31]]){
      const input=await sharp(gloves,{raw}).extract({left,top:400,width,height:420}).png().toBuffer();
      front.push({input,left:left+dx,top:400+dy});
    }
  }else front.push({input:gloves,raw});
  for(const [part,layers] of Object.entries({back,front})){
    const buf=await sharp({create:{...raw,background:'#0000'}}).composite(layers).raw().toBuffer();
    if(part==='back')for(const {x,y} of [poses[pose].left,poses[pose].right])assert(buf[4*(y*raw.width+x)+3]>220,name+x);
    await sharp(buf,{raw}).png().toFile('public/itty/clothing/'+pose+'/'+name+'-puffer-'+part+'.png');
  }
}
(async()=>{for(const pose of Object.keys(poses))for(const [i,name] of ['fierce','glitch','focused'].entries())await build(pose,name,i+2)})();
