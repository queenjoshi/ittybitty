import sharp from 'sharp';
// Follow the transparent channel between the thin rear edge and the
// purple front binding. Extend each cut into the knit at both ends
// so the arm can pass behind the binding without a floating back seam.
export const cardiganOpenings = {
  straight: 'M350 480 H445 L443 548 H350 Z M770 480 H675 L677 548 H770 Z M350 537 H421 Q428 544 429 549 Q463 610 426 676 Q422 684 350 684 Z M770 537 H700 Q695 544 692 549 Q665 610 695 676 Q700 684 770 684 Z',
  left: 'M350 490 H419 L423 564 H350 Z M770 450 H634 L645 532 H770 Z M350 554 H400 Q405 559 408 565 Q440 620 418 685 Q415 693 350 693 Z M770 522 H667 Q663 527 661 530 Q643 590 673 666 Q677 673 770 673 Z',
  right: 'M350 450 H488 L477 532 H350 Z M770 490 H703 L699 564 H770 Z M350 522 H452 Q456 527 459 530 Q480 590 443 666 Q439 673 350 673 Z M770 554 H719 Q716 559 713 565 Q682 620 698 685 Q701 693 770 693 Z',
};

// Join the lower binding to the upper arc at the shoulder. Coordinates
// are in the locked pose canvases, left and right in image order.
const seams={
  straight:[[548,-9,422,464,695],[548,6,697,659,695]],
  left:[[564,-14,416,449,705],[532,-1,674,633,686]],
  right:[[532,1,439,486,686],[564,14,697,669,705]],
};
export function fitOpenings(data, width, pose){
  const source=data.slice();
  const index=(x,y)=>4*(y*width+x);
  const knitX={straight:466,left:451,right:487}[pose];
  seams[pose].forEach(([join,shift,side,inside,bottom],n)=>{
    const dir=n?-1:1;
    for(let y=join-9;y<bottom;y++){
      const sy=y+70;
      // Read past the rear lip into the front binding.
      let start=side-dir*55;
      while((inside-start)*dir>0 && source[index(start,y)+3]<120)start+=dir;
      let end=start;
      while((inside-end)*dir>0){
        const j=index(end,y);
        if(source[j+3]>245 && source[j+1]>130 && source[j]>source[j+2])break;
        end+=dir;
      }
      end+=dir;
      const lift=sy<bottom;
      let edge=side;
      if(lift){
        edge=side-dir*55;
        while((inside-edge)*dir>0 && source[index(edge-shift,sy)+3]<120)edge+=dir;
        edge=dir>0?Math.max(edge,side):Math.min(edge,side);
        if(sy>=bottom-3)edge=side;
      }
      if(y<join+10)end=edge+dir*Math.min(14,y-join+10);
      if((end-edge)*dir<0)end=edge;
      for(let x=side-dir*55;(end-x)*dir>0;x+=dir){
        const i=index(x,y);
        if((x-edge)*dir<0){data[i+3]=0;continue;}
        const trim=index(x-shift,sy);
        const knit=index(knitX+((x-side+72)%36),626+(y-520)%50);
        const binding=lift && source[trim+3]>100 && source[trim+1]<145 && source[trim+2]>source[trim+1] && (x-edge)*dir<27;

        const src=binding ? trim : knit;
        data.set(source.subarray(src,src+4),i);
      }
    }
  });
}

for(const [pose,path] of Object.entries(cardiganOpenings)){
  const folder='public/itty/clothing/'+pose;
  const mask=Buffer.from(`<svg width="1122" height="1402"><path d="${path}"/></svg>`);
  const {data,info}=await sharp(folder+'/CLT008.png')
    .composite([{input:mask,blend:'dest-out'}]).raw().toBuffer({resolveWithObject:true});
  const pixels=new Uint8ClampedArray(data);
  fitOpenings(pixels,info.width,pose);
  await sharp(pixels,{raw:info}).png().toFile(folder+'/CLT008-open.png');
}
