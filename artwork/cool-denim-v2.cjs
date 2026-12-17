const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');
async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP009-v2.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 447;
  const dy = straight.left.y - 550;
  for (let y=378;y<814;y++) for(let x=317;x<785;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    const raised=x<424 && y<529;
    if (!raised && (y<482 || (x>490 && x<620 && y<518))) continue;
    const yellow=r>b+50 && g>b+25;
    if (yellow && ((y<540 && x>430 && x<685 && !layers.jacket[4*((y+dy-1)*width+x+dx)+3]) || y>781)) continue;
    const hip=x>=662 && x<=730 && y>=651 && y<=746;
    const glove=(raised || hip) && r>=b-7 && b>65 && Math.abs(r-g)<52 && Math.abs(g-b)<55;
    const target=glove || (hip && yellow && y<678) ? layers.front : layers.jacket;
    source.copy(target,4*((y+dy)*width+x+dx),i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP009-v2-'+name+'.png');
}
build();
