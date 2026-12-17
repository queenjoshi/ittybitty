const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP006.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),back:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 440;
  const dy = straight.left.y - 553;
  for (let y=365;y<850;y++) for (let x=325;x<775;x++) {
    const i=4*(y*width+x);
    const [r,g,b]=source.subarray(i,i+3);
    const distance=Math.abs(x-550);
    const yellow=r>b+50 && g>b+25;
    let target=layers.jacket;
    if (y<482) {
      if (x>=439 && x<662) continue;
      if (y<416 || (y<448 && distance<133) || (y<447 && yellow && distance<168)) {
        target=yellow ? layers.back : layers.front;
      }
    } else if (y<547 && distance<112 && yellow) continue;
    else if (y>821 && yellow) continue;
    // Preserve dark seams and embroidery inside the fabric. Fade only the
    // outer black matte and the open spaces between the arms and collar.
    const interior = y>=550 && y<=822 && distance<122;
    const alpha=interior ? 255 : Math.min(255,Math.max(0,(Math.max(r,g,b)-13)*13));
    if(!alpha) continue;
    const j=4*((y+dy)*width+x+dx);
    source.copy(target,j,i,i+3);
    target[j+3]=alpha;
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP006-'+name+'.png');
}
build();
