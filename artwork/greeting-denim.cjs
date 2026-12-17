const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP019.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx=straight.left.x-446, dy=straight.left.y-553;
  for(let y=304;y<814;y++) for(let x=220;x<780;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    const j=4*((y+dy)*width+x+dx);
    const yellow=r>b+45 && g>b+22;
    if(y<490 && x>=400) continue;
    if(y<535 && x>=510 && x<=616) continue;
    if(y<553 && x>=445 && x<=676 && yellow && !layers.jacket[j-width*4+3]) continue;
    if(y>775 && yellow) continue;
    const waving=x<390 && y<466;
    const hip=x>=658 && x<733 && y>=662 && y<=760;
    const glove=(waving || hip) && r>=b-8 && b>65 && Math.abs(r-g)<54;
    if(y<420 && !glove) continue;
    const wrist=hip && y<697 && yellow;
    source.copy(glove || wrist ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP019-'+name+'.png');
}
build();
