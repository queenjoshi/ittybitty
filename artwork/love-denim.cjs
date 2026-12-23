const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP016.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),back:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 446;
  const dy = straight.left.y - 554;
  for(let y=320;y<810;y++) for(let x=333;x<792;x++) {
    // Exclude the reference mouth above the neckline for independent faces.
    if(y<532 && x>=510 && x<=612) continue;
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<15) continue;
    const j=4*((y+dy)*width+x+dx);
    const side=x<445 || x>670;
    const yellow=r>b+45 && g>b+22;
    // Keep heart highlights independent of the glove palette.
    if(y<430 || (y<455 && r>g+35 && !yellow)) {
      if((x<430 || x>680) && !yellow) source.copy(layers.back,j,i,i+4);
      continue;
    }
    if(y<505 && (!side || yellow)) continue;
    if(y<560 && yellow && !layers.jacket[j-width*4+3]) continue;
    if(y>781 && yellow) continue;
    const glove=side && y<573 && (y<505 || (r>=b-9 && b>60 && Math.abs(r-g)<55));
    source.copy(glove ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP016-'+name+'.png');
}
build();
