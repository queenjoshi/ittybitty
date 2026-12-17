const sharp = require('sharp');
const fs = require('node:fs');
const {canvas} = require('./anchors.json');
const clear = {r:0,g:0,b:0,alpha:0};

async function build(){
  // Rounded closed line with a shallow dip and a translucent lower rim.
  // No barrel colour in the highlight, so it follows the selected finish.
  const mouth=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="32">
    <g fill="none" stroke-linecap="round">
      <path d="M15 21 Q48 26 81 21" stroke="#521c08" opacity=".14" stroke-width="4"/>
      <path d="M10 12 Q48 15 86 12" stroke="#542109" opacity=".16" stroke-width="6"/>
      <path d="M10 16 Q48 20 86 16" stroke="white" opacity=".8" stroke-width="2.6"/>
      <path d="M11 12 Q48 15 85 12" stroke="#170e0b" stroke-width="4.2"/>
    </g>
  </svg>`);
  for(const [pose,x,angle] of [['straight',561,0],['left',527,-9],['right',595,9]]){
    const {data,info}=await sharp(mouth).rotate(angle,{background:clear}).png().toBuffer({resolveWithObject:true});
    const left=Math.round(x-info.width/2),top=Math.round(507-info.height/2);
    const layer=sharp({create:{...canvas,channels:4,background:clear}}).composite([{input:data,left,top}]);
    const pixels=await layer.clone().raw().toBuffer();
    const base=await sharp('public/itty/'+pose+'.webp').ensureAlpha().raw().toBuffer();
    const wink=await sharp('public/itty/eyes/'+pose+'/wink-with-mouth.png').raw().toBuffer();
    for(let i=3;i<pixels.length;i+=4){
      if(pixels[i]>10 && (base[i]<240 || wink[i]>10)) throw Error('Neutral alignment: '+pose);
    }
    const dir='public/itty/mouths/'+pose;
    fs.mkdirSync(dir,{recursive:true});
    await layer.png().toFile(dir+'/neutral.png');
  }
}
build();
