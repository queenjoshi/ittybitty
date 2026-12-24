const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP018.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx=straight.left.x-438, dy=straight.left.y-528;
  for(let y=277;y<789;y++) for(let x=285;x<800;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    const j=4*((y+dy)*width+x+dx);
    const yellow=r>b+45 && g>b+22;
    // Keep the purple neckline and both gold cuff buttons on the jacket.
    if(y<493 && x>=498 && x<=600) continue;
    if(y<462 && x>=433 && x<=659) continue;
    if(y<519 && x>=435 && x<=658 && yellow && !layers.jacket[j-width*4+3]) continue;
    if(y>755 && yellow) continue;
    const raised=y<441 && (x<415 || x>678);
    const glove=raised && r>=b-8 && b>65 && Math.abs(r-g)<54;
    const wrist=raised && y>=410 && yellow;
    // Include the narrow cuff rims and wrist shadows on both sides.
    if(y<409 && !glove && x>408 && x<684)continue;
    source.copy(glove || wrist ? layers.front : layers.jacket,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP018-'+name+'.png');
}
build();
