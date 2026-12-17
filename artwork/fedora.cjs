const sharp=require('sharp');
const {canvas}=require('./anchors.json');
const poses={straight:[562,168,0,1],left:[464,163,-12,0.96],right:[658,163,12,0.96]};
async function build(){
  const silhouette=`M328 274 Q328 237 412 231 L420 203 L425 198 C480 38 502 99 578 105 L612 92 Q640 90 677 214 L684 217 L689 264 C779 282 783 331 660 355 L660 282 Q531 260 438 251 L438 344 Q333 309 328 274Z`;
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402"><path d="${silhouette}"/></svg>`);
  const cap=await sharp('artwork/originals/headwear/HDW007.png').composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  for(const [pose,[x,y,angle,scale]] of Object.entries(poses)){
    const tile=await sharp(cap).extract({left:310,top:0,width:480,height:360}).resize(Math.round(480*scale),Math.round(360*scale),{fit:"fill"}).png().toBuffer();
    const {data,info}=await sharp(tile).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    const layer=await sharp({create:{...canvas,channels:4,background:'#0000'}}).composite([{input:data,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}]).png().toBuffer();
    await sharp(layer).toFile('public/itty/headwear/HDW007-'+pose+'.png');
    const preview=await sharp('public/itty/'+pose+'.webp').composite([{input:{create:{width:canvas.width,height:198,channels:4,background:'#fff'}},left:0,top:0,blend:'dest-out'},{input:layer}]).png().toBuffer();
    await sharp(preview).extract({left:x-250,top:0,width:500,height:390}).flatten({background:'#483857'}).toFile('/tmp/'+pose+'fedora.png');
  }
}
build();
