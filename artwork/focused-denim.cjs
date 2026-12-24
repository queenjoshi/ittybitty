const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP005.png').ensureAlpha().raw().toBuffer();
  const hands = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <path d="M450 565 L458 553 Q451 537 474 527 L471 450 H594 V490 L567 495
      L574 540 L547 561 L515 568 L509 586 L492 585 L483 598 Q462 589 450 565Z
      M683 695 Q714 701 735 729 L735 801 H685 Q662 780 672 724Z"/>
  </svg>`)).ensureAlpha().raw().toBuffer();
  const layers={jacket:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx=straight.left.x-444, dy=straight.left.y-545;
  for(let y=453;y<860;y++) for(let x=360;x<795;x++){
    const i=4*(y*width+x);
    const [r,g,b]=source.subarray(i,i+3);
    const wrist=x>=449 && x<495 && y>=551 && y<=597 && r>b+65 && g>b+40;
    const glove=hands[i+3]>0 && r>=b-8 && b>68 && Math.abs(r-g)<51 && Math.abs(g-b)<55;
    const front=glove||wrist;
    if(!front) {
      if(y<490 || (y<558 && x>440 && x<666 && r>b+35 && g>b+18)) continue;
      if(y>839 && r>b+55 && g>b+30) continue;
      if(y<552 && x>470 && x<595) continue;
    }
    // The inside elbow is black denim against black. Preserve the fold up to
    // the curved opening instead of keying its shadow as background.
    const sleeve=x>=675 && x<=782 && y>551+(x-676)*.7 && y<631+(x-676)*.36;
    const interior = sleeve || (x>=426 && x<=673 && y>=558 && y<=835);
    const alpha=interior ? 255 : Math.min(255,Math.max(0,(Math.max(r,g,b)-12)*9));
    if(!alpha) continue;
    const target=front?layers.front:layers.jacket;
    const j=4*((y+dy)*width+x+dx);
    source.copy(target,j,i,i+3);
    target[j+3]=alpha;
  }
  for(const [name,data] of Object.entries(layers))
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP005-'+name+'.png');
}
build();
