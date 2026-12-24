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
    if(y<511 && x>470 && x<640 && (x<526 || x>598))continue;
    if(y<521 && x>470 && x<520)continue;
    const yellow=r>b+45 && g>b+22;
    const wrist=yellow && y>=554 && y<=600 && (x>=491 && x<=524 || x>=596 && x<=633);
    if(y<547 && x>470 && x<640 && yellow)continue;
    if(!hand && !wrist) {
      if(y<496 || y>790 && yellow) continue;
      if(y<541 && x>=450 && x<=671 && yellow && !layers.jacket[j-width*4+3]) continue;
    }
    source.copy(hand || wrist ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP014-'+name+'.png');
}
build();
