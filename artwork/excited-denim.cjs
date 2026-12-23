const sharp = require('sharp');
const {canvas:{width,height}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP010.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  // The supplied face and shoulder line already align with the straight master.
  for (let y=273;y<845;y++) for (let x=320;x<797;x++) {
    // Exclude the reference mouth above the neckline for independent faces.
    if(y<548 && x>=520 && x<=602) continue;
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if (a<20) continue;
    const accent=y<414 && ((x>=347 && x<=433) || (x>=681 && x<=768));
    const hand=y>=437 && y<=586 && ((x>=354 && x<=460) || (x>=657 && x<=761));
    const glove=hand && r>=b-10 && b>70 && Math.abs(r-g)<52 && Math.abs(g-b)<55;
    const wrist=hand && y>=550 && (x<410 || x>700) && r>b+55 && g>b+25;
    if (!accent && !glove && !wrist) {
      if (y<524 || (y<572 && x>440 && x<677 && r>b+40 && g>b+20)) continue;
      if (y>815 && r>b+55 && g>b+25) continue;
    }
    const target=accent || glove || wrist ? layers.front : layers.jacket;
    source.copy(target,i,i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP010-'+name+'.png');
}
build();
