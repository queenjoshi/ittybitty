const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');

// Paths use the reference's skirt region, starting at (300,660).
async function build(){
  const {data,info}=await sharp('artwork/originals/floral-sundress.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1312 || info.height!==1632)throw Error('Unexpected dress reference size');
  const mask=path=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1312" height="1632"><path transform="translate(300 660)" fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  const outline=await mask(`M214 61 L224 54 Q226 51 231 52 Q229 45 237 43 Q244 37 254 38
    Q266 20 279 34 Q286 18 304 40 Q326 32 332 50 Q345 48 355 58
    Q370 46 380 51 Q390 32 410 38 Q418 18 437 32 Q452 21 460 38
    Q473 37 477 46 Q484 45 484 55 Q491 52 492 62 L509 88 L495 107 L489 167
    L496 194 L694 414 L680 434 L706 453 L635 543 L496 587 L217 584
    L78 535 L12 454 L38 430 L27 413 L221 191 L226 167 L221 106 L203 89Z`);
  const opening=await mask(`M187 483 Q205 467 219 471 Q242 499 261 476 L279 488
    Q287 510 327 503 Q334 523 357 522 Q368 507 379 521 Q389 534 408 521
    Q431 532 452 506 L464 508 L478 501 L493 506 Q499 528 530 526
    V600 H187Z`);
  const rear=Buffer.alloc(data.length);
  const index=(x,y)=>4*((y+660)*info.width+x+300);
  // Remove the white backdrop only where it touches the outside contour.
  // A bright petal or lace stitch inside the dress must stay opaque.
  for(let y=25;y<590;y++){
    const limits=y<108?[202,510]:y<194?[216,501]:[10,710];
    for(const side of [-1,1]){
      let x=side<0?limits[0]:limits[1];
      while(side*(x-357)>0){
        const p=index(x,y);
        if(outline[p/4] && Math.min(data[p+1],data[p+2])<235)break;
        outline[p/4]=0;
        x-=side;
      }
    }
  }
  // Trace the lower scallops from the outside, including concave folds.
  for(let x=10;x<=710;x++){
    if(x>=223 && x<=503)continue;
    for(let y=589;y>=410;y--){
      const p=index(x,y);
      if(outline[p/4] && data[p+1]<235)break;
      outline[p/4]=0;
    }
  }
  for(let i=0;i<outline.length;i++){
    const x=i%info.width-300,y=Math.floor(i/info.width)-660,p=4*i;
    data[p+3]=0;
    if(!outline[i])continue;
    if(y<100 && data[p+1]-data[p+2]>40){
      const src=index(x,y+14);
      data.copy(data,p,src,src+3);
    }
    // Continue the inner folds behind the pencil on both tilts.
    if(y>=445){
      const inner=x>=222 && x<=505;
      const depth=Math.min(x-222,505-x);
      const end=572+6*Math.sin((x-222)/283*Math.PI);
      const sample=inner?index(x<362?219-Math.min(18,depth):507+Math.min(18,depth),Math.min(y,559)):p;
      data.copy(rear,p,sample,sample+3);
      rear[p+3]=inner?Math.round(255*Math.min(1,Math.max(0,end-y))):outline[i];
    }
    data[p+3]=Math.round(outline[i]*(1-opening[i]/255));
  }
  const raw={width,height,channels:4};
  for(const [source,suffix] of [[data,''],[rear,'-back']]){
    const base=await sharp(source,{raw:info}).resize(width+50,height,{fit:'fill'}).extract({left:25,top:0,width,height}).raw().toBuffer();
    for(const pose of Object.keys(poses)){
      const pixels=pose==='straight'?base:Buffer.alloc(base.length);
      if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
      await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/CLT069'+suffix+'.png');
    }
  }
}
build();
