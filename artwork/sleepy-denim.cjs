const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP020.png').ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx=straight.left.x-443, dy=straight.left.y-530;
  for(let y=422;y<799;y++) for(let x=375;x<768;x++) {
    const i=4*(y*width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    const j=4*((y+dy)*width+x+dx);
    const raised=x>=446 && x<=564 && y<541 && (y<524 || x<503);
    const lowered=x>=664 && y>=657 && y<=755;
    const glove=(raised || lowered) && r>=b-8 && b>70 && Math.abs(r-g)<53 && r-b<55;
    const yellow=r>b+45 && g>b+22;
    const wrist=yellow && ((x>=444 && x<=480 && y>505 && y<546) || (x>=682 && y>650 && y<675));
    if(!glove && !wrist) {
      if(y<479 || (x<448 && y<497) || (y>765 && yellow)) continue;
      if(x>=490 && x<=590 && y<516) continue;
      if(y<532 && x>=445 && x<=658 && yellow && !layers.jacket[j-width*4+3]) continue;
    }
    source.copy(glove || wrist ? layers.front : layers.jacket,j,i,i+4);
  }
  // Carry the shaded side seam to the barrel below the raised elbow.
  for(let y=626;y<695;y++){
    let x=470;
    while(x>443 && layers.jacket[4*(y*width+x-1)+3]>235)x--;
    for(let col=x-1;col>=Math.round(450-4*Math.cos((y-650)/15)+Math.max(0,y-672)*.4);col--){
      const p=4*(y*width+col),q=4*(y*width+2*x-col);
      layers.jacket.copy(layers.jacket,p,q,q+4);
    }
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP020-'+name+'.png');
}
build();
