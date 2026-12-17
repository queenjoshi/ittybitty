const sharp = require('sharp');
const {canvas:{width,height},poses:{straight}} = require('./anchors.json');

async function build() {
  const source = await sharp('artwork/originals/clothing/straight/CLT004-EXP004.png').ensureAlpha().raw().toBuffer();
  const outline = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <path d="M328 580 Q380 600 380 535 Q397 535 407 553 L424 536 L422 528 L434 508 L442 486
      L505 536 Q554 566 603 537 L668 487 L688 535 L685 540 L705 594 L724 587
      Q702 618 742 646 L766 641 Q751 681 683 678 L703 798 L684 811 L684 825
      Q557 860 415 824 L416 807 L398 798 L422 671 L416 666 L426 646
      Q387 646 365 619 Q333 615 328 580Z"/>
  </svg>`)).ensureAlpha().raw().toBuffer();
  const layers = {jacket:Buffer.alloc(source.length),back:Buffer.alloc(source.length),front:Buffer.alloc(source.length)};
  const dx = straight.left.x - 443;
  const dy = straight.left.y - 559;
  for(let y=275;y<846;y++) for(let x=130;x<950;x++) {
    const i=4*(y*width+x);
    if(!source[i+3]) continue;
    const [r,g,b]=source.subarray(i,i+3);
    const centre=x>=439 && x<=669;
    const barrel = (y>807 || (centre && y<553)) && r>b+60 && g>b+30;
    let target;
    if(outline[i+3]>=128 && !barrel) target=layers.jacket;
    else if(!centre && y<692 && (x<435 || x>672)) {
      // Glowing halos sit behind the pencil. The mechanical hands remain
      // separate so glove controls cannot recolour the jacket or its crest.
      if(y<330 && x>410 || y<401 && x>660) continue;
      target = (x<439 && y>=354 && y<588 && x>=238 && x<=438 ||
        x>709 && y>=514 && y<648 && x<=894) && source[i+3]>230 ? layers.front : layers.back;
    } else continue;
    source.copy(target,4*((y+dy)*width+x+dx),i,i+4);
  }
  for(const [name,data] of Object.entries(layers)) {
    await sharp(data,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/straight/CLT004-EXP004-'+name+'.png');
  }
}
build();
