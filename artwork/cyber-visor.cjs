const sharp = require('sharp');
const {canvas} = require('./anchors.json');
const clear = {r:0,g:0,b:0,alpha:0};

async function build() {
  const visor = await sharp('artwork/originals/eyes/cyber-visor.png').resize(310).png().toBuffer();
  for(const [pose,x,angle,dx] of [['straight',561,0,0],['left',516,-9,-10],['right',605,9,10]]){
    const {data,info} = await sharp(visor).rotate(angle,{background:clear}).png().toBuffer({resolveWithObject:true});
    // Raise the visor when a separate mouth occupies the lower face.
    for(const [name,cx,cy] of [['cyber-visor',x,434],['cyber-visor-with-mouth',x+dx,382]]){
      const left=Math.round(cx-info.width/2), top=Math.round(cy-info.height/2);
      await sharp({create:{...canvas,channels:4,background:clear}})
        .composite([{input:data,left,top}]).png().toFile('public/itty/eyes/'+pose+'/'+name+'.png');
    }
  }
}
build();
