const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP015.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = Math.round((straight.left.x+straight.right.x)/2)-553;
  const dy = straight.left.y-548;
  for(let y=482;y<857;y++) for(let x=377;x<727;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    const j=4*((y+dy)*width+x+dx);
    const yellow=r>b+45 && g>b+22;
    if(y<541 && yellow && !layers.jacket[j-width*4+3]) continue;
    const hand=y>=729 && (x<459 || x>=650) && r>=b-7 && b>55 && Math.abs(r-g)<55;
    if(!hand && (y>805 || (y>788 && yellow))) continue;
    source.copy(hand ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP015-'+name+'.png');
}
build();
