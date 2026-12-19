import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';
import {projectOutfit} from '../app/lab/pose-outfit.mjs';
import {layers} from '../app/lab/samurai.mjs';
const root='public/itty/samurai/',width=1122,height=1402,raw={width,height,channels:4};
for(const pose of ['left','right']){
  const dir=root+pose+'/';
  await mkdir(dir,{recursive:true});
  async function project(name){
    const pixels=await sharp(root+'straight/'+name+'.png').raw().toBuffer();
    const output=Buffer.alloc(pixels.length);
    projectOutfit(pixels,output,width,height,pose);
    return output;
  }
  const combined=await project('Costume');
  const owners=new Uint8Array(width*height),alpha=new Uint8Array(width*height);
  for(const [i,name] of layers.entries()){
    const data=await project(name);
    if(name==='Golden aura'){
      await sharp(data,{raw}).png().toFile(dir+name+'.png');
      continue;
    }
    for(let j=0;j<owners.length;j++)if(data[j*4+3]>alpha[j]){
      owners[j]=i;alpha[j]=data[j*4+3];
    }
  }
  for(const [i,name] of layers.entries()){
    if(name==='Golden aura')continue;
    const piece=Buffer.alloc(combined.length);
    for(let j=0;j<owners.length;j++)if(owners[j]===i)combined.copy(piece,4*j,4*j,4*j+4);
    await sharp(piece,{raw}).png().toFile(dir+name+'.png');
  }
}
