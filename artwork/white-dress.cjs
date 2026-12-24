const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');

const smooth=t=>Math.max(0,Math.min(1,t))**2*(3-2*Math.max(0,Math.min(1,t)));

async function build(name,hem){
  const {data,info}=await sharp('artwork/originals/'+name+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1408 || info.height!==1760)throw Error('Unexpected white dress reference size');
  const path='M559 679 Q559 670 566 679 C624 763 785 763 841 673 Q846 666 849 682 Q840 733 847 794 '+hem+' L563 793 Q574 735 558 683Z';
  const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1408" height="1760"><path fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  // Replace glove occlusion at each hip with the adjacent fabric below it.
  for(let i=0;i<mask.length;i++){
    const x=i%info.width,y=Math.floor(i/info.width);
    if(mask[i] && y>=790 && y<=1010){
      const blend=Math.max(0,Math.min(1,(y-790)/40,(1010-y)/38,Math.max(616-x,x-785)/25));
      const sample=4*((995+Math.floor((y-790)*.78))*info.width+x);
      for(let c=0;c<3;c++)data[i*4+c]=Math.round(data[i*4+c]*(1-blend)+data[sample+c]*blend);
    }
    data[i*4+3]=mask[i];
  }
  // Remove the reference pencil and hair fringe without shrinking the armholes.
  const fabric=i=>mask[i]>200 && data[i*4+2]>85 && data[i*4]-data[i*4+2]<84;
  for(let i=0;i<mask.length;i++){
    if(!mask[i] || fabric(i))continue;
    for(let r=1;r<=24;r++){
      const j=[i-r,i+r,i-r*info.width,i+r*info.width].find(fabric);
      if(j===undefined)continue;
      data.copy(data,i*4,j*4,j*4+3);
      break;
    }
  }
  if(name==='white-flare'){
    // The opening moves relative to the barrel on tilts. Carry the inner hem
    // across behind it so the exposed edges always meet the pencil.
    const original=Buffer.from(data);
    const lining=Buffer.alloc(data.length);
    for(let y=1300;y<1386;y++)for(let x=528;x<892;x++){
      const p=(y*info.width+x)*4;
      const t=(x-528)/364;
      const end=1366-3*t+18*Math.sin(Math.PI*t);
      const join=smooth((x-528)/40)*smooth((892-x)/39);
      const opacity=join*smooth((y-1300)/12)*smooth((end-y)/2);
      if(!opacity)continue;
      // Blend neighbouring folds across the opening without repeating one column.
      const row=Math.max(1338,Math.min(1356,y));
      const offset=Math.round(10*Math.sin(x/14));
      const left=(row*info.width+541+offset)*4;
      const right=(row*info.width+886+offset)*4;
      const shade=14*(1-smooth((y-1314)/28));
      const under=data[p+3] ? join*smooth((205-data[p+2])/28) : 0;
      for(let c=0;c<3;c++){
        const tone=original[left+c]*(1-t)+original[right+c]*t-shade;
        lining[p+c]=Math.round(tone);
        data[p+c]=Math.round(data[p+c]*(1-under)+tone*under);
      }
      lining[p+3]=Math.round(255*opacity);
    }
    await project(name+'-back',lining,info);
  }
  await project(name,data,info);
}

// Match the neckline to the actual barrel on each tilt. Ease into the
// original waist below the armholes and keep the sleeve edges antialiased.
async function fitShoulders(pixels,pose){
  const body=await sharp('public/itty/'+pose+'.webp').extractChannel('alpha').raw().toBuffer();
  const reference=pixels.subarray(550*width*4,551*width*4);
  const start=Math.floor(reference.findIndex((v,i)=>i%4===3 && v>128)/4);
  const end=Math.floor(reference.findLastIndex((v,i)=>i%4===3 && v>128)/4);
  const edges=y=>{
    const barrel=body.subarray(y*width,(y+1)*width);
    return [barrel.findIndex(a=>a>128),barrel.findLastIndex(a=>a>128)];
  };
  const [left,right]=edges(530),[lowerLeft,lowerRight]=edges(630);
  for(let y=525;y<670;y++){
    const row=pixels.subarray(y*width*4,(y+1)*width*4);
    const original=Buffer.from(row);
    const fit=1-smooth((y-580)/90);
    const progress=(y-530)/100;
    const ease=6*smooth((y-535)/35);
    const l=left-4-ease+(lowerLeft-left)*progress;
    const r=right+4+ease+(lowerRight-right)*progress;

    const x0=start+fit*(l-start),x1=end+fit*(r-end);
    for(let x=300;x<825;x++){
      const sx=start+(x-x0)*(end-start)/(x1-x0);
      const i=Math.floor(sx)*4,t=sx-Math.floor(sx);
      const alpha=original[i+3]*(1-t)+original[i+7]*t;
      row[x*4+3]=Math.round(alpha);
      if(alpha)for(let c=0;c<3;c++){
        row[x*4+c]=Math.round((original[i+c]*original[i+3]*(1-t)+original[i+c+4]*original[i+7]*t)/alpha);
      }
    }
  }
}

async function project(name,data,info){
  const raw={width,height,channels:4};
  const base=await sharp(data,{raw:info}).resize(width+74,height,{fit:'fill'}).extract({left:39,top:0,width,height}).raw().toBuffer();
  for(const pose of Object.keys(poses)){
    const pixels=pose==='straight'?Buffer.from(base):Buffer.alloc(base.length);
    if(pose!=='straight')projectOutfit(base,pixels,width,height,pose,true);
    if(name==='white-flare')await fitShoulders(pixels,pose);
    await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/'+name+'.png');
  }
}
build('white-dress','L853 1319 Q711 1309 568 1321');
build('white-flare',[
  'L848 915 C877 1025 949 1225 1009 1316',
  'Q970 1351 906 1356 Q887 1370 850 1369 L849 1321',
  'C805 1317 784 1344 737 1327 Q688 1312 651 1330',
  'C626 1339 594 1319 571 1319 L572 1372',
  'Q516 1364 489 1346 Q438 1338 410 1310',
  'C472 1225 516 1080 560 951'
].join(' '));
