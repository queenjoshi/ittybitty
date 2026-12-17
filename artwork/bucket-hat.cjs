const sharp=require('sharp');
const {canvas}=require('./anchors.json');
const poses={straight:[562,149,0,1],left:[459,145,-12,0.97],right:[663,145,12,0.97]};
async function build(){
  const silhouette=`M357 272 C355 247 397 222 410 198 C435 149 412 102 468 73 Q548 29 640 70 C697 99 670 143 694 207 L735 269 Q754 304 664 331 L664 243 Q545 196 438 228 L438 332 Q359 307 357 272Z`;
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402"><path d="${silhouette}"/></svg>`);
  const cap=await sharp('artwork/originals/headwear/HDW004.png').composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  for(const [pose,[x,y,angle,scale]] of Object.entries(poses)){
    const tile=await sharp(cap).extract({left:341,top:0,width:420,height:360}).resize(Math.round(420*scale)).png().toBuffer();
    const {data,info}=await sharp(tile).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    const layer=await sharp({create:{...canvas,channels:4,background:'#0000'}}).composite([{input:data,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}]).png().toBuffer();
    await sharp(layer).toFile('public/itty/headwear/HDW004-'+pose+'.png');
    const preview=await sharp('public/itty/'+pose+'.webp').composite([{input:layer}]).png().toBuffer();
    await sharp(preview).extract({left:x-215,top:0,width:430,height:330}).flatten({background:'#483857'}).toFile('/tmp/'+pose+'bucket.png');
  }
}
build();
