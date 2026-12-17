const sharp = require('sharp');
const fs = require('node:fs');
const {right: pose} = require('./anchors.json').poses;
const dir = 'public/itty/expressions/right/EXP001-upload';
const raw = {width:1122,height:1402,channels:4};
async function build() {
  const source = await sharp('artwork/originals/expressions/EXP001-right.png').raw().toBuffer();
  const base = await sharp('public/itty/right.webp').raw().toBuffer();
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402">
    <path d="M509 398 Q548 368 577 413 Q591 435 589 473 Q521 484 509 398Z
    M608 477 Q640 381 707 431 Q678 508 608 477Z
    M536 501 Q584 527 652 512 Q629 576 573 558 Q548 544 536 501Z"/></svg>`)).ensureAlpha().raw().toBuffer();
  const face=Buffer.alloc(source.length), back=Buffer.alloc(source.length), front=Buffer.alloc(source.length);
  for(let i=0;i<source.length;i+=4) {
    if(mask[i+3]) {
      source.copy(face,i,i,i+4);
      face[i+3]=Math.min(source[i+3],mask[i+3]);
    }
  }
  // Place each arm independently at the locked shoulder. Cuffs stay white.
  for(const [side,sx,sy] of [['left',472,592],['right',688,609]]) {
    const left=side==='left', anchor=pose[side];
    for(let y=428;y<=643;y++) for(let x=386;x<=807;x++) {
      const edge=left ? 496-(y-428)*.153 : 715-(y-428)*.162;
      if(left ? x>edge : x<edge) continue;
      const i=(y*raw.width+x)*4;
      const j=((y+anchor.y-sy)*raw.width+x+anchor.x-sx)*4;
      if(source[i+3]<60 || base[j+3]>250 && Math.abs(x-edge)>10) continue;
      const cuff=left ? y<507 && x>461 : y<530 && x<756;
      const glove=cuff && source[i+2]+75>source[i+1] && base[j+3]<128;
      source.copy(glove?front:back,j,i,i+4);
    }
  }
  fs.mkdirSync(dir,{recursive:true});
  for(const [name,data] of Object.entries({face,'arms-back':back,'arms-front':front}))
    await sharp(data,{raw}).png().toFile(dir+'/'+name+'.png');
}
build();
