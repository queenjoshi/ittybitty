const sharp = require('sharp');
const {canvas:{width,height}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP014.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  // Align the hands just below the existing grin ending at row 503.
  const dx=1, dy=32;
  for(let y=473;y<823;y++) for(let x=395;x<724;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    const j=4*((y+dy)*width+x+dx);
    const hand=y<=596 && x>=492 && x<=625 && r>=b-8 && b>65 && Math.abs(r-g)<54;
    const mark=y<=511 && (x>=482 && x<=519 || x>=598 && x<=634) && b>80 && g>165;
    const yellow=r>b+45 && g>b+22;
    const wrist=yellow && y>=554 && y<=600 && (x>=491 && x<=524 || x>=596 && x<=633);
    if(!hand && !mark && !wrist) {
      if(y<496 || y>790 && yellow) continue;
      if(y<541 && x>=450 && x<=671 && yellow && !layers.jacket[j-width*4+3]) continue;
    }
    source.copy(hand || mark || wrist ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP014-'+name+'.png');
}
build();
