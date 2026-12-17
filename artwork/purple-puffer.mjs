import sharp from 'sharp';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {projectOutfit} from '../app/lab/pose-outfit.mjs';
const {canvas,poses,logo}=JSON.parse(fs.readFileSync('artwork/anchors.json'));
const raw={...canvas,channels:4};
const verified=(name,hash)=>{
  const bytes=fs.readFileSync('public/itty/'+name);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
  return sharp(bytes);
};
const badge=await verified(logo.file,logo.sha256).resize(62,62,{fit:'contain',background:'#0000'}).png().toBuffer();
// Hide the back of the collar behind the pencil, leaving the V open.
const coat=await sharp('artwork/originals/clothing/straight/purple-puffer.png')
  .resize(404,580,{fit:'fill'}).png().toBuffer();
const collar=Buffer.from(`<svg width="404" height="580" xmlns="http://www.w3.org/2000/svg">
  <path d="M88 0H316V28 Q305 53 202 58 Q99 53 88 28Z"/></svg>`);
const front=await sharp(coat).composite([{input:collar,blend:'dest-out'}]).png().toBuffer();
const straight=await sharp({create:{...raw,background:'#0000'}}).composite([
  {input:front,left:359,top:500},{input:badge,left:600,top:629}
]).raw().toBuffer();
for(const [pose,anchor] of Object.entries(poses)){
  const base=await verified(anchor.master,anchor.sha256).metadata();
  assert.equal(base.width,raw.width);
  assert.equal(base.height,raw.height);
  const pixels=new Uint8ClampedArray(straight);
  if(pose!=='straight'){
    pixels.fill(0);
    projectOutfit(straight,pixels,raw.width,raw.height,pose);
  }
  for(const {x,y} of [anchor.left,anchor.right]){
    const row=4*y*raw.width;
    assert(pixels[row+4*x+3]>128 && pixels[row+4*(x+(x<561?-40:40))+3]===0,pose);
  }
  await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/purple-puffer.png');
}
