const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP007.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),back:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 436;
  const dy = straight.left.y - 541;
  for (let y=258;y<808;y++) for (let x=225;x<762;x++) {
    // Exclude the reference mouth above the neckline for independent faces.
    if(y<515 && x>=505 && x<=590) continue;
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if (a<15) continue;
    const yellow=r>b+55 && g>b+25;
    let target=layers.jacket;
    if(y<342 && x<320 && yellow) target=layers.back;
    else if(y<479 && x<403) {
      if(y<321 || x<251 || (y<350 && x>346)) continue;
      if(y<445 || (y<469 && r>=b-6 && b>95)) target=layers.front;
      else if(yellow) target=layers.back;
    } else if(y<474 || (y<543 && x>=436 && x<=659 && yellow) || (y>783 && yellow)) continue;
    else if(y>=657 && y<=751 && x>=642 && x<=709 && r>=b-8 && b>70 && Math.abs(r-g)<45) target=layers.front;
    const j=4*((y+dy)*width+x+dx);
    source.copy(target,j,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP007-'+name+'.png');
}
build();
