import sharp from 'sharp';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const {canvas,poses}=JSON.parse(fs.readFileSync('artwork/anchors.json'));
const source='artwork/originals/clothing/straight/chill-puffer.png';
const raw={...canvas,channels:4};
const pieces=await Promise.all([0,896].map(left=>sharp(source)
  .extract({left,top:0,width:640,height:1024}).resize(201,321,{fit:'fill'}).png().toBuffer()));

for(const [pose,anchor] of Object.entries(poses)){
  const base=fs.readFileSync('public/itty/'+anchor.master);
  assert.equal(createHash('sha256').update(base).digest('hex'),anchor.sha256);
  // Cuffs pass behind the barrel. Shift the upper ends along the local tilt.
  const tilt=pose==='left'?-1:pose==='right'?1:0;
  const original=await sharp({create:{...raw,background:'#0000'}}).composite([
    {input:pieces[0],left:anchor.left.x-151,top:anchor.left.y-208},
    {input:pieces[1],left:anchor.right.x-50,top:anchor.right.y-208}
  ]).raw().toBuffer();
  // Keep shoulder pixels fixed while the knitted ends follow the barrel.
  const sleeves=Buffer.from(original);
  for(let y=350;y<700;y++){
    const tiltShift=tilt*Math.max(0,Math.min(32,(569-y)*.205));
    const row=y*raw.width*4;
    for(let x=140;x<980;x++){
      const bend=Math.max(0,Math.min(1,(y-440)/165));
      const shift=tiltShift+(x<561?1:-1)*(24*bend*bend*(3-2*bend)-6*(1-bend));
      const u=x-shift,i=Math.floor(u),f=u-i;
      for(let c=0;c<4;c++){
        const j=row+i*4+c;
        sleeves[row+x*4+c]=Math.round(original[j]*(1-f)+original[j+4]*f);
      }
    }
  }
  for(const {x,y} of [anchor.left,anchor.right])assert(sleeves[(y*raw.width+x)*4+3]>220,pose);
  await sharp(sleeves,{raw}).png().toFile('public/itty/clothing/'+pose+'/chill-puffer-sleeves.png');
}
