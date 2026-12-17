const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP008.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 445;
  const dy = straight.left.y - 569;
  for (let y=513;y<874;y++) for (let x=320;x<792;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if (a<20) continue;
    if ((y<579 || y>851) && r>b+50 && g>b+25) continue;
    const hand = y>=709 && y<=811 && ((x>=380 && x<=450) || (x>=670 && x<=739))
      && r>=b-5 && b>65 && Math.abs(r-g)<52 && Math.abs(g-b)<55;
    const target=hand ? layers.front : layers.jacket;
    source.copy(target,4*((y+dy)*width+x+dx),i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP008-'+name+'.png');
}
build();
