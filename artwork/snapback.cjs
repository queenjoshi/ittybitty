const sharp=require('sharp');
const {canvas}=require('./anchors.json');
const poses={straight:[562,169,0,0.96],left:[461,164,-12,0.93],right:[663,164,12,0.93]};
async function build(){
  const silhouette=`M363 197 Q363 175 415 163 C421 63 452 36 559 28 C563 14 600 22 599 36 C677 58 710 118 704 195 Q701 251 678 263 L676 225 C616 183 467 175 432 211 L432 241 Q365 226 363 197Z`;
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402"><path d="${silhouette}"/></svg>`);
  const cap=await sharp('artwork/originals/headwear/HDW003.png').composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  for(const [pose,[x,y,angle,scale]] of Object.entries(poses)){
    const tile=await sharp(cap).extract({left:345,top:0,width:420,height:360}).resize(Math.round(420*scale)).png().toBuffer();
    const {data,info}=await sharp(tile).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    const layer=await sharp({create:{...canvas,channels:4,background:'#0000'}}).composite([{input:data,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}]).png().toBuffer();
    await sharp(layer).toFile('public/itty/headwear/HDW003-'+pose+'.png');
    const preview=await sharp('public/itty/'+pose+'.webp').composite([{input:layer}]).png().toBuffer();
    await sharp(preview).extract({left:x-215,top:0,width:430,height:330}).flatten({background:'#483857'}).toFile('/tmp/'+pose+'snap.png');
  }
}
build();
