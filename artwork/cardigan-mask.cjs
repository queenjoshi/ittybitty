const sharp=require('sharp');

module.exports=async function cleanKnit(out,source,{width,height,top,hem,dx,n}){
  // Remove isolated matte specks while preserving Glitch's floating light trails.
  const alpha=await sharp(out,{raw:{width,height,channels:4}}).extractChannel('alpha').median(3).raw().toBuffer();
  for(let y=top;y<hem;y++)for(let x=100;x<990;x++){
    if(n===4 && y<585 && (x<432 || x>684))continue;
    const i=y*width+x;
    if(alpha[i]<16)out[4*i+3]=0;
    else if(alpha[i]>245 && out[4*i+3]>128)out[4*i+3]=255;
  }
  // Restore enclosed shadows from the original knit. Elbow openings are
  // much larger, and the hologram has deliberately transparent details.
  const seen=new Uint8Array(width*height);
  for(let y=top;y<hem;y++)for(let x=100;x<990;x++){
    const start=y*width+x;
    if(seen[start] || out[start*4+3]>128)continue;
    const region=[start];
    seen[start]=1;
    for(let j=0;j<region.length;j++){
      const p=region[j];
      for(const q of [p-1,p+1,p-width,p+width]){
        if(q<top*width || q>=hem*width || seen[q] || out[q*4+3]>128)continue;
        seen[q]=1;
        region.push(q);
      }
    }
    if(region.length>500 || (n===4 && y<585))continue;
    for(const p of region){
      source.copy(out,p*4,(p-dx)*4,(p-dx)*4+3);
      out[p*4+3]=255;
    }
  }
}
