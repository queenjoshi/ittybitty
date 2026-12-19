import sharp from 'sharp';
import {parts} from './golden-samurai-masks.mjs';
import {mkdir} from 'node:fs/promises';
const dir='public/itty/samurai/', dest=dir+'straight/';
await mkdir(dest,{recursive:true});
const width=1122,height=1402;
const base='public/itty/straight.webp';
const costume=parts.slice(0,-1).map(([name])=>name);
const scale=1.65, left=136, top=-180;
const raw={width:512,height:1024,channels:4};
const whole=await sharp(dir+'golden-shib.png').raw().toBuffer();
const outfit=Buffer.alloc(whole.length);
for(const name of costume){
  const input=await sharp(dir+name+'.png').raw().toBuffer();
  for(let i=0;i<input.length;i++)outfit[i]|=input[i];
}
async function fit(input,file){
  const w=Math.round(512*scale);
  await sharp(input,{raw}).resize(w,w*2).extract({left:0,top:-top,width:w,height})
    .extend({left,right:width-left-w,top:0,bottom:0,background:'#00000000'}).png().toFile(dest+file+'.png');
}
const aura=await sharp(dir+'Golden aura.png').raw().toBuffer();
for(let y=709;y<1024;y++)for(let x=0;x<512;x++){
  if(y>=815 || Math.abs(x-256)<Math.max(0,74-(y-709)*.45))aura.fill(0,(y*512+x)*4,(y*512+x+1)*4);
}
await fit(aura,'Golden aura');
await fit(outfit,'Costume');
// Assign each fitted pixel to a single piece to prevent hairline seams.
const fitted=await sharp(dest+'Costume.png').raw().toBuffer();
const owners=new Uint8Array(width*height),coverage=new Uint8Array(width*height);
for(const [index,name] of costume.entries()){
  await fit(await sharp(dir+name+'.png').raw().toBuffer(),name);
  const channel=await sharp(dest+name+'.png').extractChannel(3).raw().toBuffer();
  for(let i=0;i<owners.length;i++)if(channel[i]>coverage[i]){
    coverage[i]=channel[i];owners[i]=index;
  }
}
for(const [index,name] of costume.entries()){
  const piece=Buffer.alloc(fitted.length);
  for(let i=0;i<owners.length;i++)if(owners[i]===index)fitted.copy(piece,i*4,i*4,i*4+4);
  await sharp(piece,{raw:{width,height,channels:4}}).png().toFile(dest+name+'.png');
}
await sharp(base).png().toFile(dest+'Base pencil.png');
await sharp(dest+'Golden aura.png').composite([{input:base},{input:dest+'Costume.png'}]).png().toFile(dest+'Full look.png');
