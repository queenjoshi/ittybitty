const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP009-collar.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 444;
  const dy = straight.left.y - 550;
  // Trace the continuous neckline, keeping the original lapels and their shadows.
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <path d="M302 375 H413 L421 514 L433 512 L442 485 L449 484
      C457 498 481 505 502 529 Q554 550 601 528
      C624 505 653 499 662 479 L669 481 L679 508 L696 524
      L783 574 V817 H302 Z"/>
  </svg>`)).ensureAlpha().raw().toBuffer();
  for (let y=375;y<817;y++) for (let x=302;x<783;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    const alpha=Math.min(a,mask[i+3]);
    if (alpha<20) continue;
    const neckline=y<542 && x>430 && x<680 && !layers.jacket[4*((y+dy-1)*width+x+dx)+3];
    if ((neckline || y>785) && r>b+50 && g>b+25) continue;
    const raised=x<420 && y<525;
    const hip=x>=655 && x<=722 && y>=650 && y<=742;
    const glove=(hip || raised) && r>=b-6 && b>65 && Math.abs(r-g)<52 && Math.abs(g-b)<55;
    const target=glove ? layers.front : layers.jacket;
    const j=4*((y+dy)*width+x+dx);
    source.copy(target,j,i,i+3);
    target[j+3]=alpha;
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP009-'+name+'.png');
}
build();
