const sharp=require('sharp');
const {canvas}=require('./anchors.json');
const poses={straight:[562,166,0,0.99],left:[464,166,-12,0.96],right:[659,166,12,0.96]};
async function build(){
  const silhouette=`M400 250 Q401 232 413 222 Q425 157 485 110 C477 51 520 17 573 16 C634 18 669 74 648 126 Q686 166 687 224 Q703 242 695 276 Q701 333 661 347 L664 315 C657 261 447 256 437 310 L440 346 Q395 327 400 250Z`;
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402"><path d="${silhouette}"/></svg>`);
  const cap=await sharp('artwork/originals/headwear/HDW005.png').composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  for(const [pose,[x,y,angle,scale]] of Object.entries(poses)){
    const tile=await sharp(cap).extract({left:341,top:0,width:420,height:360}).resize(Math.round(420*scale),Math.round(340*scale),{fit:"fill"}).png().toBuffer();
    const {data,info}=await sharp(tile).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    const layer=await sharp({create:{...canvas,channels:4,background:'#0000'}}).composite([{input:data,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}]).png().toBuffer();
    await sharp(layer).toFile('public/itty/headwear/HDW005-'+pose+'.png');
    const preview=await sharp('public/itty/'+pose+'.webp').composite([{input:{create:{width:canvas.width,height:190,channels:4,background:'#fff'}},left:0,top:0,blend:'dest-out'},{input:layer}]).png().toBuffer();
    await sharp(preview).extract({left:x-215,top:0,width:430,height:390}).flatten({background:'#483857'}).toFile('/tmp/'+pose+'beanie.png');
  }
}
build();
