const sharp = require('sharp');
const {canvas:{width,height}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT063.png').ensureAlpha().raw().toBuffer();
  const outline = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <path d="M393 387 Q416 399 429 434 L403 456 L430 483 L445 466
    Q470 488 501 516 Q550 537 599 516 L655 466 L670 484 L698 457
    L672 434 Q683 403 707 387 Q725 389 735 405
    Q795 429 761 479 Q731 523 682 569 L674 615 L683 637 L677 645
    L696 784 L676 792 L675 808 Q552 844 423 807 L423 793 L402 784
    L421 644 L416 636 L427 614 L419 570 Q372 524 338 475
    Q308 434 365 403 Q378 391 393 387Z"/>
  </svg>`)).ensureAlpha().raw().toBuffer();
  const pixels = Buffer.alloc(source.length);
  for(let y=386;y<830;y++) for(let x=320;x<780;x++){
    const i=4*(y*width+x);
    const alpha=Math.min(source[i+3],outline[i+3]);
    if(!alpha) continue;
    const [r,g,b]=source.subarray(i,i+3);
    if((y>792 || (y<530 && x>430 && x<670)) && r>b+60 && g>b+35) continue;
    const j=4*((y+34)*width+x+12);
    source.copy(pixels,j,i,i+3);
    pixels[j+3]=alpha;
  }
  await sharp(pixels,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT063.png');
}
build();
