import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base=await readFile('public/itty/straight.webp');
assert.equal(createHash('sha256').update(base).digest('hex'),JSON.parse(await readFile('artwork/anchors.json')).poses.straight.sha256);
const {data,info}=await sharp(process.argv[2]).raw().toBuffer({resolveWithObject:true});
const raw={width:1122,height:1402,channels:4};
assert.equal(info.width,raw.width);assert.equal(info.height,raw.height);assert.equal(info.channels,4);
// The cape lining sits behind the pencil, including when the armour moves down.
const lining='public/itty/samurai/straight/Pepe lining.png';
await sharp(process.argv[4]).resize(300,166,{fit:'fill'}).ensureAlpha()
  .extend({left:405,right:417,top:934,bottom:302,background:'#00000000'}).png().toFile(lining);
const overlays=[{input:lining,blend:'dest-over'}];
for(const [index,name] of ['Pepe head','Pepe armour'].entries()){
 const layer=Buffer.from(data);
 for(let i=0;i<data.length;i+=4){
   const y=Math.floor(i/4/raw.width);
   if(Number(y>=386)!==index||data[i+3]<12)layer.fill(0,i,i+4);
 }
 const input='public/itty/samurai/straight/'+name+'.png';

 // Use only the generated hands, preserving the rest of the fitted armour.
 if(index){
   for(const left of [353,657]){
     const patch=await sharp('artwork/pepe-hand-'+left+'.png').raw().toBuffer();
     for(let y=0;y<96;y++)for(let x=0;x<104;x++){
       const u=left===353?x:103-x;
       if(((u-52)/51)**2+((y-47)/46)**2>1)continue;
       const offset=((668+y)*raw.width+left+x)*4;
       if(layer[offset]>layer[offset+1]*1.3 && layer[offset+1]>layer[offset+2]*1.8 && y<49 && u<50)continue;
       const start=(y*104+x)*4;
       patch.copy(layer,offset,start,start+4);
     }
   }
 }
 const sprite=sharp(layer,{raw});
 if(!index)sprite.extract({left:0,top:0,width:1122,height:1397}).extend({top:5,bottom:0,left:0,right:0,background:'#00000000'});
 await sprite.png().toFile(input);
 overlays.push({input});
}
await sharp(base).composite(overlays).png().toFile(process.argv[3]);
