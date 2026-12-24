const cleanKnit=require('./cardigan-mask.cjs');
const sharp=require('sharp');
const fs=require('node:fs');
const clothing=require('../app/lab/clothing.json');
const variants=clothing.find(c=>c.id==='CLT008').poses.straight.byExpression;
// Gesture, first row, collar tips, V point, hem, horizontal placement.
const fits=[
 [2,246,448,682,510,565,614,920,-4],
 [3,385,445,681,499,565,613,912,-3],
 [4,305,448,684,534,574,635,952,-5],
 [5,476,445,684,521,567,640,944,-4],
 [6,387,447,685,508,565,617,923,-5],
 [21,521,462,686,524,575,626,916,-12],
];
async function build(){
 for(const [n,top,left,right,tip,mid,point,hem,dx] of fits){
  if(process.argv[2] && Number(process.argv[2])!==n)continue;
  const id='EXP'+String(n).padStart(3,'0');
  const {data,info}=await sharp('artwork/originals/clothing/straight/CLT008-'+id+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height}=info;
  if(width!==1122||height!==1402)throw Error(id);
  const out=Buffer.alloc(data.length);
  for(let y=top;y<hem;y++)for(let x=120;x<980;x++){
    const i=(y*width+x)*4, r=data[i],g=data[i+1],b=data[i+2];
    const light=Math.max(r,g,b);
    // Only key black along the exterior. Deep shadows within the
    // garment share the background colour.
    const interior=y>point && y<hem-20 && x>mid-118 && x<mid+116;
    const shadow=(n===5 && x>=436 && x<524 && y>644 && y<731);
    const palm=n===4 && ((x-340)**2/52**2+(y-510)**2/44**2<1);
    if(!palm && light<(n===21 ? 9 : 12) && !interior && !shadow)continue;
    const neck=tip+(point-tip)*Math.pow(Math.max(0,1-Math.abs(x-mid)/(x<mid?mid-left:right-mid)),1.26);
    const glove=n===5 && x>=469 && x<608 && y>=480 && y<611 && r>=g-6 && b>65;
    if(x>=left && x<=right && y<neck-10 && !glove)continue;
    if(n===5 && y<521 && x>620 && x<700)continue;
    if(n===4 && x>=443 && x<683 && y<tip-3)continue;
    if(n===2 && ((y<465 && x>437 && x<696) || (y<505 && x>446 && x<684)))continue;

    if(n===6 && x>440 && x<692 && y<508)continue;
    if(y<point+20 || y>hem-19){
      if(n===2 ? r>b+85 && g>b+58 : g>r+7 && g>b+12)continue;
    }
    // Keep the knitted cuffs and replace the clipped white gloves.
    if(n===6 && y<480 && (x<450 || x>680) && (y<415 || (b>65 && r-b<16 && g>b-16)))continue;
    const j=i+4*dx;
    data.copy(out,j,i,i+3);
    // Preserve the dark metal between Glitch's fingers. Fade only the hologram
    // into the background, without cutting it off along the cuff.
    const glow=n===4 && ((x<449 && y<630)||(x>682 && y<708)) && b>r*1.23;
    out[j+3]=interior || shadow || palm ? 255 : glow ? Math.min(255,light*1.3) : Math.min(255,(light-(n===21?8:11))*30);
    if(glow && !palm && out[j+3]<255){
      for(let c=0;c<3;c++)out[j+c]=Math.round(data[i+c]*255/out[j+3]);
    }
  }
  // Close small holes in dark cable-knit stitches.
  for(let y=top;y<hem;y++){
    if(n===4 && y<708)continue;
    let last=-1;
    for(let x=100;x<990;x++){
      const j=4*(y*width+x);
      if(!out[j+3])continue;
      if(last>=0 && x-last<12)for(let k=last+1;k<x;k++){
        const a=4*(y*width+k),s=a-dx*4;
        if(y<point+20 && k>left+dx && k<right+dx && (data[s+1]>data[s]+7 || (n===2 && data[s+1]>data[s+2]+58)))continue;
        if(y<tip+10 && Math.max(data[s],data[s+2])<12)continue;
        data.copy(out,a,s,s+4);
      }
      last=x;
    }
  }
  // Grin has near-black stitches against a black backdrop. Trace only
  // the two inside elbow boundaries so the pockets and gloves stay intact.
  if(n===21){
    const openings=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402"><path fill="white" d="M400 652 Q419 643 441 641 L446 699 L436 699 Q426 681 409 671 Z M684 642 Q705 645 727 654 L717 673 Q701 680 695 696 L684 696Z"/></svg>`)).extractChannel('alpha').raw().toBuffer();
    for(let y=620;y<670;y++)for(let x=390;x<738;x++){
      if(x>448 && x<682)continue;
      const p=y*width+x;
      data.copy(out,p*4,(p-dx)*4,(p-dx)*4+3);
      out[p*4+3]=255-openings[p];
    }
  }
  await cleanKnit(out,data,{width,height,top,hem,dx,n});
  const src='/itty/clothing/straight/CLT008-'+id+'.png';
  await sharp(out,{raw:{width,height,channels:4}}).png().toFile('public'+src);
  const arms={backSrc:null,frontSrc:null};
  if(n===6){
    // Use the same rounded gloves as the bare Relaxed gesture. Extend
    // only the hidden inside edge for overlap with tilted barrels.
    const rear=await sharp('public/itty/expressions/straight/EXP006-reference/arms-front.png').ensureAlpha().raw().toBuffer();
    for(const [edge,dir] of [[450,1],[673,-1]]){
      for(let y=398;y<=479;y++){
        let i=4*(y*width+edge);
        for(let k=0;k<12 && rear[i+3]<220;k++)i-=4*dir;
        for(let d=1;d<=16;d++)rear.copy(rear,i+4*dir*d,i,i+4);
      }
    }
    for(let i=0;i<rear.length;i+=4)if(!rear[i+3])rear.fill(0,i,i+3);
    arms.backSrc='/itty/clothing/straight/CLT008-EXP006-gloves.png';
    arms.preserveArmFinish=true;
    await sharp(rear,{raw:{width,height,channels:4}}).png().toFile('public'+arms.backSrc);
  }
  variants[id]={src,hasSleeves:true,arms};
 }
 fs.writeFileSync('app/lab/clothing.json',JSON.stringify(clothing,null,2)+'\n');
}
build();
