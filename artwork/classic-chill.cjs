const sharp = require('sharp');
const {canvas:{width,height}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT002-fit.png').ensureAlpha().raw().toBuffer();
  const pixels = Buffer.alloc(width * height * 4);
  // Retain source RGB. Key out the black backdrop and yellow barrel only
  // above the collar and below the hem, keeping the gold embroidery intact.
  for (let y=500; y<=845; y++) {
    for (let x=375; x<=712; x++) {
      const i=4*(y*width+x);
      const g=source[i+1], b=source[i+2];
      const edge=(y>=575 && y<=795 && x>=465 && x<=630) ? 1 : Math.min(1, Math.max(0,(b-30)/70));
      const garment=y<575 || y>795 ? Math.min(1,Math.max(0,(b-g+42)/38)) : 1;
      const j=4*(y*width+x+14);
      source.copy(pixels,j,i,i+3);
      pixels[j+3]=Math.round(255*edge*garment);
    }
  }
  await sharp(pixels,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT002-fit.png');
}
build();
