const sharp=require('sharp');
const {canvas}=require('./anchors.json');
const poses={straight:[562,161,0,0.964],left:[458,153,-12,0.95],right:[666,153,12,0.95]};
async function build(){
  const silhouette=`M378 250 Q382 221 422 195 Q434 77 546 66 C545 44 594 44 593 68 Q702 87 700 211 L700 249 Q700 266 683 276 Q685 235 660 224 C603 287 555 198 481 201 Q431 205 436 260 Q382 283 378 250 Z`;
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402"><path d="${silhouette}"/></svg>`);
  const cap=await sharp('artwork/originals/headwear/HDW002.png').composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  for(const [pose,[x,y,angle,scale]] of Object.entries(poses)){
    const tile=await sharp(cap).extract({left:369,top:40,width:380,height:320}).resize(Math.round(380*scale)).png().toBuffer();
    const {data,info}=await sharp(tile).rotate(angle,{background:'#0000'}).png().toBuffer({resolveWithObject:true});
    const layer=await sharp({create:{...canvas,channels:4,background:'#0000'}}).composite([{input:data,left:Math.round(x-info.width/2),top:Math.round(y-info.height/2)}]).png().toBuffer();
    await sharp(layer).toFile('public/itty/headwear/HDW002-'+pose+'.png');
    const preview=await sharp('public/itty/'+pose+'.webp').composite([{input:layer}]).png().toBuffer();
    await sharp(preview).extract({left:x-215,top:0,width:430,height:330}).flatten({background:'#483857'}).toFile('/tmp/'+pose+'cap.png');
  }
}
build();
