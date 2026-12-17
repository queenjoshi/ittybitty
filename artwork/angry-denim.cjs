const sharp = require('sharp');
const {canvas:{width,height}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP011.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  // The crossed arms already share the master's origin. Keep the brass
  // buttons in the denim layer, outside the recolourable forearm mask.
  for (let y=477;y<825;y++) for (let x=403;x<716;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if (a<20) continue;
    const yellow=r>b+50 && g>b+25;
    if ((y<526 || y>794) && yellow) continue;
    const glove=y>=554 && y<=618 && ((x>=451 && x<=537 && y<=600) ||
      (x>=565 && x<=659)) && r>=b-8 && b>65 && Math.abs(r-g)<50 && Math.abs(g-b)<54;
    const arm=x>=521 && x<=600 && y>=575 && y<=651 && yellow;
    source.copy(glove || arm ? layers.front : layers.jacket,i,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP011-'+name+'.png');
}
build();
