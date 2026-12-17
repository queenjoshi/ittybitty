const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP012.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 445;
  const dy = straight.left.y - 548;
  for (let y=188;y<818;y++) for (let x=336;x<800;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if (a<20) continue;
    const marks=y<328 && x>=688 && (y<304 || x>735);
    const raised=y>=311 && y<=432 && x>=651 && x<=754;
    const hip=y>=648 && y<=749 && x>=380 && x<=456;
    const glove=(raised || hip) && r>=b-8 && b>65 && Math.abs(r-g)<52 && Math.abs(g-b)<55;
    if (!marks && !glove) {
      if (y<408 || (y<483 && x<696)) continue;
      if ((y<541 && x<680 && !layers.jacket[4*((y+dy-1)*width+x+dx)+3] || y>782) && r>b+50 && g>b+25) continue;
    }
    const target=marks || glove ? layers.front : layers.jacket;
    source.copy(target,4*((y+dy)*width+x+dx),i,i+4);
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP012-'+name+'.png');
}
build();
