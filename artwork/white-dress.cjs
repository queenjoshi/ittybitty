const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');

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
    const lining=Buffer.alloc(data.length);
    for(let y=1300;y<1376;y++)for(let x=528;x<892;x++){
      const p=(y*info.width+x)*4;
      const t=(x-528)/364;
      const end=1366-3*t+18*Math.sin(Math.PI*t);
      const opacity=Math.min(1,(y-1300)/10,(x-528)/28,(892-x)/28,end-y);
      if(opacity<=0)continue;
      const sample=(Math.min(1350,Math.max(y,1340))*info.width+(x<710?533:900))*4;
      const join=Math.max(0,Math.min(1,(x-535)/34,(883-x)/32));
      const shade=Math.min(1,Math.max(0,(y-1314)/28));
      for(let c=0;c<3;c++){
        const tone=data[sample+c]+(shade-1)*14;
        lining[p+c]=tone;
        if((x<572 || x>849) && data[p+3] && data[p+2]<175)
          data[p+c]=Math.round(data[p+c]*(1-join)+tone*join);
      }
      lining[p+3]=Math.round(255*opacity);
    }
    await project(name+'-back',lining,info);
  }
  await project(name,data,info);
}

async function project(name,data,info){
  const raw={width,height,channels:4};
  const base=await sharp(data,{raw:info}).resize(width+74,height,{fit:'fill'}).extract({left:39,top:0,width,height}).raw().toBuffer();
  for(const pose of Object.keys(poses)){
    const pixels=pose==='straight'?base:Buffer.alloc(base.length);
    if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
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
