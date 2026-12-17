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
const sheet='artwork/originals/clothing/straight/hype-puffer.png';
const badge=await verified(logo.file,logo.sha256).resize(65,65,{fit:'contain',background:'#0000'}).png().toBuffer();
const torso=await sharp('artwork/originals/clothing/straight/puffer-rolled.png')
  .extract({left:56,top:70,width:880,height:1410}).resize(352,556,{fit:'fill'}).png().toBuffer();
const straight=await sharp({create:{...raw,background:'#0000'}}).composite([
  {input:torso,left:385,top:464},{input:badge,left:608,top:615}
]).raw().toBuffer();
// Hype gloves are translated with each shoulder. Keep both cuffs in that same space.
for(const [pose,anchor] of Object.entries(poses)){
  const base=await verified(anchor.master,anchor.sha256).ensureAlpha().raw().toBuffer();
  const pixels=new Uint8ClampedArray(straight);
  if(pose!=='straight'){
    pixels.fill(0);
    projectOutfit(straight,pixels,raw.width,raw.height,pose);
  }
  // Hide the inner back of the rolled collar behind the locked barrel.
  for(let y=420;y<570;y++)for(let x=360;x<760;x++){
    const i=4*(y*raw.width+x)+3;
    const u=x-(pose==='straight'?561:pose==='left'?527:595);
    const slope=pose==='straight'?0:pose==='left'?-.15:.15;
    if(y<544+slope*u-.0019*u*u)pixels[i]*=1-base[i]/255;
  }
  const prefix='public/itty/clothing/'+pose+'/hype-puffer';
  await sharp(pixels,{raw}).png().toFile(prefix+'.png');
  // Only the exposed yellow wrist below the original white glove is covered.
  const gloves=await sharp('public/itty/expressions/'+pose+'/EXP002/arms-front.png').raw().toBuffer();
  for(let i=4*raw.width*350;i<gloves.length;i+=4){
    if(gloves[i]-gloves[i+2]>56 && gloves[i+1]>gloves[i+2]+10) gloves[i+3]=0;
  }
  await sharp(gloves,{raw}).png().toFile(prefix+'-gloves.png');
  const sleeves=[];
  for(const side of ['left','right']){
    const {x,y}=anchor[side], left=side==='left';
    const piece=await sharp(sheet).extract({left:left?166:1404,top:209,width:204,height:617})
      .resize(120,265,{fit:'fill'}).png().toBuffer();
    const {data,info}=await sharp(piece).rotate(left?-30:30,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    sleeves.push({input:data,left:Math.round(x+(left?-42:46)-info.width/2),top:Math.round(y-76-info.height/2)});
  }
  const back=await sharp({create:{...raw,background:'#0000'}}).composite(sleeves).raw().toBuffer();
  for(const {x,y} of [anchor.left,anchor.right])assert(back[(y*raw.width+x)*4+3]>240);
  await sharp(back,{raw}).png().toFile(prefix+'-sleeves.png');
}
