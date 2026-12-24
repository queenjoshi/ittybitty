import {createSurface} from './drawing.mjs';
import {shoulderAnchors} from './shoulder-anchors';

// Read only the upper torso. All coordinates refer to the locked 1122 × 1402 canvas.
export function fitCollar(ctx,pose,garment,face,mouth,lined) {
  const {left,right}=shoulderAnchors[pose];
  const center=Math.round((left.x+right.x)/2), x0=center-200, y0=390;
  const canvas=createSurface();
  canvas.width=400;canvas.height=360;
  const mask=canvas.getContext('2d',{willReadFrequently:true});
  mask.drawImage(garment,-x0,-y0);
  const cloth=mask.getImageData(0,0,400,360).data;
  const collar=new Int16Array(400).fill(750);
  const rims=[[],[]];
  ctx.save();
  ctx.globalCompositeOperation='destination-over';
  for(let y=0;y<360;y++){
    let last=-1;
    for(let x=0;x<400;x++){
      const i=4*(400*y+x);
      if(cloth[i+3]<130)continue;
      if(collar[x]===750)collar[x]=y+y0;
      // Bridge only the gap between an outer armhole rim and the torso.
      if(lined && y+y0>=490 && last>=0 && x-last>1 && x-last<85 && (x<135 || last>265)){
        const edge=x<135?i:i-4*(x-last);
        rims[Number(x>=135)].push([x0+last,x0+x,y0+y]);
        ctx.fillStyle='rgb('+[0,1,2].map(c=>Math.round(cloth[edge+c]*.48)).join(',')+')';
        ctx.fillRect(x0+last,y0+y,x-last+1,1);
      }
      last=x;
    }
  }
  // Some rims fade to transparent halfway down. Continue their inner seam.
  ctx.fillStyle='#221a2c';
  for(const rows of rims)for(let i=1;i<rows.length;i++){
    const [l,r,y]=rows[i-1], [left,right,next]=rows[i];
    if(next-y<2 || next-y>110)continue;
    ctx.beginPath();
    ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.lineTo(right,next);ctx.lineTo(left,next);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
  if(!face && !mouth)return;
  mask.clearRect(0,0,400,360);
  if(face)mask.drawImage(face,-x0,-y0);
  if(mouth)mask.drawImage(mouth,-x0,-y0);
  const features=mask.getImageData(0,0,400,210).data;
  const bottom=new Int16Array(400);
  for(let x=80;x<320;x++)for(let y=209;y>=0;y--){
    if(features[4*(400*y+x)+3]>100){bottom[x]=y+y0;break;}
  }
  const pivot=pose==='left'?510:pose==='right'?612:561;
  for(let step=0;step<=22;step++){
    const scale=1-step/100;
    const conflict=bottom.some((y,x)=>y && 300+(y-300)*scale+5>collar[Math.round(pivot-x0+(x+x0-pivot)*scale)]);
    if(!conflict || step===22){
      ctx.translate(pivot,300);ctx.scale(scale,scale);ctx.translate(-pivot,-300);
      return;
    }
  }
}
