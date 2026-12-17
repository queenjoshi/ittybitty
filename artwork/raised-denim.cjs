const sharp = require('sharp');
const {canvas:{width,height}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT062.png').raw().toBuffer();
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <path d="M309 401 Q346 396 375 368 Q389 372 397 403 L429 463 Q436 482 445 489
    C455 489 484 521 506 536 Q553 555 604 536 L663 488 Q677 469 689 442
    L705 405 Q709 380 724 369 Q751 392 790 401 L778 439
    Q738 524 688 603 L684 640 L692 659 L686 668 L697 767 L703 807
    L673 818 L672 827 C636 847 481 850 431 828 L432 817 L399 805
    L405 763 L422 666 L416 658 L426 639 L425 604 Q368 519 322 441 Z"/>
  </svg>`)).ensureAlpha().raw().toBuffer();
  const pixels=Buffer.alloc(source.length);
  for(let y=368;y<846;y++) for(let x=308;x<792;x++){
    const i=4*(y*width+x);
    const alpha=Math.min(source[i+3],mask[i+3]);
    if(!alpha) continue;
    const [r,g,b]=source.subarray(i,i+3);
    if((y>816 || (y<548 && x>420 && x<682)) && r>b+65 && g>b+35) continue;
    const j=4*(y*width+x+10);
    source.copy(pixels,j,i,i+3);
    pixels[j+3]=alpha;
  }
  await sharp(pixels,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT062.png');
}
build();
