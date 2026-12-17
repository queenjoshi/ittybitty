const sharp=require('sharp');
const assert=require('node:assert/strict');
const {canvas}=require('./anchors.json');
const background='#0000';
async function build(){
  const source=await sharp('public/itty/expressions/straight/EXP001-reference/face.png')
    .extract({left:441,top:318,width:240,height:240}).png().toBuffer();
  for(const [pose,x,angle] of [['left',517,-10],['right',604,10]]){
    const {data,info}=await sharp(source).rotate(angle,{background}).png().toBuffer({resolveWithObject:true});
    const face=sharp({create:{...canvas,channels:4,background}}).composite([
      {input:data,left:x-Math.floor(info.width/2),top:438-Math.floor(info.height/2)}
    ]);
    const pixels=await face.clone().raw().toBuffer();
    const base=await sharp('public/itty/'+pose+'.webp').ensureAlpha().raw().toBuffer();
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>10)assert(base[i]>240,pose);
    await face.png().toFile('public/itty/expressions/'+pose+'/EXP001-reference/chill-face.png');
  }
}
build();
