import {createSurface} from './drawing.mjs';
// Distance from the centre line of the straight master, sampled every 50px
// from y=100 to y=1050 on the two tilted masters.
const offsets = [108,103,93,82,74,61,51,41,34,26,20,15,11,8,8,7,9,10,13,17];

export function resolveOutfit(poses, pose, expression, gestureId=expression?.id) {
  if (!poses || !expression) return;
  // Grin shares the Confident face base but has its own Cardigan sleeves.
  const id=poses.straight?.byExpression?.[gestureId] ? gestureId : expression.id;
  const exact = poses[pose]?.byExpression?.[id];
  if (exact) return exact;
  const source = poses.straight?.byExpression?.[id];
  if (!source || poses[pose]?.adaptedFrom !== 'straight') return;
  // Sleeves and both hand passes must use the same coordinate system.
  const {backSrc, frontSrc, shadeFront, preserveArmFinish} = expression.poses.straight;
  return {
    ...source, fitToPose: true,
    arms: source.arms ?? {backSrc, frontSrc, shadeFront, preserveArmFinish},
  };
}

export function projectOutfit(input, output, width, height, pose, anchored=false) {
  const sign = pose === 'left' ? -1 : 1;
  for (let y=0; y<height; y++) {
    const row=Math.max(0,Math.min(offsets.length-1.001,(y-100)/50));
    const n=Math.floor(row);
    let center=560.5+sign*(offsets[n]+(row-n)*(offsets[n+1]-offsets[n]));
    // The barrel straightens below the shoulders. Keep cuffs and hands
    // on the local slope while preserving the width of the lower jacket.
    let slope=sign*Math.max(-.04,Math.min(.19,(820-y)*.0005));
    let scale=1+Math.max(0,Math.min(.065,(y-400)*.00015));
    // Match the locked shoulder endpoints at row 569, then ease into the tilt.
    const weight=anchored?Math.exp(-(((y-569)/115)**2)):0;
    center+=(560.5+sign*23-center)*weight;
    slope*=1-weight;
    // Ease the helmet tips away from the top edge of the canvas.
    if(anchored && y<220)slope*=.72+.28*y/220;
    scale+=(220/215-scale)*weight;
    for(let x=0; x<width; x++) {
      const u=561+weight+(x-center)*scale;
      const v=y-(x-center)*slope;
      if(u<0 || u>=width-1 || v<0 || v>=height-1) continue;
      const ix=Math.floor(u), iy=Math.floor(v);
      const a=4*(iy*width+ix), b=a+4*width;
      if(!(input[a+3]|input[a+7]|input[b+3]|input[b+7])) continue;
      const fx=u-ix, fy=v-iy;
      const w0=(1-fx)*(1-fy)*input[a+3], w1=fx*(1-fy)*input[a+7];
      const w2=(1-fx)*fy*input[b+3], w3=fx*fy*input[b+7];
      const alpha=w0+w1+w2+w3, dest=4*(y*width+x);
      if(alpha<.5) continue;
      output[dest+3]=alpha;
      for(let c=0;c<3;c++) output[dest+c]=(w0*input[a+c]+w1*input[a+4+c]+w2*input[b+c]+w3*input[b+4+c])/alpha;
    }
  }
}

export function fitOutfit(image, pose, anchored=false) {
  if (!image) return null;
  const canvas=createSurface();
  const width=canvas.width=image.width, height=canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const output=ctx.createImageData(width,height);
  projectOutfit(ctx.getImageData(0,0,width,height).data,output.data,width,height,pose,anchored);
  ctx.putImageData(output,0,0);
  return canvas;
}

export function resolveArms(base, jacket) {
  const arms={...base,...jacket?.arms};
  // Some garments include both gloves, replacing the standalone arm images.
  if (!arms.frontSrc) arms.shadeFront=false;
  return arms;
}
