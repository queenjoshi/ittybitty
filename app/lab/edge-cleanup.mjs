import {createSurface} from './drawing.mjs';

// Work on temporary canvas copies only. Keep soft shadows and illustration
// details separate from the yellow matte left by the original pencil.
function copy(image){
  const canvas=createSurface();
  canvas.width=image.width;
  canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  return ctx;
}

export function cleanMaster(ctx){
  const frame=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height-36);
  const {data,width}=frame;
  // WebP alpha ringing can occur hundreds of pixels away on tilted masters.
  for(let i=3;i<data.length;i+=4){
    if(!data[i]||data[i]>=128)continue;
    if(data[i]<12 || Math.max(data[i-4],data[i+4],data[i-width*4]||0,data[i+width*4]||0)<128)data[i]=0;
  }
  ctx.putImageData(frame,0,0);
}

function gold(d,i){
  return d[i]>d[i+1]*1.04 && d[i+1]>d[i+2]+22 && d[i+2]<d[i+1]*.65;
}

export function cleanFace(image,expression,pose){
  if(!image)return image;
  const ctx=copy(image);
  const frame=ctx.getImageData(300,250,530,365);
  const d=frame.data;
  const source=d.slice();
  const steps=[4,-4,4*frame.width,-4*frame.width];
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const [r,g,b]=[d[i],d[i+1],d[i+2]];
    if(d[i+3]<10 || (r>155 && g>90 && g-b>30 && r>=g-4 && b<g*.76 && steps.some(step=>source[i+step*9+3]<64)))d[i+3]=0;
    // Keep the teeth, but discard the pale extraction line under Fierce's tongue.
    if(expression==='EXP003' && pose==='left' && 250+Math.floor(i/4/530)>507 && g>140 && b>100 && r-g<55)d[i+3]=0;
  }
  ctx.putImageData(frame,300,250);
  return ctx.canvas;
}

// Join the split passes only where a rear arm and a foreground glove
// oppose each other. Never bridge two fingers or two sides of an elbow.
export function joinCuffs(rear,front,width){
  const stride=4*width;
  const source=rear.slice();
  const steps=[4,-4,stride,-stride];
  for(let i=stride*12;i<rear.length-stride*12;i+=4){
    if(source[i+3]<210 || front[i+3]>128)continue;
    for(const step of steps){
      if(source[i+step+3]>=210)continue;
      for(let n=1;n<=12;n++){
        const j=i+n*step;
        if(front[j+3]>=210){
          for(let k=1;k<=n;k++){
            const p=i+k*step;
            if(rear[p+3]>240)continue;
            rear[p]=rear[i];rear[p+1]=rear[i+1];rear[p+2]=rear[i+2];rear[p+3]=255;
          }
          break;
        }
        if(source[j+3]>=210)break;
      }
    }
  }
}

export function cleanArms(back,front,shadeFront){
  if(!back||!front)return [back,front];
  const rear=copy(back),hands=copy(front);
  const w=back.width,h=back.height;
  const a=rear.getImageData(0,0,w,h),b=hands.getImageData(0,0,w,h);
  const d=b.data;
  const mask=d.slice();
  joinCuffs(a.data,d,w);
  const original=a.data.slice();
  const steps=[4,-4,4*w,-4*w];
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    // Discard dark antialiasing remnants where the two arm cuts overlap.
    if(d[i+3]<10 || (shadeFront && d[i+3]<100 && d[i]<155 && original[i+3]>240)){d[i+3]=0;continue;}
    if(gold(d,i)){
      // Some cuffs include a strip of barrel paint. Keep the wrist on
      // the arm pass so it inherits the same pigment as the forearm.
      const nearArm=!shadeFront && steps.some(step=>{
        for(let n=0;n<=12;n++)if(original[i+n*step+3]>128)return true;
        return false;
      });
      if(nearArm){
        if(a.data[i+3]<d[i+3])a.data.set(d.subarray(i,i+4),i);
        d[i+3]=0;
      }else if(steps.some(step=>{
        const distance=Math.abs(step)===4 && !gold(mask,i-4*w*10) ? 7 : 1;
        const glove=i+step*Math.max(4,distance);
        return mask[i-step*distance+3]<100 && d[glove+3]>180 && d[glove+2]>110;
      }))d[i+3]=0;
    }
  }
  joinCuffs(a.data,d,w);
  rear.putImageData(a,0,0);
  hands.putImageData(b,0,0);
  return [rear.canvas,hands.canvas];
}
