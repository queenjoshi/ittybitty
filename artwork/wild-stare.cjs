const sharp = require('sharp');
const {canvas} = require('./anchors.json');
const clear = {r:0,g:0,b:0,alpha:0};

async function build() {
  const eyes = await sharp('artwork/originals/eyes/wild-stare.png').resize(220).png().toBuffer();
  // Match the reference when worn alone. Leave room for expression mouths.
  for(const [pose,x,angle,dx] of [['straight',561,0,0],['left',516,-9,-9],['right',604,9,9]]){
    const {data,info} = await sharp(eyes).rotate(angle,{background:clear}).png().toBuffer({resolveWithObject:true});
    for(const [name,cx,cy] of [['wild-stare',x,446],['wild-stare-with-mouth',x+dx,386]]){
      const left=Math.round(cx-info.width/2), top=Math.round(cy-info.height/2);
      const layer=sharp({create:{...canvas,channels:4,background:clear}}).composite([{input:data,left,top}]);
      const pixels=await layer.clone().raw().toBuffer();
      const base=await sharp('public/itty/'+pose+'.webp').ensureAlpha().raw().toBuffer();
      for(let i=3;i<pixels.length;i+=4){
        if(pixels[i]>10 && base[i]<240) throw Error('Outside barrel: '+pose+' '+name);
      }
      await layer.png().toFile('public/itty/eyes/'+pose+'/'+name+'.png');
    }
  }
}
build();
