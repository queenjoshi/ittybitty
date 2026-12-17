const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP017.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx=straight.left.x-441, dy=straight.left.y-538;
  for(let y=330;y<805;y++) for(let x=383;x<768;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    const j=4*((y+dy)*width+x+dx);
    const pointing=x>=670 && y<489;
    const chin=x>=463 && x<=584 && y>=450 && y<=562 && (y<544 || x<=511);
    const glove=(chin || pointing) && r>=b-8 && b>70 && Math.abs(r-g)<55;
    const yellow=r>b+45 && g>b+22;
    const wrist=yellow && ((x>=461 && x<=492 && y>529 && y<564) || (x>=682 && x<740 && y>475 && y<495));
    if(!glove && !wrist) {
      if(y<475 || (y<485 && x<670) || (y>776 && yellow)) continue;
      if(y<544 && x>438 && x<659 && yellow && !layers.jacket[j-width*4+3]) continue;
    }
    source.copy(glove || wrist ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP017-'+name+'.png');
}
build();
