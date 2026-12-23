const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP013.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 447;
  const dy = straight.left.y - 548;
  for (let y=451;y<815;y++) for (let x=250;x<854;x++) {
    // Exclude the reference mouth above the neckline for independent faces.
    if(y<511 && x>=530 && x<=582) continue;
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if (a<20) continue;
    const j=4*((y+dy)*width+x+dx);
    const hand=(x<416 || x>694) && y<578;
    const yellow=r>b+45 && g>b+22;
    if(!hand && (y<490 || (y>784 && yellow))) continue;
    if(y<548 && x>431 && x<680 && yellow && !layers.jacket[j-width*4+3]) continue;
    const glove=hand && (y<533 || (r>=b-8 && b>60 && Math.abs(r-g)<55));
    source.copy(glove || (hand && yellow) ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP013-'+name+'.png');
}
build();
