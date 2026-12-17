const sharp = require('sharp');
const fs = require('node:fs');
const {canvas} = require('./anchors.json');
const {poses} = require('../app/lab/expressions.json').find(e => e.id === 'EXP010');

async function build() {
  const glasses = await sharp('artwork/originals/eyes/designer-shades.png')
    .resize({width:266}).png().toBuffer();
  // Only the brow strip from the approved face, above the first eye pixels.
  const brows = await sharp('public'+poses.straight.src)
    .extract({left:451,top:314,width:220,height:56}).png().toBuffer();
  const clear = {r:0,g:0,b:0,alpha:0};
  const pair = await sharp({create:{width:280,height:180,channels:4,background:clear}})
    .composite([{input:brows,left:30,top:0},{input:glasses,left:7,top:36}])
    .png().toBuffer();
  for(const [pose,x,y,angle] of [['left',510,390,-12],['straight',561,390,-7],['right',613,390,10]]){
    const {data,info} = await sharp(pair).rotate(angle,{background:clear}).png().toBuffer({resolveWithObject:true});
    const dir='public/itty/eyes/'+pose;
    fs.mkdirSync(dir,{recursive:true});
    await sharp({create:{...canvas,channels:4,background:clear}})
      .composite([{input:data,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}])
      .png().toFile(dir+'/designer-shades.png');
  }
}
build();
