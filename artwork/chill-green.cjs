const sharp=require('sharp');
const {canvas:raw}=require('./anchors.json');

async function build() {
  const source=await sharp('artwork/originals/clothing/straight/CLT005-EXP001.png').raw().toBuffer();
  const outfit=Buffer.alloc(source.length);
  for(let y=360;y<816;y++) for(let x=315;x<794;x++) {
    const i=4*(y*raw.width+x);
    const [r,g,b,a]=source.subarray(i,i+4);
    if(a<20) continue;
    if(y<476 && x>=444 && x<667) continue;
    if(y<487 && x>490 && x<620) continue;
    if(y<545 && (y>=476 || x<441 || x>669) && x>=440 && x<=670 && r>g+15 && g>b+88) continue;
    if(y>792 && (g>b+66 || (r>g+20 && b<55))) continue;
    const j=4*((y+32)*raw.width+x+6);
    source.copy(outfit,j,i,i+4);
  }
  await sharp(outfit,{raw:{...raw,channels:4}}).png().toFile('public/itty/clothing/straight/CLT005-EXP001.png');
}
build();
