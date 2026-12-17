const sharp=require('sharp');
const {canvas}=require('./anchors.json');
const poses={straight:[562,187,0,0.99],left:[474,183,-12,0.93],right:[649,183,12,0.93]};
async function build(){
  const silhouette=`M360 279 C373 229 470 133 558 117 C555 90 619 85 627 112 C743 126 778 234 714 301 Q708 326 669 334 L663 292 C655 282 625 285 583 279 Q478 269 453 290 L453 333 Q357 331 360 279Z`;
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402"><path d="${silhouette}"/></svg>`);
  const pixels=await sharp('artwork/originals/headwear/HDW006.png').ensureAlpha().raw().toBuffer();
  // Extend the shadow under the brim without carrying the reference body colour.
  for(let y=288;y<335;y++) for(let x=441;x<=677;x++){
    const i=4*(y*canvas.width+x);
    if(pixels[i]>pixels[i+2]+25) pixels.fill(9,i,i+3);
  }
  const cap=await sharp(pixels,{raw:{...canvas,channels:4}}).composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  for(const [pose,[x,y,angle,scale]] of Object.entries(poses)){
    const tile=await sharp(cap).extract({left:349,top:0,width:420,height:360}).resize(Math.round(420*scale),Math.round(360*scale),{fit:"fill"}).png().toBuffer();
    const {data,info}=await sharp(tile).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    const layer=await sharp({create:{...canvas,channels:4,background:'#0000'}}).composite([{input:data,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}]).png().toBuffer();
    await sharp(layer).toFile('public/itty/headwear/HDW006-'+pose+'.png');
    const preview=await sharp('public/itty/'+pose+'.webp').composite([{input:{create:{width:canvas.width,height:237,channels:4,background:'#fff'}},left:0,top:0,blend:'dest-out'},{input:layer}]).png().toBuffer();
    await sharp(preview).extract({left:x-215,top:0,width:430,height:390}).flatten({background:'#483857'}).toFile('/tmp/'+pose+'flat.png');
  }
}
build();
