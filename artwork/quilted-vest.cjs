const sharp=require('sharp');
const {canvas,poses}=require('./anchors.json');
const {width,height}=canvas;

async function makeVest(){
  const {data,info}=await sharp('artwork/originals/quilted-vest.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==width || info.height!==height)throw Error('Unexpected reference dimensions');
  const mask=Buffer.alloc(data.length);
  for(let y=605;y<=1075;y++)for(let x=430;x<=708;x++){
    const i=4*(width*y+x);
    const [r,g,b,a]=data.subarray(i,i+4);
    if(!a)continue;
    // Keep the silver zip and the quilted fabric, excluding the yellow
    // pencil, arm and the light glove resting against the right pocket.
    if((y<673 || y>1058 || x<469 || x>662) &&
       (Math.max(r,g,b)-Math.min(r,g,b)>23 || (x>666 && y>833 && y<969 && r>115)))continue;
    data.copy(mask,i,i,i+4);
  }
  // Discard tiny disconnected flecks where the source glove meets the waist.
  for(let y=815;y<970;y++){
    let outside=false;
    for(let x=660;x<=708;x++){
      const i=4*(width*y+x)+3;
      if(!mask[i])outside=true;
      if(outside)mask[i]=0;
    }
  }
  for(const [pose,{left,right}] of Object.entries(poses)){
    const dx=Math.round((left.x+right.x)/2)-569,dy=left.y-666;
    const output=Buffer.alloc(mask.length);
    for(let y=605;y<=1075;y++){
      const start=4*(width*y+430);
      mask.copy(output,start+4*(dy*width+dx),start,start+4*279);
    }
    await sharp(output,{raw:{width,height,channels:4}}).png().toFile('public/itty/clothing/'+pose+'/CLT064.png');
  }
}
makeVest();
