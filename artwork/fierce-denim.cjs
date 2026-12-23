const sharp = require('sharp');
const {canvas:{width,height}} = require('./anchors.json');
const dir = 'public/itty/clothing/straight/';

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT061.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket: Buffer.alloc(source.length), wrists: Buffer.alloc(source.length), gloves: Buffer.alloc(source.length)};
  // Whole-pixel placement on the straight master. Separate the raised
  // wrists and gloves so finish and glove controls do not tint the denim.
  for (let y=378;y<=852;y++) for (let x=287;x<=811;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if (a<32) continue;
    const side=x<420 || x>682;
    // Exclude the reference mouth above the neckline.
    if (!side && (y<484 || (x>=495 && x<=600 && y<523))) continue;
    if (!side && (y<557 || y>815) && r>b+40 && g>b+25) continue;
    let target=layers.jacket;
    if (side && y<540) {
      if (y<506 && (y<498 || b>g-50 && r>b-5 && r>100)) target=layers.gloves;
      else if (r>b+40 && g>b+25) target=layers.wrists;
    }
    const j=4*((y+12)*width+x+13);
    source.copy(target,j,i,i+4);
  }
  for (const [name, data] of Object.entries(layers)) {
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile(dir+'CLT061-'+name+'.png');
  }
}
build();
