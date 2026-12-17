const sharp = require('sharp');
const fs = require('node:fs');
const {canvas} = require('./anchors.json');
const clear = {r:0,g:0,b:0,alpha:0};

async function build(){
  const snarl=await sharp('artwork/originals/mouths/feral-snarl.png').resize(160,120,{fit:'fill'}).png().toBuffer();
  for(const [pose,x,angle] of [['straight',561,0],['left',527,-9],['right',595,9]]){
    const {data,info}=await sharp(snarl).rotate(angle,{background:clear}).png().toBuffer({resolveWithObject:true});
    const left=Math.round(x-info.width/2),top=Math.round(508-info.height/2);
    const layer=sharp({create:{...canvas,channels:4,background:clear}}).composite([{input:data,left,top}]);
    const pixels=await layer.clone().raw().toBuffer();
    const base=await sharp('public/itty/'+pose+'.webp').ensureAlpha().raw().toBuffer();
    const wink=await sharp('public/itty/eyes/'+pose+'/wink-with-mouth.png').raw().toBuffer();
    for(let i=3;i<pixels.length;i+=4){
      if(pixels[i]>10 && (base[i]<240 || wink[i]>10)) throw Error('Feral Snarl alignment: '+pose);
    }
    const dir='public/itty/mouths/'+pose;
    fs.mkdirSync(dir,{recursive:true});
    await layer.png().toFile(dir+'/feral-snarl.png');
  }
}
build();
